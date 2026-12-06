import React, { useState } from 'react';
import { Smartphone, Send, Mic, Sparkles, Image as ImageIcon, Volume2, Code2, ArrowLeft, RefreshCw, Check } from 'lucide-react';
import { PersonaId } from '../types';

interface AndroidSimulatorProps {
  onSendMessage: (text: string) => Promise<string>;
  onSynthesizeVoice: (text: string) => void;
  activePersona: PersonaId;
  onSelectPersona: (p: PersonaId) => void;
  onOpenCodeView: () => void;
}

export const AndroidSimulator: React.FC<AndroidSimulatorProps> = ({
  onSendMessage,
  onSynthesizeVoice,
  activePersona,
  onSelectPersona,
  onOpenCodeView,
}) => {
  const [messages, setMessages] = useState<Array<{ role: 'user' | 'assistant'; text: string }>>([
    {
      role: 'assistant',
      text: 'ANAYA Mobile Core online. Powered by Kotlin & Gemini 3.8 Multi-modal.',
    },
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);

  const handleSend = async () => {
    if (!input.trim() || isLoading) return;
    const text = input.trim();
    setInput('');
    setMessages((prev) => [...prev, { role: 'user', text }]);
    setIsLoading(true);

    try {
      const reply = await onSendMessage(text);
      setMessages((prev) => [...prev, { role: 'assistant', text: reply }]);
      onSynthesizeVoice(reply);
    } catch (e: any) {
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', text: `Error: ${e?.message || 'Failed to connect to backend'}` },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const copyToClipboard = (text: string, index: number) => {
    navigator.clipboard.writeText(text);
    setCopiedIndex(index);
    setTimeout(() => setCopiedIndex(null), 2000);
  };

  return (
    <div className="flex flex-col lg:flex-row items-center justify-center gap-8 p-6 w-full max-w-6xl mx-auto h-full overflow-y-auto">
      {/* Device Mockup */}
      <div className="relative w-[340px] sm:w-[380px] h-[680px] bg-neutral-950 border-[6px] border-neutral-800 rounded-[44px] shadow-[0_25px_60px_rgba(0,0,0,0.8),0_0_40px_rgba(6,182,212,0.15)] flex flex-col overflow-hidden shrink-0">
        {/* Dynamic Island / Camera Punch Hole */}
        <div className="absolute top-2 left-1/2 -translate-x-1/2 w-28 h-5 bg-neutral-900 rounded-full z-30 flex items-center justify-between px-3">
          <div className="w-2.5 h-2.5 rounded-full bg-neutral-950 border border-neutral-700/60" />
          <div className="flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
          </div>
        </div>

        {/* Android Status Bar */}
        <div className="h-9 bg-neutral-900/90 text-neutral-400 text-[11px] font-medium flex items-center justify-between px-7 pt-1 shrink-0 z-20">
          <span>9:41</span>
          <div className="flex items-center gap-1.5">
            <span>5G</span>
            <span>100%</span>
          </div>
        </div>

        {/* Compose TopAppBar */}
        <div className="h-14 bg-neutral-900/95 border-b border-neutral-800/80 px-4 flex items-center justify-between shrink-0 z-10">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-cyan-500 to-indigo-600 flex items-center justify-center shadow-md">
              <span className="text-white text-xs font-bold">A</span>
            </div>
            <div>
              <div className="text-xs font-bold text-neutral-100 flex items-center gap-1">
                ANAYA AI
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
              </div>
              <div className="text-[10px] text-cyan-400 font-mono">Gemini 3.8 Compose</div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setMessages([{ role: 'assistant', text: 'Chat refreshed.' }])}
              className="p-1.5 text-neutral-400 hover:text-neutral-200"
              title="Reset Chat"
            >
              <RefreshCw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Android Persona Chips Row */}
        <div className="bg-neutral-900/50 border-b border-neutral-800/50 px-3 py-1.5 flex gap-1.5 overflow-x-auto shrink-0 no-scrollbar">
          {(
            [
              ['balanced', 'Balanced'],
              ['architect', 'Architect'],
              ['creative', 'Creative'],
              ['concise', 'Brief'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              onClick={() => onSelectPersona(id)}
              className={`px-2.5 py-0.5 rounded-full text-[10px] font-medium transition-all shrink-0 cursor-pointer ${
                activePersona === id
                  ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/50'
                  : 'bg-neutral-800/60 text-neutral-400 border border-transparent'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Messages LazyColumn */}
        <div className="flex-1 overflow-y-auto p-3.5 flex flex-col gap-3 bg-gradient-to-b from-neutral-950 via-neutral-900 to-neutral-950">
          {messages.map((m, idx) => (
            <div
              key={idx}
              className={`flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'}`}
            >
              <div
                className={`max-w-[85%] p-3 rounded-2xl text-[12px] leading-relaxed shadow-sm ${
                  m.role === 'user'
                    ? 'bg-gradient-to-r from-cyan-600 to-blue-700 text-white rounded-br-xs'
                    : 'bg-neutral-800/90 text-neutral-200 border border-neutral-700/60 rounded-bl-xs'
                }`}
              >
                {m.text}
              </div>

              {m.role === 'assistant' && (
                <div className="flex items-center gap-3 mt-1 ml-1 text-[10px] text-neutral-400">
                  <button
                    onClick={() => onSynthesizeVoice(m.text)}
                    className="hover:text-cyan-400 flex items-center gap-1 cursor-pointer"
                  >
                    <Volume2 className="w-3 h-3" /> Speak
                  </button>
                  <button
                    onClick={() => copyToClipboard(m.text, idx)}
                    className="hover:text-cyan-400 flex items-center gap-1 cursor-pointer"
                  >
                    {copiedIndex === idx ? (
                      <>
                        <Check className="w-3 h-3 text-emerald-400" /> Copied
                      </>
                    ) : (
                      'Copy'
                    )}
                  </button>
                </div>
              )}
            </div>
          ))}

          {isLoading && (
            <div className="flex items-center gap-2 p-2 text-cyan-400 text-[11px] animate-pulse">
              <Sparkles className="w-3.5 h-3.5" />
              <span>ANAYA is thinking...</span>
            </div>
          )}
        </div>

        {/* Android Input Row */}
        <div className="p-2.5 bg-neutral-900/95 border-t border-neutral-800 flex items-center gap-1.5 shrink-0">
          <button className="p-1.5 text-neutral-400 hover:text-cyan-400 rounded-full">
            <ImageIcon className="w-4 h-4" />
          </button>
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSend()}
            placeholder="Message ANAYA..."
            className="flex-1 bg-neutral-800/80 border border-neutral-700/50 rounded-full px-3.5 py-1.5 text-xs text-neutral-100 placeholder-neutral-500 outline-none focus:border-cyan-500/60"
          />
          <button
            onClick={handleSend}
            disabled={isLoading || !input.trim()}
            className="w-8 h-8 rounded-full bg-gradient-to-tr from-cyan-500 to-indigo-600 text-white flex items-center justify-center disabled:opacity-40 shadow-sm cursor-pointer"
          >
            <Send className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Android Gesture Bar */}
        <div className="h-4 bg-neutral-900 flex items-center justify-center shrink-0">
          <div className="w-24 h-1 bg-neutral-700 rounded-full" />
        </div>
      </div>

      {/* Simulator Info & Kotlin Specs Card */}
      <div className="max-w-md flex flex-col gap-4 text-neutral-300">
        <div className="p-5 bg-neutral-900/80 border border-neutral-800 rounded-2xl shadow-lg">
          <div className="flex items-center gap-2 text-cyan-400 font-bold mb-2">
            <Smartphone className="w-5 h-5" />
            <h3 className="text-base text-neutral-100">Android Studio Client Specs</h3>
          </div>
          <p className="text-xs text-neutral-400 leading-relaxed mb-4">
            The native Android project is generated in <code className="text-cyan-300 font-mono">ANAYA-AI/android/</code>. Built with modern Android best practices:
          </p>
          <ul className="text-xs space-y-2 text-neutral-300">
            <li className="flex items-start gap-2">
              <span className="text-cyan-400">✓</span>
              <span><strong>UI Toolkit</strong>: 100% Jetpack Compose with Material 3 & Dark Theme</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-cyan-400">✓</span>
              <span><strong>Architecture</strong>: MVVM with StateFlow & Coroutines</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-cyan-400">✓</span>
              <span><strong>Networking</strong>: Retrofit 2 + OkHttp 4 with automatic JSON DTO parsing</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-cyan-400">✓</span>
              <span><strong>Voice Engine</strong>: Native SpeechRecognizer + MediaPlayer 24kHz audio synthesis</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-cyan-400">✓</span>
              <span><strong>Vision</strong>: Coil Compose with Camera & Gallery base64 attachment</span>
            </li>
          </ul>

          <div className="mt-5 flex gap-2">
            <button
              onClick={onOpenCodeView}
              className="flex-1 flex items-center justify-center gap-2 px-3 py-2 bg-cyan-600/20 hover:bg-cyan-600/30 text-cyan-300 border border-cyan-500/40 rounded-xl text-xs font-semibold transition-all cursor-pointer"
            >
              <Code2 className="w-4 h-4" />
              <span>Inspect Android Source Code</span>
            </button>
          </div>
        </div>

        <div className="p-4 bg-neutral-900/50 border border-neutral-800/80 rounded-xl text-[11px] text-neutral-400">
          <strong className="text-neutral-200">Emulator Connection Note:</strong> When launching in Android Studio, Retrofit connects to <code className="text-cyan-300 font-mono">http://10.0.2.2:5000/</code> which bridges directly to your local Node.js backend.
        </div>
      </div>
    </div>
  );
};
