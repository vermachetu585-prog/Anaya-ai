import React, { useState, useRef, useEffect } from 'react';
import {
  Send,
  Mic,
  MicOff,
  Image as ImageIcon,
  X,
  Volume2,
  VolumeX,
  Copy,
  Check,
  Sparkles,
  RefreshCw,
  Cpu,
  Layers,
  Code2,
} from 'lucide-react';
import { ChatMessage, PersonaId, VoiceId } from '../types';
import { PERSONAS, VOICES } from '../data/projectData';
import { VoiceVisualizer } from './VoiceVisualizer';

interface ChatWorkspaceProps {
  activePersona: PersonaId;
  onSelectPersona: (p: PersonaId) => void;
  activeVoice: VoiceId;
  onSelectVoice: (v: VoiceId) => void;
  onNavigateToCode: () => void;
}

export const ChatWorkspace: React.FC<ChatWorkspaceProps> = ({
  activePersona,
  onSelectPersona,
  activeVoice,
  onSelectVoice,
  onNavigateToCode,
}) => {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputText, setInputText] = useState('');
  const [attachedImage, setAttachedImage] = useState<{ dataUrl: string; mimeType: string; data: string } | null>(null);
  const [autoSpeak, setAutoSpeak] = useState(true);
  const [isRecording, setIsRecording] = useState(false);
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const audioElementRef = useRef<HTMLAudioElement | null>(null);
  const speechRecognitionRef = useRef<any>(null);

  const currentPersona = PERSONAS.find((p) => p.id === activePersona) || PERSONAS[0];

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  // Handle Image Upload
  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const dataUrl = event.target?.result as string;
      const base64Data = dataUrl.split(',')[1];
      setAttachedImage({
        dataUrl,
        mimeType: file.type || 'image/jpeg',
        data: base64Data,
      });
    };
    reader.readAsDataURL(file);
  };

  // Toggle Voice Input (Mic)
  const toggleRecording = () => {
    if (isRecording) {
      speechRecognitionRef.current?.stop();
      setIsRecording(false);
      return;
    }

    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (SpeechRecognition) {
      const recognition = new SpeechRecognition();
      recognition.continuous = false;
      recognition.interimResults = false;
      recognition.lang = 'en-US';

      recognition.onstart = () => setIsRecording(true);
      recognition.onresult = (event: any) => {
        const transcript = event.results[0][0].transcript;
        setInputText((prev) => (prev ? `${prev} ${transcript}` : transcript));
      };
      recognition.onerror = () => setIsRecording(false);
      recognition.onend = () => setIsRecording(false);

      speechRecognitionRef.current = recognition;
      recognition.start();
    } else {
      alert('Speech Recognition is not supported on this browser.');
    }
  };

  // TTS playback via Gemini 3.8 Flash Lite TTS
  const speakText = async (text: string) => {
    stopAudio();

    const plainText = text
      .replace(/```[\s\S]*?```/g, 'Code block omitted for speech.')
      .replace(/[*#_`~]/g, '')
      .slice(0, 500);

    setIsPlayingAudio(true);

    try {
      const res = await fetch('/api/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: plainText,
          voice: activeVoice,
        }),
      });

      const data = await res.json();
      if (data.audio) {
        const audioUri = `data:audio/wav;base64,${data.audio}`;
        const audio = new Audio(audioUri);
        audioElementRef.current = audio;

        audio.onended = () => setIsPlayingAudio(false);
        audio.onerror = () => setIsPlayingAudio(false);
        await audio.play();
        return;
      }
    } catch (e) {
      console.warn('Backend TTS failed, falling back to browser synthesis:', e);
    }

    // Fallback to browser SpeechSynthesis
    if ('speechSynthesis' in window) {
      const utterance = new SpeechSynthesisUtterance(plainText);
      utterance.onend = () => setIsPlayingAudio(false);
      utterance.onerror = () => setIsPlayingAudio(false);
      window.speechSynthesis.speak(utterance);
    } else {
      setIsPlayingAudio(false);
    }
  };

  const stopAudio = () => {
    if (audioElementRef.current) {
      audioElementRef.current.pause();
      audioElementRef.current.currentTime = 0;
      audioElementRef.current = null;
    }
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setIsPlayingAudio(false);
  };

  // Send Message Flow
  const handleSendMessage = async (customPrompt?: string) => {
    const text = customPrompt !== undefined ? customPrompt : inputText.trim();
    const img = attachedImage;

    if (!text && !img) return;

    setInputText('');
    setAttachedImage(null);

    const userMessage: ChatMessage = {
      id: crypto.randomUUID(),
      role: 'user',
      content: text || '[Attached image for multi-modal analysis]',
      timestamp: Date.now(),
      image: img ? { dataUrl: img.dataUrl, mimeType: img.mimeType } : undefined,
    };

    const newMessages = [...messages, userMessage];
    setMessages(newMessages);
    setIsLoading(true);

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: newMessages.map((m) => ({ role: m.role, content: m.content })),
          persona: activePersona,
          image: img ? { data: img.data, mimeType: img.mimeType } : null,
        }),
      });

      const data = await res.json();
      if (data.error) throw new Error(data.error);

      const assistantMessage: ChatMessage = {
        id: crypto.randomUUID(),
        role: 'assistant',
        content: data.content,
        timestamp: Date.now(),
      };

      setMessages((prev) => [...prev, assistantMessage]);

      if (autoSpeak && data.content) {
        speakText(data.content);
      }
    } catch (err: any) {
      setMessages((prev) => [
        ...prev,
        {
          id: crypto.randomUUID(),
          role: 'assistant',
          content: `⚠️ **Error connecting to ANAYA Neural Core:** ${err.message}`,
          timestamp: Date.now(),
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleCopy = (content: string, id: string) => {
    navigator.clipboard.writeText(content);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  // Markdown-like parser
  const renderFormattedContent = (content: string) => {
    const parts = content.split(/(```[\s\S]*?```)/g);

    return parts.map((part, index) => {
      if (part.startsWith('```') && part.endsWith('```')) {
        const lines = part.slice(3, -3).trim().split('\n');
        const lang = lines[0].trim();
        const code = (lang ? lines.slice(1) : lines).join('\n');

        return (
          <div key={index} className="my-3 rounded-xl overflow-hidden border border-neutral-800 bg-neutral-950">
            <div className="flex items-center justify-between px-3 py-1.5 bg-neutral-900 border-b border-neutral-800 text-[11px] font-mono text-neutral-400">
              <span>{lang || 'code'}</span>
              <button
                onClick={() => navigator.clipboard.writeText(code)}
                className="hover:text-cyan-300 flex items-center gap-1 cursor-pointer"
              >
                <Copy className="w-3 h-3" />
                <span>Copy</span>
              </button>
            </div>
            <pre className="p-3 text-xs font-mono text-cyan-200 overflow-x-auto leading-relaxed">
              <code>{code}</code>
            </pre>
          </div>
        );
      }

      // Simple paragraphs, bold and list items
      const paragraphs = part.split('\n\n');
      return (
        <div key={index} className="space-y-2">
          {paragraphs.map((p, pIdx) => {
            if (!p.trim()) return null;
            const formatted = p
              .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
              .replace(/\*(.*?)\*/g, '<em>$1</em>')
              .replace(/`([^`]+)`/g, '<code class="px-1.5 py-0.5 rounded bg-neutral-800 text-cyan-300 font-mono text-xs">$1</code>');

            return (
              <p
                key={pIdx}
                dangerouslySetInnerHTML={{ __html: formatted }}
                className="text-sm leading-relaxed"
              />
            );
          })}
        </div>
      );
    });
  };

  return (
    <div className="flex flex-col h-full w-full bg-radial-gradient min-w-0">
      {/* Workspace Header */}
      <header className="h-16 border-b border-neutral-800/80 px-6 flex items-center justify-between bg-neutral-950/70 backdrop-blur-md shrink-0">
        <div className="flex items-center gap-3">
          <div className="relative">
            <div
              className="w-10 h-10 rounded-full flex items-center justify-center text-lg shadow-md"
              style={{ backgroundColor: `${currentPersona.accentColor}20`, border: `1px solid ${currentPersona.accentColor}60` }}
            >
              <span>{currentPersona.avatarIcon}</span>
            </div>
            <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-emerald-500 ring-2 ring-neutral-950" />
          </div>

          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-bold text-neutral-100">{currentPersona.name}</h2>
              <span
                className="px-2 py-0.5 text-[10px] font-semibold rounded-full uppercase tracking-wider"
                style={{
                  backgroundColor: `${currentPersona.accentColor}20`,
                  color: currentPersona.accentColor,
                  border: `1px solid ${currentPersona.accentColor}40`,
                }}
              >
                {currentPersona.badge}
              </span>
            </div>
            <p className="text-xs text-neutral-400">{currentPersona.tagline}</p>
          </div>
        </div>

        {/* Header Controls */}
        <div className="flex items-center gap-3">
          {/* Voice Selector */}
          <div className="hidden sm:flex items-center gap-1.5 bg-neutral-900 border border-neutral-800 rounded-lg px-2.5 py-1">
            <Volume2 className="w-3.5 h-3.5 text-cyan-400" />
            <select
              value={activeVoice}
              onChange={(e) => onSelectVoice(e.target.value as VoiceId)}
              className="bg-transparent text-xs text-neutral-200 outline-none cursor-pointer"
            >
              {VOICES.map((v) => (
                <option key={v.id} value={v.id} className="bg-neutral-900 text-neutral-200">
                  {v.label} ({v.tone.split(',')[0]})
                </option>
              ))}
            </select>
          </div>

          {/* Auto Speak Toggle */}
          <button
            onClick={() => setAutoSpeak(!autoSpeak)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer ${
              autoSpeak
                ? 'bg-cyan-500/15 text-cyan-300 border border-cyan-500/40'
                : 'bg-neutral-900 text-neutral-400 border border-neutral-800'
            }`}
            title="Automatically read responses out loud"
          >
            {autoSpeak ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
            <span className="hidden md:inline">Voice: {autoSpeak ? 'On' : 'Off'}</span>
          </button>

          {/* Clear Chat */}
          {messages.length > 0 && (
            <button
              onClick={() => {
                stopAudio();
                setMessages([]);
              }}
              className="p-1.5 text-neutral-400 hover:text-neutral-200 hover:bg-neutral-900 rounded-lg transition-colors cursor-pointer"
              title="Clear conversation"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
          )}
        </div>
      </header>

      {/* Persona Bar */}
      <div className="border-b border-neutral-800/60 bg-neutral-950/40 px-6 py-2 flex items-center gap-2 overflow-x-auto no-scrollbar shrink-0">
        <span className="text-[11px] font-bold text-neutral-500 uppercase tracking-wider shrink-0 mr-1">
          Persona:
        </span>
        {PERSONAS.map((p) => {
          const isSelected = p.id === activePersona;
          return (
            <button
              key={p.id}
              onClick={() => onSelectPersona(p.id)}
              className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium transition-all shrink-0 cursor-pointer ${
                isSelected
                  ? 'bg-cyan-500/20 text-cyan-200 border border-cyan-400/60 shadow-[0_0_12px_rgba(6,182,212,0.2)]'
                  : 'bg-neutral-900/60 text-neutral-400 hover:text-neutral-200 border border-neutral-800/80'
              }`}
            >
              <span>{p.avatarIcon}</span>
              <span>{p.name}</span>
            </button>
          );
        })}
      </div>

      {/* Message History */}
      <div className="flex-1 overflow-y-auto p-6 space-y-6">
        {messages.length === 0 ? (
          /* Welcome Card */
          <div className="max-w-2xl mx-auto my-8 p-8 rounded-3xl bg-gradient-to-b from-neutral-900/90 to-neutral-950 border border-neutral-800 text-center relative overflow-hidden shadow-2xl">
            <div className="absolute top-0 left-1/2 -translate-x-1/2 w-72 h-32 bg-cyan-500/10 blur-3xl pointer-events-none" />

            <div className="w-16 h-16 rounded-full bg-gradient-to-tr from-cyan-500 to-indigo-600 flex items-center justify-center text-white text-2xl font-bold mx-auto mb-4 shadow-[0_0_30px_rgba(6,182,212,0.4)]">
              A
            </div>

            <h1 className="text-2xl font-extrabold text-neutral-100 tracking-tight mb-2">
              ANAYA Neural Engine
            </h1>
            <p className="text-sm text-neutral-400 leading-relaxed max-w-lg mx-auto mb-6">
              Full-stack AI assistant with multi-modal reasoning, 24kHz neural voice synthesis, and native Android Studio integration.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-6 text-left">
              <div className="p-3.5 rounded-xl bg-neutral-900/60 border border-neutral-800">
                <div className="text-cyan-400 text-base mb-1">⚡ Gemini 3.8 Flash</div>
                <div className="text-xs text-neutral-400">Low-latency reasoning and multi-modal understanding.</div>
              </div>
              <div className="p-3.5 rounded-xl bg-neutral-900/60 border border-neutral-800">
                <div className="text-indigo-400 text-base mb-1">🎙️ 24kHz Voice</div>
                <div className="text-xs text-neutral-400">Gemini 3.8 Flash Lite TTS with 5 distinct voices.</div>
              </div>
              <div className="p-3.5 rounded-xl bg-neutral-900/60 border border-neutral-800">
                <div className="text-emerald-400 text-base mb-1">📱 Android Ready</div>
                <div className="text-xs text-neutral-400">Native Jetpack Compose project included.</div>
              </div>
            </div>

            <div className="flex flex-wrap gap-2 justify-center">
              <button
                onClick={() => handleSendMessage('Give me a detailed architectural overview of ANAYA AI across Web, Node backend, and Android.')}
                className="px-3.5 py-1.5 bg-neutral-900 hover:bg-neutral-800 text-neutral-300 border border-neutral-800 rounded-full text-xs font-medium transition-all cursor-pointer hover:border-cyan-500/50"
              >
                🏗️ Architecture Deep-Dive
              </button>
              <button
                onClick={() => handleSendMessage('Write a production-ready Jetpack Compose ChatScreen composable with smooth animations.')}
                className="px-3.5 py-1.5 bg-neutral-900 hover:bg-neutral-800 text-neutral-300 border border-neutral-800 rounded-full text-xs font-medium transition-all cursor-pointer hover:border-cyan-500/50"
              >
                📱 Generate Compose Code
              </button>
              <button
                onClick={() => handleSendMessage('How does the Gemini TTS audio pipeline process 24kHz WAV buffers?')}
                className="px-3.5 py-1.5 bg-neutral-900 hover:bg-neutral-800 text-neutral-300 border border-neutral-800 rounded-full text-xs font-medium transition-all cursor-pointer hover:border-cyan-500/50"
              >
                🎙️ Audio Synthesis Pipeline
              </button>
            </div>
          </div>
        ) : (
          messages.map((msg) => {
            const isUser = msg.role === 'user';
            return (
              <div
                key={msg.id}
                className={`flex gap-3 max-w-3xl ${isUser ? 'ml-auto flex-row-reverse' : ''}`}
              >
                {/* Avatar */}
                <div
                  className={`w-9 h-9 rounded-full shrink-0 flex items-center justify-center text-xs font-bold ${
                    isUser
                      ? 'bg-neutral-800 text-neutral-300 border border-neutral-700'
                      : 'bg-gradient-to-tr from-cyan-500 to-indigo-600 text-white shadow-[0_0_15px_rgba(6,182,212,0.3)]'
                  }`}
                >
                  {isUser ? 'You' : 'A'}
                </div>

                {/* Message Body */}
                <div className={`flex flex-col gap-1.5 max-w-[85%] ${isUser ? 'items-end' : 'items-start'}`}>
                  {msg.image && (
                    <img
                      src={msg.image.dataUrl}
                      alt="Uploaded context"
                      className="max-w-xs rounded-xl border border-neutral-700 shadow-md mb-1"
                    />
                  )}

                  <div
                    className={`p-4 rounded-2xl text-sm leading-relaxed ${
                      isUser
                        ? 'bg-gradient-to-r from-cyan-700 to-blue-800 text-white rounded-tr-xs shadow-md'
                        : 'bg-neutral-900/90 border border-neutral-800 text-neutral-200 rounded-tl-xs shadow-lg'
                    }`}
                  >
                    {renderFormattedContent(msg.content)}
                  </div>

                  {/* Actions for assistant message */}
                  {!isUser && (
                    <div className="flex items-center gap-2 mt-1 text-xs text-neutral-500">
                      <button
                        onClick={() => speakText(msg.content)}
                        className="flex items-center gap-1 hover:text-cyan-400 transition-colors cursor-pointer"
                        title="Speak this response"
                      >
                        <Volume2 className="w-3.5 h-3.5" />
                        <span>Speak</span>
                      </button>

                      <button
                        onClick={() => handleCopy(msg.content, msg.id)}
                        className="flex items-center gap-1 hover:text-cyan-400 transition-colors cursor-pointer"
                        title="Copy to clipboard"
                      >
                        {copiedId === msg.id ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-emerald-400" />
                            <span className="text-emerald-400">Copied</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" />
                            <span>Copy</span>
                          </>
                        )}
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })
        )}

        {isLoading && (
          <div className="flex gap-3 max-w-3xl">
            <div className="w-9 h-9 rounded-full shrink-0 flex items-center justify-center text-xs font-bold bg-gradient-to-tr from-cyan-500 to-indigo-600 text-white animate-pulse">
              A
            </div>
            <div className="p-4 rounded-2xl bg-neutral-900/90 border border-neutral-800 text-neutral-300 text-sm flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-cyan-400 animate-spin" />
              <span>ANAYA is synthesizing response...</span>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Floating Audio Visualizer */}
      <div className="flex justify-center -mb-2 z-10">
        <VoiceVisualizer
          isPlaying={isPlayingAudio}
          voiceName={activeVoice}
          onStop={stopAudio}
        />
      </div>

      {/* Input Deck */}
      <div className="p-4 sm:p-6 bg-neutral-950/90 border-t border-neutral-800/80 shrink-0">
        {/* Attached Image Thumbnail */}
        {attachedImage && (
          <div className="mb-3 flex items-center gap-3 p-2 bg-neutral-900 border border-cyan-500/40 rounded-xl w-fit">
            <img
              src={attachedImage.dataUrl}
              alt="Attached preview"
              className="w-12 h-12 object-cover rounded-lg"
            />
            <div className="text-xs text-neutral-300">
              <div className="font-semibold">Image attached</div>
              <div className="text-[10px] text-neutral-500">Gemini 3.8 Vision enabled</div>
            </div>
            <button
              onClick={() => setAttachedImage(null)}
              className="p-1 text-neutral-400 hover:text-rose-400 rounded-full"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        <div className="max-w-4xl mx-auto flex items-center gap-2 bg-neutral-900/90 border border-neutral-800 focus-within:border-cyan-500/60 rounded-2xl p-2 transition-all shadow-xl">
          {/* File Upload Button */}
          <button
            onClick={() => fileInputRef.current?.click()}
            className="p-2.5 text-neutral-400 hover:text-cyan-400 hover:bg-neutral-800 rounded-xl transition-colors cursor-pointer"
            title="Attach Image / Screenshot"
          >
            <ImageIcon className="w-5 h-5" />
          </button>
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleImageChange}
            accept="image/*"
            className="hidden"
          />

          {/* Voice Input Mic Button */}
          <button
            onClick={toggleRecording}
            className={`p-2.5 rounded-xl transition-all cursor-pointer ${
              isRecording
                ? 'bg-rose-500/20 text-rose-400 animate-pulse'
                : 'text-neutral-400 hover:text-cyan-400 hover:bg-neutral-800'
            }`}
            title={isRecording ? 'Listening... click to stop' : 'Voice Input (Speech-to-text)'}
          >
            {isRecording ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
          </button>

          {/* Text Area */}
          <textarea
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleSendMessage();
              }
            }}
            placeholder="Ask ANAYA anything, or attach an image... (Shift+Enter for newline)"
            rows={1}
            className="flex-1 bg-transparent text-neutral-100 text-sm outline-none placeholder-neutral-500 resize-none py-1.5 px-2 max-h-32"
          />

          {/* Send Button */}
          <button
            onClick={() => handleSendMessage()}
            disabled={isLoading || (!inputText.trim() && !attachedImage)}
            className="w-10 h-10 rounded-xl bg-gradient-to-tr from-cyan-500 to-indigo-600 text-white flex items-center justify-center disabled:opacity-30 disabled:cursor-not-allowed hover:opacity-95 shadow-md transition-all cursor-pointer shrink-0"
          >
            <Send className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
