/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect } from 'react';
import {
  Send,
  Mic,
  MicOff,
  Image as ImageIcon,
  X,
  Volume2,
  VolumeX,
  RotateCcw,
  Sparkles,
  Copy,
  Check,
  Square,
  RefreshCw,
  Globe,
  Newspaper,
  Sun,
  Moon,
  Cpu,
  Bot,
  AlertCircle,
  Palette,
  Download,
  Maximize2,
  Languages,
  Wand2,
} from 'lucide-react';
import anayaAvatar from './assets/images/anaya_photo_avatar_1791184222230.jpg';
import { WeatherSensor, WeatherData } from './components/WeatherSensor';
import { TopBarCalendar } from './components/TopBarCalendar';
import { PWAInstallButton, OfflineIndicator } from './components/PWAInstallButton';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: number;
  engine?: string;
  image?: {
    dataUrl: string;
    mimeType: string;
  };
  generatedImage?: {
    dataUrl: string;
    prompt: string;
    enhancedPrompt?: string;
  };
  isError?: boolean;
}

export default function App() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [attachedImage, setAttachedImage] = useState<{
    dataUrl: string;
    mimeType: string;
    base64: string;
  } | null>(null);
  const [weatherData, setWeatherData] = useState<WeatherData | null>(null);

  // Regional Language Selection: 'hindi' | 'rajasthani' | 'punjabi' | 'haryanvi' | 'english'
  const [selectedLanguage, setSelectedLanguage] = useState<'hindi' | 'rajasthani' | 'punjabi' | 'haryanvi' | 'english'>(() => {
    try {
      const saved = localStorage.getItem('anaya_selected_language');
      if (['hindi', 'rajasthani', 'punjabi', 'haryanvi', 'english'].includes(saved as string)) {
        return saved as any;
      }
    } catch {}
    return 'hindi';
  });

  useEffect(() => {
    try {
      localStorage.setItem('anaya_selected_language', selectedLanguage);
    } catch {}
  }, [selectedLanguage]);

  // Text-to-Image Generation States
  const [isImageModalOpen, setIsImageModalOpen] = useState(false);
  const [imagePromptInput, setImagePromptInput] = useState('');
  const [imageStyle, setImageStyle] = useState('photorealistic');
  const [imageAspectRatio, setImageAspectRatio] = useState('1:1');
  const [isGeneratingImage, setIsGeneratingImage] = useState(false);
  const [generatedResult, setGeneratedResult] = useState<{
    dataUrl: string;
    prompt: string;
    enhancedPrompt?: string;
  } | null>(null);
  const [previewImageModal, setPreviewImageModal] = useState<string | null>(null);

  // AI Model Engine: Google Gemini (default) or ChatGPT OpenAI
  const [selectedEngine, setSelectedEngine] = useState<'gemini' | 'openai'>(() => {
    try {
      const saved = localStorage.getItem('anaya_selected_engine');
      if (saved === 'gemini' || saved === 'openai') return saved;
    } catch {}
    return 'gemini';
  });

  useEffect(() => {
    try {
      localStorage.setItem('anaya_selected_engine', selectedEngine);
    } catch {}
  }, [selectedEngine]);

  // Voice & Audio states (Default: Anaya Indian Female Voice)
  const [autoVoice, setAutoVoice] = useState(true);
  const [isPlayingVoice, setIsPlayingVoice] = useState(false);
  const [selectedVoice, setSelectedVoice] = useState('anaya-indian-female');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Modern Microphone Sensor States
  const [isRecording, setIsRecording] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [audioLevel, setAudioLevel] = useState(0);
  const [micNotice, setMicNotice] = useState<string | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const animationFrameRef = useRef<number | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const speechRecognitionRef = useRef<any>(null);
  const transcriptCapturedRef = useRef<string>('');

  // User Theme Preference: 'dark' | 'light' with localStorage persistence
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    try {
      const saved = localStorage.getItem('anaya_theme_preference');
      if (saved === 'dark' || saved === 'light') {
        return saved;
      }
    } catch {
      // fallback
    }
    return 'dark';
  });

  useEffect(() => {
    try {
      localStorage.setItem('anaya_theme_preference', theme);
    } catch {
      // ignore
    }
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
      root.classList.remove('light');
    } else {
      root.classList.remove('dark');
      root.classList.add('light');
    }
  }, [theme]);

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  const fileInputRef = useRef<HTMLInputElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const audioElementRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  // Handle Photo / Image selection with automatic canvas optimization
  const handlePhotoSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const rawDataUrl = event.target?.result as string;
      const img = new Image();
      img.onload = () => {
        // Optimize image resolution to max 1280px to avoid network/payload 503 timeouts
        const maxDim = 1280;
        let width = img.width;
        let height = img.height;
        if (width > maxDim || height > maxDim) {
          if (width > height) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx?.drawImage(img, 0, 0, width, height);
        const optimizedDataUrl = canvas.toDataURL('image/jpeg', 0.85);
        const base64 = optimizedDataUrl.split(',')[1];
        setAttachedImage({
          dataUrl: optimizedDataUrl,
          mimeType: 'image/jpeg',
          base64,
        });
      };
      img.src = rawDataUrl;
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  // Stop recording & cleanup media streams
  const stopRecordingMedia = () => {
    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
      animationFrameRef.current = null;
    }
    if (audioContextRef.current) {
      try {
        audioContextRef.current.close();
      } catch (e) {}
      audioContextRef.current = null;
    }
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((track) => track.stop());
      mediaStreamRef.current = null;
    }
    if (speechRecognitionRef.current) {
      try {
        speechRecognitionRef.current.stop();
      } catch (e) {}
      speechRecognitionRef.current = null;
    }
    setAudioLevel(0);
    setIsRecording(false);
  };

  // Modern Microphone Sensor with Live Soundwave Analyser and Dual-Mode Speech Recognition
  const toggleMicrophone = async () => {
    if (isRecording) {
      // User tapped stop: finish and process
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        mediaRecorderRef.current.stop();
      } else {
        stopRecordingMedia();
      }
      return;
    }

    setMicNotice(null);
    transcriptCapturedRef.current = '';

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });

      mediaStreamRef.current = stream;
      setIsRecording(true);

      // 1. AudioContext for live microphone sensor volume meter
      try {
        const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
        if (AudioCtx) {
          const audioCtx = new AudioCtx();
          audioContextRef.current = audioCtx;
          const source = audioCtx.createMediaStreamSource(stream);
          const analyser = audioCtx.createAnalyser();
          analyser.fftSize = 64;
          source.connect(analyser);
          analyserRef.current = analyser;

          const dataArray = new Uint8Array(analyser.frequencyBinCount);
          const updateLevel = () => {
            if (!analyserRef.current) return;
            analyserRef.current.getByteFrequencyData(dataArray);
            let sum = 0;
            for (let i = 0; i < dataArray.length; i++) {
              sum += dataArray[i];
            }
            const avg = sum / dataArray.length;
            setAudioLevel(Math.min(100, Math.round((avg / 128) * 100)));
            animationFrameRef.current = requestAnimationFrame(updateLevel);
          };
          updateLevel();
        }
      } catch (acErr) {
        console.warn('AudioContext visualization notice:', acErr);
      }

      // 2. MediaRecorder for reliable audio capture & server transcription
      const mimeType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
        ? 'audio/webm;codecs=opus'
        : MediaRecorder.isTypeSupported('audio/webm')
        ? 'audio/webm'
        : 'audio/mp4';

      audioChunksRef.current = [];
      const recorder = new MediaRecorder(stream, { mimeType });
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) {
          audioChunksRef.current.push(e.data);
        }
      };

      recorder.onstop = async () => {
        stopRecordingMedia();

        // If SpeechRecognition already captured words, we don't need server transcribe
        if (transcriptCapturedRef.current && transcriptCapturedRef.current.trim().length > 0) {
          return;
        }

        // If empty transcript, send recorded audio blob to Gemini /api/transcribe
        if (audioChunksRef.current.length > 0) {
          try {
            setIsTranscribing(true);
            const audioBlob = new Blob(audioChunksRef.current, { type: mimeType });
            const reader = new FileReader();
            reader.onload = async () => {
              const base64Audio = (reader.result as string)?.split(',')[1];
              if (base64Audio) {
                const transRes = await fetch('/api/transcribe', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({
                    audioData: base64Audio,
                    mimeType,
                  }),
                });
                if (transRes.ok) {
                  const transData = await transRes.json();
                  if (transData.text && transData.text.trim()) {
                    setInput((prev) => (prev ? `${prev} ${transData.text.trim()}` : transData.text.trim()));
                  }
                }
              }
              setIsTranscribing(false);
            };
            reader.readAsDataURL(audioBlob);
          } catch (tErr) {
            console.warn('Transcription error:', tErr);
            setIsTranscribing(false);
          }
        }
      };

      recorder.start(250);

      // 3. Browser SpeechRecognition (Hindi & Indian English support)
      const SpeechRecognition =
        (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

      if (SpeechRecognition) {
        try {
          const recognition = new SpeechRecognition();
          recognition.continuous = true;
          recognition.interimResults = true;
          recognition.lang = selectedLanguage === 'punjabi' ? 'pa-IN' : 'hi-IN'; // adapts to Punjabi or Hindi/regional

          recognition.onresult = (event: any) => {
            let fullText = '';
            for (let i = 0; i < event.results.length; i++) {
              fullText += event.results[i][0].transcript;
            }
            if (fullText.trim()) {
              transcriptCapturedRef.current = fullText.trim();
              setInput(fullText.trim());
            }
          };

          recognition.onerror = (err: any) => {
            console.warn('SpeechRecognition notice:', err?.error);
          };

          recognition.start();
          speechRecognitionRef.current = recognition;
        } catch (srErr) {
          console.warn('SpeechRecognition start notice:', srErr);
        }
      }
    } catch (err: any) {
      console.warn('Microphone access notice:', err);
      setIsRecording(false);
      setMicNotice('Microphone access is blocked or unavailable. Please enable microphone permissions in your browser address bar.');
      setTimeout(() => setMicNotice(null), 6000);
    }
  };

  // Voice speech synthesis with Beautiful Indian Female Voice & Regional Dialects
  const speakText = async (text: string) => {
    stopVoice();

    const cleanText = text
      .replace(/```[\s\S]*?```/g, 'Code omitted.')
      .replace(/[*#_`~]/g, '')
      .slice(0, 500);

    setIsPlayingVoice(true);

    try {
      const res = await fetch('/api/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: cleanText,
          voice: selectedVoice,
          language: selectedLanguage,
        }),
      });

      if (res.ok) {
        const data = await res.json();
        if (data.audio) {
          const audio = new Audio(`data:audio/wav;base64,${data.audio}`);
          audioElementRef.current = audio;
          audio.onended = () => setIsPlayingVoice(false);
          audio.onerror = () => setIsPlayingVoice(false);
          await audio.play();
          return;
        }
      }
    } catch (err) {
      console.warn('Backend TTS notice, switching to browser speech synthesis:', err);
    }

    // High quality Indian female voice via browser Web Speech API
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(cleanText);
      const voices = window.speechSynthesis.getVoices();

      // Find regional Punjabi voice if Punjabi is active, or Indian Hindi/English female voice
      const regionalVoice =
        (selectedLanguage === 'punjabi' && voices.find((v) => v.lang.startsWith('pa') || v.name.toLowerCase().includes('punjabi'))) ||
        voices.find(
          (v) =>
            (v.lang === 'hi-IN' || v.lang === 'en-IN') &&
            (v.name.includes('Female') ||
              v.name.includes('Neerja') ||
              v.name.includes('Swara') ||
              v.name.includes('Lekha') ||
              v.name.includes('Kalpana') ||
              v.name.includes('Google हिन्दी') ||
              v.name.includes('Google Indian English'))
        ) ||
        voices.find((v) => v.lang === 'hi-IN' || v.lang.startsWith('hi')) ||
        voices.find((v) => v.lang === 'en-IN') ||
        voices.find((v) => v.name.toLowerCase().includes('female') || v.name.toLowerCase().includes('samantha')) ||
        voices[0];

      if (regionalVoice) utterance.voice = regionalVoice;
      utterance.pitch = 1.15; // sweet, gentle feminine pitch
      utterance.rate = 0.98; // natural clear pace
      utterance.onend = () => setIsPlayingVoice(false);
      utterance.onerror = () => setIsPlayingVoice(false);
      window.speechSynthesis.speak(utterance);
    } else {
      setIsPlayingVoice(false);
    }
  };

  const stopVoice = () => {
    if (audioElementRef.current) {
      audioElementRef.current.pause();
      audioElementRef.current.currentTime = 0;
      audioElementRef.current = null;
    }
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setIsPlayingVoice(false);
  };

  // Text-to-Image Generation Handler
  const handleGenerateImage = async (customPrompt?: string) => {
    const promptToUse = (customPrompt || imagePromptInput).trim();
    if (!promptToUse) return;

    setIsGeneratingImage(true);
    try {
      const res = await fetch('/api/generate-image', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: promptToUse,
          style: imageStyle,
          aspectRatio: imageAspectRatio,
          language: selectedLanguage,
        }),
      });

      const data = await res.json();
      if (data.success && data.dataUrl) {
        setGeneratedResult({
          dataUrl: data.dataUrl,
          prompt: promptToUse,
          enhancedPrompt: data.enhancedPrompt,
        });
      } else {
        alert(data.error || 'Photo generation failed. Please try again.');
      }
    } catch (err: any) {
      console.error('Image generation error:', err);
      alert('Could not generate image. Please check your network connection.');
    } finally {
      setIsGeneratingImage(false);
    }
  };

  const insertGeneratedImageIntoChat = (imgData: { dataUrl: string; prompt: string }) => {
    const regionalCaption =
      selectedLanguage === 'rajasthani'
        ? `लीजिए हुकम! आपरे कहे मुजब आ सुंदर फोटो तैय्यार कर दी सा: **"${imgData.prompt}"**`
        : selectedLanguage === 'punjabi'
        ? `ਲਓ ਜੀ! ਤੁਹਾਡੀ ਕਹੀ ਹੋਈ ਫੋਟੋ ਤਿਆਰ ਐ ਜੀ: **"${imgData.prompt}"**`
        : selectedLanguage === 'haryanvi'
        ? `ले भाई! तेरे कहे तै आ घणी बढ़िया फोटो बणा दी सै: **"${imgData.prompt}"**`
        : `ये लीजिए! आपकी पसंद के अनुसार तस्वीर तैयार है: **"${imgData.prompt}"**`;

    const assistantMessage: ChatMessage = {
      id: crypto.randomUUID(),
      role: 'assistant',
      content: regionalCaption,
      timestamp: Date.now(),
      generatedImage: imgData,
    };
    setMessages((prev) => [...prev, assistantMessage]);
    setIsImageModalOpen(false);
    setGeneratedResult(null);
    setImagePromptInput('');
  };

  // Send message with automatic retry on 503/transient network issues
  const handleSend = async (retryFailedId?: string) => {
    let textToSend = input.trim();
    let photoToSend = attachedImage;

    let payloadMessages = [...messages];

    if (retryFailedId) {
      // Find the failed message and the user prompt preceding it
      const failedIdx = messages.findIndex((m) => m.id === retryFailedId);
      if (failedIdx > 0) {
        const prevUserMsg = messages[failedIdx - 1];
        textToSend = prevUserMsg.content;
        photoToSend = prevUserMsg.image
          ? {
              dataUrl: prevUserMsg.image.dataUrl,
              mimeType: prevUserMsg.image.mimeType,
              base64: prevUserMsg.image.dataUrl.split(',')[1],
            }
          : null;
        // Strip the failed message
        payloadMessages = messages.filter((m) => m.id !== retryFailedId);
        setMessages(payloadMessages);
      }
    } else {
      if (!textToSend && !photoToSend) return;

      setInput('');
      setAttachedImage(null);

      const userMessage: ChatMessage = {
        id: crypto.randomUUID(),
        role: 'user',
        content: textToSend || 'Photo attached.',
        timestamp: Date.now(),
        image: photoToSend ? { dataUrl: photoToSend.dataUrl, mimeType: photoToSend.mimeType } : undefined,
      };

      payloadMessages = [...messages, userMessage];
      setMessages(payloadMessages);
    }

    setIsLoading(true);

    let lastError: any = null;
    let replyText = '';
    let autoGenImage: { dataUrl: string; prompt: string } | undefined = undefined;

    // Try up to 2 times
    for (let attempt = 1; attempt <= 2; attempt++) {
      try {
        const res = await fetch('/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            messages: payloadMessages.map((m) => ({ role: m.role, content: m.content })),
            persona: 'balanced',
            image: photoToSend ? { data: photoToSend.base64, mimeType: photoToSend.mimeType } : null,
            weatherData,
            engine: selectedEngine,
            language: selectedLanguage,
          }),
        });

        const data = await res.json();
        if (data.error) throw new Error(data.error);

        replyText = data.content || 'I processed your request.';
        if (data.generatedImage) {
          autoGenImage = data.generatedImage;
        }
        break;
      } catch (err: any) {
        lastError = err;
        console.warn(`[Client] Chat attempt ${attempt} failed:`, err?.message);
        if (attempt === 1) {
          await new Promise((r) => setTimeout(r, 800));
        }
      }
    }

    setIsLoading(false);

    if (replyText) {
      const assistantMessage: ChatMessage = {
        id: crypto.randomUUID(),
        role: 'assistant',
        content: replyText,
        timestamp: Date.now(),
        engine: selectedEngine === 'openai' ? 'ChatGPT (OpenAI)' : 'Google Gemini',
        generatedImage: autoGenImage,
      };

      setMessages((prev) => [...prev, assistantMessage]);

      if (autoVoice && assistantMessage.content) {
        speakText(assistantMessage.content);
      }
    } else {
      setMessages((prev) => [
        ...prev,
        {
          id: crypto.randomUUID(),
          role: 'assistant',
          content: `⚠️ Server temporarily busy (${lastError?.message || '503 Service Unavailable'}). Kripya neeche diye gaye Retry button par click karein.`,
          timestamp: Date.now(),
          isError: true,
        },
      ]);
    }
  };

  const copyText = (content: string, id: string) => {
    navigator.clipboard.writeText(content);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    /* Single Unified Background (No sidebar, no double background) */
    <div className="flex flex-col h-screen w-screen bg-neutral-100 dark:bg-neutral-950 text-neutral-900 dark:text-neutral-100 overflow-hidden select-none font-sans transition-colors duration-200">
      {/* Top Chronometer & Hindu Calendar Bar (Day, Time, Date, Month, Year, Vikram Samvat) */}
      <TopBarCalendar />

      {/* Top Header */}
      <header className="h-16 border-b border-neutral-200 dark:border-neutral-800/80 px-4 sm:px-6 flex items-center justify-between bg-white/90 dark:bg-neutral-950/90 backdrop-blur-md shrink-0 transition-colors">
        <div className="flex items-center gap-3">
          <div className="relative">
            <img
              src={anayaAvatar}
              alt="ANAYA AI"
              className="w-10 h-10 rounded-2xl object-cover ring-2 ring-cyan-500/50 shadow-[0_0_20px_rgba(6,182,212,0.4)]"
            />
            <span className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full bg-emerald-500 ring-2 ring-white dark:ring-neutral-950" />
          </div>

          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-base font-extrabold tracking-tight text-neutral-900 dark:text-neutral-100">
                ANAYA<span className="text-cyan-600 dark:text-cyan-400">.AI</span>
              </h1>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-cyan-500/10 text-cyan-600 dark:text-cyan-300 border border-cyan-500/20 font-semibold">
                Online
              </span>
            </div>
            <p className="text-xs text-neutral-500 dark:text-neutral-400">Chat • Voice • Microphone • Photo Analysis</p>
          </div>
        </div>

        {/* Header Controls: Language Selector, Photo Studio, Engine, Theme, Weather, Voice, Reset */}
        <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap justify-end">
          {/* Regional Language Selector (Rajasthani, Punjabi, Haryanvi, Hindi, English) */}
          <div className="flex items-center gap-1 bg-neutral-100 dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-800 rounded-lg p-0.5 shadow-xs">
            <Languages className="w-3.5 h-3.5 text-neutral-500 ml-1.5 shrink-0" />
            <select
              value={selectedLanguage}
              onChange={(e) => {
                const lang = e.target.value as any;
                setSelectedLanguage(lang);
                if (lang === 'rajasthani') setSelectedVoice('anaya-rajasthani');
                else if (lang === 'punjabi') setSelectedVoice('anaya-punjabi');
                else if (lang === 'haryanvi') setSelectedVoice('anaya-haryanvi');
                else setSelectedVoice('anaya-indian-female');
              }}
              className="bg-transparent text-xs font-semibold text-neutral-800 dark:text-neutral-200 px-1.5 py-1 outline-none cursor-pointer"
              title="Regional Language / भाषा चुनें (राजस्थानी, पंजाबी, हरियाणवी, हिंदी)"
            >
              <option value="hindi">🇮🇳 हिंदी (Hindi)</option>
              <option value="rajasthani">🏜️ राजस्थानी (मारवाड़ी)</option>
              <option value="punjabi">🌾 ਪੰਜਾਬੀ (Punjabi)</option>
              <option value="haryanvi">🚜 हरियाणवी (Haryanvi)</option>
              <option value="english">🌐 English</option>
            </select>
          </div>

          {/* PWA Phone Install Button */}
          <PWAInstallButton />

          {/* AI Text to Photo Generator Studio Button */}
          <button
            onClick={() => setIsImageModalOpen(true)}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-gradient-to-r from-purple-500/20 via-pink-500/20 to-amber-500/20 hover:from-purple-500/30 hover:to-pink-500/30 text-purple-700 dark:text-purple-300 border border-purple-500/30 transition-all cursor-pointer shadow-xs"
            title="Text se Photo Banayein (AI Image Studio)"
          >
            <Wand2 className="w-3.5 h-3.5 text-purple-500 shrink-0" />
            <span className="hidden sm:inline">फोटो बनाएं</span>
          </button>

          {/* AI Model Engine Switcher (Google Gemini / ChatGPT OpenAI) */}
          <div className="flex items-center gap-1 bg-neutral-100 dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-800 rounded-lg p-0.5 shadow-xs">
            <select
              value={selectedEngine}
              onChange={(e) => setSelectedEngine(e.target.value as 'gemini' | 'openai')}
              className="bg-transparent text-xs font-semibold text-neutral-800 dark:text-neutral-200 px-2 py-1 outline-none cursor-pointer"
              title="Switch AI Engine: Google Gemini 3.8 Flash vs ChatGPT OpenAI"
            >
              <option value="gemini">⚡ Gemini 3.8 Flash</option>
              <option value="openai">🤖 ChatGPT (OpenAI)</option>
            </select>
          </div>

          {/* Theme Toggle Button (Light / Dark) */}
          <button
            onClick={toggleTheme}
            className="p-2 text-neutral-600 dark:text-neutral-300 hover:text-cyan-600 dark:hover:text-cyan-300 bg-neutral-100 dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-800 hover:border-cyan-500/50 rounded-xl transition-all cursor-pointer shadow-xs"
            title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            aria-label="Toggle Theme"
          >
            {theme === 'dark' ? (
              <Sun className="w-4 h-4 text-amber-400 hover:rotate-45 transition-transform" />
            ) : (
              <Moon className="w-4 h-4 text-indigo-600 hover:-rotate-12 transition-transform" />
            )}
          </button>

          {/* Live Real-time Weather Sensor */}
          <WeatherSensor onWeatherUpdate={setWeatherData} />

          {/* Indian Female Voice Selector */}
          <select
            value={selectedVoice}
            onChange={(e) => setSelectedVoice(e.target.value)}
            className="bg-neutral-100 dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-800 text-xs font-medium text-neutral-800 dark:text-neutral-300 rounded-lg px-2 py-1.5 outline-none cursor-pointer hover:border-cyan-500 transition-colors hidden md:inline-block"
            title="Choose Anaya Indian Female Voice"
          >
            <option value="anaya-indian-female">🌸 Anaya (Indian Sweet)</option>
            <option value="anaya-rajasthani">🏜️ Anaya (राजस्थानी)</option>
            <option value="anaya-punjabi">🌾 Anaya (ਪੰਜਾਬੀ)</option>
            <option value="anaya-haryanvi">🚜 Anaya (हरियाणवी)</option>
            <option value="anaya-melodious">🌷 Anaya (Melodious)</option>
            <option value="anaya-gentle">✨ Anaya (Soft & Calm)</option>
            <option value="Kore">🎙️ Kore (Warm)</option>
          </select>

          {/* Auto-Voice Toggle */}
          <button
            onClick={() => {
              if (isPlayingVoice) stopVoice();
              setAutoVoice(!autoVoice);
            }}
            className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
              autoVoice
                ? 'bg-cyan-500/20 text-cyan-700 dark:text-cyan-300 border border-cyan-500/40'
                : 'bg-neutral-100 dark:bg-neutral-900 text-neutral-600 dark:text-neutral-400 border border-neutral-300 dark:border-neutral-800'
            }`}
            title="Toggle voice speech response"
          >
            {autoVoice ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
            <span className="hidden sm:inline">{autoVoice ? 'Voice ON' : 'Voice OFF'}</span>
          </button>

          {/* Reset Conversation */}
          {messages.length > 0 && (
            <button
              onClick={() => {
                stopVoice();
                setMessages([]);
              }}
              className="p-2 text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-200 bg-neutral-100 dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-800 rounded-lg transition-colors cursor-pointer"
              title="Clear conversation"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          )}
        </div>
      </header>

      {/* Main Chat Area */}
      <div className="flex-1 overflow-y-auto px-4 py-6 sm:px-8 space-y-4 max-w-4xl mx-auto w-full">
        {messages.length === 0 ? (
          /* Clean Welcome Screen with Language Switcher & Photo Studio Highlights */
          <div className="flex flex-col items-center justify-center text-center my-8 sm:my-12 px-4">
            <div className="relative mx-auto mb-4 group">
              <div className="w-24 h-24 rounded-3xl p-1 bg-gradient-to-tr from-cyan-400 via-indigo-500 to-purple-500 shadow-[0_0_40px_rgba(6,182,212,0.5)]">
                <img
                  src={anayaAvatar}
                  alt="ANAYA AI Avatar"
                  className="w-full h-full rounded-[20px] object-cover"
                />
              </div>
              <span className="absolute -bottom-1 -right-1 w-4 h-4 rounded-full bg-emerald-500 ring-2 ring-neutral-950 animate-pulse" />
            </div>

            {/* Quick Regional Language Switcher Pills */}
            <div className="flex flex-wrap items-center justify-center gap-1.5 p-1 mb-4 bg-white/80 dark:bg-neutral-900/80 border border-neutral-200 dark:border-neutral-800 rounded-full shadow-xs">
              {[
                { id: 'hindi', label: '🇮🇳 हिंदी' },
                { id: 'rajasthani', label: '🏜️ राजस्थानी (मारवाड़ी)' },
                { id: 'punjabi', label: '🌾 ਪੰਜਾਬੀ (Punjabi)' },
                { id: 'haryanvi', label: '🚜 हरियाणवी (Haryanvi)' },
                { id: 'english', label: '🌐 English' },
              ].map((lang) => (
                <button
                  key={lang.id}
                  onClick={() => {
                    const l = lang.id as any;
                    setSelectedLanguage(l);
                    if (l === 'rajasthani') setSelectedVoice('anaya-rajasthani');
                    else if (l === 'punjabi') setSelectedVoice('anaya-punjabi');
                    else if (l === 'haryanvi') setSelectedVoice('anaya-haryanvi');
                    else setSelectedVoice('anaya-indian-female');
                  }}
                  className={`px-3 py-1 rounded-full text-xs font-semibold transition-all cursor-pointer ${
                    selectedLanguage === lang.id
                      ? 'bg-cyan-500 text-white shadow-xs'
                      : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white'
                  }`}
                >
                  {lang.label}
                </button>
              ))}
            </div>

            <h2 className="text-xl sm:text-2xl font-bold text-neutral-900 dark:text-neutral-100 mb-2">
              {selectedLanguage === 'rajasthani'
                ? 'खम्मा घणी सा! म्हे हां आपरी AI संगी ANAYA'
                : selectedLanguage === 'punjabi'
                ? 'ਸਤਿ ਸ੍ਰੀ ਅਕਾਲ ਜੀ! ਮੈਂ ਹਾਂ ਅਨਾਇਆ (ANAYA AI)'
                : selectedLanguage === 'haryanvi'
                ? 'राम राम जी! मन्ने कहवे सैं ANAYA AI'
                : selectedLanguage === 'english'
                ? 'Hello! I am ANAYA AI'
                : 'Namaste! I am ANAYA AI'}
            </h2>
            <p className="text-sm text-neutral-600 dark:text-neutral-400 max-w-md leading-relaxed mb-6">
              {selectedLanguage === 'rajasthani'
                ? 'थे म्हारै सूं मीठी मारवाड़ी में बात कर सको सा, माइक सूं बोल सको, मनपसंद फोटो बणावा सको अर हर सवाल पूछ सको।'
                : selectedLanguage === 'punjabi'
                ? 'ਤੁਸੀਂ ਮੇਰੇ ਨਾਲ ਮਿੱਠੀ ਪੰਜਾਬੀ ਵਿੱਚ ਗੱਲਬਾਤ ਕਰ ਸਕਦੇ ਹੋ, ਬੋਲ ਸਕਦੇ ਹੋ ਤੇ ਮਨਪਸੰਦ ਫੋਟੋਆਂ ਵੀ ਬਣਵਾ ਸਕਦੇ ਹੋ ਜੀ।'
                : selectedLanguage === 'haryanvi'
                ? 'भाई तू मन्ने देसी हरियाणवी में बोल कै, सवाल पूछ कै या कोई भी फोटो बणवाण खातर कह सकै सै।'
                : 'Aap mujhse baat kar sakte hain (text ya voice), mic se bol sakte hain, aur text se photo bhi banwa sakte hain.'}
            </p>

            {/* Quick Actions (Categorized & Tailored to Language & Image Gen) */}
            <div className="flex flex-wrap gap-2 justify-center max-w-xl">
              {/* Feature highlight: Photo Studio */}
              <button
                onClick={() => {
                  setImagePromptInput(
                    selectedLanguage === 'rajasthani'
                      ? 'एक सुंदर राजस्थानी महल, सोने री किरणें अर नाचता मोर'
                      : selectedLanguage === 'punjabi'
                      ? 'ਪੰਜਾਬ ਦੇ ਹਰੇ-ਭਰੇ ਸਰ੍ਹੋਂ ਦੇ ਖੇਤ ਅਤੇ ਰੰਗਲਾ ਟਰੈਕਟਰ'
                      : selectedLanguage === 'haryanvi'
                      ? 'हरियाणवी देसी गांव, नीम का पेड़ अर चौपाल'
                      : 'A majestic golden palace with peacocks in royal gardens'
                  );
                  setIsImageModalOpen(true);
                }}
                className="px-4 py-2 rounded-full bg-gradient-to-r from-purple-500/15 via-pink-500/15 to-amber-500/15 border border-purple-500/40 hover:border-purple-500 text-purple-700 dark:text-purple-300 text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 shadow-xs"
              >
                <Wand2 className="w-3.5 h-3.5 text-purple-500" />
                <span>🎨 AI से फोटो बनवाएं (Text to Photo Studio)</span>
              </button>

              {selectedLanguage === 'rajasthani' ? (
                <>
                  <button
                    onClick={() => setInput('खम्मा घणी सा! आप म्हांरी कांई-कांई सहायता कर सको?')}
                    className="px-3.5 py-1.5 rounded-full bg-white dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-800 hover:border-cyan-500 text-neutral-700 dark:text-neutral-300 text-xs font-medium transition-all cursor-pointer shadow-xs"
                  >
                    👋 खम्मा घणी सा (परिचय)
                  </button>
                  <button
                    onClick={() => setInput('म्हाने राजस्थान रा प्रमुख किला अर हवेलियां री गौरवगाथा बताओ सा।')}
                    className="px-3.5 py-1.5 rounded-full bg-white dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-800 hover:border-cyan-500 text-neutral-700 dark:text-neutral-300 text-xs font-medium transition-all cursor-pointer shadow-xs"
                  >
                    🏰 राजस्थान रा किला अर हवेलियां
                  </button>
                  <button
                    onClick={() => setInput('एक सुंदर राजस्थानी शाही महल अर मोर री फोटो बणाओ सा।')}
                    className="px-3.5 py-1.5 rounded-full bg-white dark:bg-neutral-900 border border-purple-400 hover:border-purple-600 text-purple-600 dark:text-purple-300 text-xs font-medium transition-all cursor-pointer flex items-center gap-1.5 shadow-xs"
                  >
                    🦚 मोर अर महल री फोटो बणाओ
                  </button>
                </>
              ) : selectedLanguage === 'punjabi' ? (
                <>
                  <button
                    onClick={() => setInput('ਸਤਿ ਸ੍ਰੀ ਅਕਾਲ ਜੀ! ਤੁਸੀਂ ਮੇਰੀ ਕੀ-ਕੀ ਮਦਦ ਕਰ ਸਕਦੇ ਹੋ ਜੀ?')}
                    className="px-3.5 py-1.5 rounded-full bg-white dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-800 hover:border-cyan-500 text-neutral-700 dark:text-neutral-300 text-xs font-medium transition-all cursor-pointer shadow-xs"
                  >
                    👋 ਸਤਿ ਸ੍ਰੀ ਅਕਾਲ ਜੀ (ਜਾਣ-ਪਛਾਣ)
                  </button>
                  <button
                    onClick={() => setInput('ਪੰਜਾਬ ਦੇ ਸੱਭਿਆਚਾਰ, ਮੇਲਿਆਂ ਅਤੇ ਵਿਰਸੇ ਬਾਰੇ ਦੱਸੋ ਜੀ।')}
                    className="px-3.5 py-1.5 rounded-full bg-white dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-800 hover:border-cyan-500 text-neutral-700 dark:text-neutral-300 text-xs font-medium transition-all cursor-pointer shadow-xs"
                  >
                    🌾 ਪੰਜਾਬ ਦਾ ਸੱਭਿਆਚਾਰ ਤੇ ਵਿਰਸਾ
                  </button>
                  <button
                    onClick={() => setInput('ਪੰਜਾਬ ਦੇ ਸੁਨਹਿਰੀ ਸਰ੍ਹੋਂ ਦੇ ਖੇਤਾਂ ਅਤੇ ਟਰੈਕਟਰ ਦੀ ਸੋਹਣੀ ਫੋਟੋ ਬਣਾਓ ਜੀ।')}
                    className="px-3.5 py-1.5 rounded-full bg-white dark:bg-neutral-900 border border-purple-400 hover:border-purple-600 text-purple-600 dark:text-purple-300 text-xs font-medium transition-all cursor-pointer flex items-center gap-1.5 shadow-xs"
                  >
                    🚜 ਸਰ੍ਹੋਂ ਦੇ ਖੇਤਾਂ ਦੀ ਫੋਟੋ ਬਣਾਓ
                  </button>
                </>
              ) : selectedLanguage === 'haryanvi' ? (
                <>
                  <button
                    onClick={() => setInput('राम राम जी! के हाल-चाल सै भाई? मन्ने बताओ कित मदद कर सको?')}
                    className="px-3.5 py-1.5 rounded-full bg-white dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-800 hover:border-cyan-500 text-neutral-700 dark:text-neutral-300 text-xs font-medium transition-all cursor-pointer shadow-xs"
                  >
                    👋 राम राम जी (के हाल सै)
                  </button>
                  <button
                    onClick={() => setInput('हरियाणा के देसी खान-पान, अखाड़े अर भाईचारे के बारे में बताओ।')}
                    className="px-3.5 py-1.5 rounded-full bg-white dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-800 hover:border-cyan-500 text-neutral-700 dark:text-neutral-300 text-xs font-medium transition-all cursor-pointer shadow-xs"
                  >
                    🥛 देसी दूध-दही अर अखाड़ा
                  </button>
                  <button
                    onClick={() => setInput('एक देसी हरियाणवी गांव, नीम का पेड़ अर हुक्के की बढ़िया फोटो बणा दे भाई।')}
                    className="px-3.5 py-1.5 rounded-full bg-white dark:bg-neutral-900 border border-purple-400 hover:border-purple-600 text-purple-600 dark:text-purple-300 text-xs font-medium transition-all cursor-pointer flex items-center gap-1.5 shadow-xs"
                  >
                    🚜 हरियाणवी गांव की फोटो बणाओ
                  </button>
                </>
              ) : (
                <>
                  <button
                    onClick={() => setInput('Namaste ANAYA, aap kya kya kar sakti hain?')}
                    className="px-3.5 py-1.5 rounded-full bg-white dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-800 hover:border-cyan-500 text-neutral-700 dark:text-neutral-300 text-xs font-medium transition-all cursor-pointer shadow-xs"
                  >
                    👋 Introduction & Features
                  </button>
                  <button
                    onClick={() => setInput('Mujhe ek beautiful daily routine aur study plan bana kar do.')}
                    className="px-3.5 py-1.5 rounded-full bg-white dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-800 hover:border-cyan-500 text-neutral-700 dark:text-neutral-300 text-xs font-medium transition-all cursor-pointer shadow-xs"
                  >
                    📅 Daily Routine & Plan
                  </button>
                  <button
                    onClick={() => setInput('Ek sundar mor ki photo banao royal palace ke bageeche me.')}
                    className="px-3.5 py-1.5 rounded-full bg-white dark:bg-neutral-900 border border-purple-400 hover:border-purple-600 text-purple-600 dark:text-purple-300 text-xs font-medium transition-all cursor-pointer flex items-center gap-1.5 shadow-xs"
                  >
                    🦚 मोर की फोटो बनाओ
                  </button>
                </>
              )}

              <button
                onClick={() => fileInputRef.current?.click()}
                className="px-3.5 py-1.5 rounded-full bg-white dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-800 hover:border-cyan-500 text-cyan-600 dark:text-cyan-300 text-xs font-medium transition-all cursor-pointer flex items-center gap-1.5 shadow-xs"
              >
                <ImageIcon className="w-3.5 h-3.5" /> Photo attach karo
              </button>
              <button
                onClick={() => {
                  const city = weatherData ? weatherData.city : 'Current Location';
                  setInput(`ANAYA, ${city} ke live weather sensor ka data dekh kar pura mausam report batao.`);
                }}
                className="px-3.5 py-1.5 rounded-full bg-white dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-800 hover:border-cyan-500 text-emerald-600 dark:text-emerald-300 text-xs font-medium transition-all cursor-pointer flex items-center gap-1.5 shadow-xs"
              >
                🌤️ Live Weather Report
              </button>
              <button
                onClick={() => {
                  setInput('ANAYA, aaj ki taaza breaking news aur desh-duniya ke pramukh samachar batao.');
                }}
                className="px-3.5 py-1.5 rounded-full bg-white dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-800 hover:border-cyan-500 text-sky-600 dark:text-sky-300 text-xs font-medium transition-all cursor-pointer flex items-center gap-1.5 shadow-xs"
              >
                <Newspaper className="w-3.5 h-3.5" /> 📰 Aaj Ki Taaza Khabrein
              </button>
            </div>
          </div>
        ) : (
          messages.map((msg) => {
            const isUser = msg.role === 'user';
            return (
              <div
                key={msg.id}
                className={`flex gap-3 ${isUser ? 'ml-auto flex-row-reverse max-w-2xl' : 'max-w-2xl'}`}
              >
                {/* Avatar */}
                {isUser ? (
                  <div className="w-8 h-8 rounded-full shrink-0 flex items-center justify-center text-xs font-bold bg-neutral-200 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300 border border-neutral-300 dark:border-neutral-700">
                    U
                  </div>
                ) : (
                  <img
                    src={anayaAvatar}
                    alt="ANAYA"
                    className="w-8 h-8 rounded-full shrink-0 object-cover ring-1 ring-cyan-500/60 shadow-[0_0_12px_rgba(6,182,212,0.35)]"
                  />
                )}

                {/* Bubble */}
                <div className={`flex flex-col gap-1.5 ${isUser ? 'items-end' : 'items-start'}`}>
                  {/* Photo Thumbnail if user attached a photo */}
                  {msg.image && (
                    <div className="relative group mb-1">
                      <img
                        src={msg.image.dataUrl}
                        alt="Attached photo"
                        className="max-w-xs max-h-64 object-cover rounded-xl border border-neutral-300 dark:border-neutral-700 shadow-md"
                      />
                    </div>
                  )}

                  {/* AI Generated Photo Display with Fullscreen Preview & Download */}
                  {msg.generatedImage && (
                    <div className="mb-2 rounded-2xl overflow-hidden border border-purple-500/30 bg-neutral-900/60 p-2 max-w-sm sm:max-w-md shadow-xl backdrop-blur-md">
                      <div className="relative group rounded-xl overflow-hidden bg-black/40">
                        <img
                          src={msg.generatedImage.dataUrl}
                          alt={msg.generatedImage.prompt}
                          className="w-full max-h-80 object-cover rounded-xl transition-transform duration-300 group-hover:scale-[1.02] cursor-pointer"
                          onClick={() => setPreviewImageModal(msg.generatedImage!.dataUrl)}
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end justify-between p-3">
                          <span className="text-xs text-white line-clamp-1 font-medium drop-shadow-md">
                            {msg.generatedImage.prompt}
                          </span>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              onClick={() => setPreviewImageModal(msg.generatedImage!.dataUrl)}
                              className="p-1.5 bg-white/20 hover:bg-white/40 text-white rounded-lg backdrop-blur-md transition-colors cursor-pointer"
                              title="Full screen view"
                            >
                              <Maximize2 className="w-3.5 h-3.5" />
                            </button>
                            <a
                              href={msg.generatedImage.dataUrl}
                              download={`anaya-ai-photo-${Date.now()}.jpg`}
                              className="p-1.5 bg-white/20 hover:bg-white/40 text-white rounded-lg backdrop-blur-md transition-colors cursor-pointer"
                              title="Download Photo"
                            >
                              <Download className="w-3.5 h-3.5" />
                            </a>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center justify-between mt-2 px-1">
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-purple-500/20 text-purple-600 dark:text-purple-300 border border-purple-500/30 font-semibold flex items-center gap-1">
                          <Sparkles className="w-2.5 h-2.5 text-purple-400" /> AI Photo Generated
                        </span>
                        <a
                          href={msg.generatedImage.dataUrl}
                          download={`anaya-ai-photo-${Date.now()}.jpg`}
                          className="text-xs text-purple-600 dark:text-purple-300 hover:text-purple-700 dark:hover:text-purple-200 hover:underline flex items-center gap-1 font-medium"
                        >
                          <Download className="w-3 h-3" /> डाउनलोड करें
                        </a>
                      </div>
                    </div>
                  )}

                  <div
                    className={`p-3.5 rounded-2xl text-sm leading-relaxed whitespace-pre-wrap shadow-xs ${
                      isUser
                        ? 'bg-cyan-600 text-white rounded-tr-xs'
                        : 'bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 text-neutral-800 dark:text-neutral-200 rounded-tl-xs'
                    }`}
                  >
                    {msg.content}
                  </div>

                  {/* Actions for Assistant Bubble */}
                  {!isUser && (
                    <div className="flex items-center gap-3 text-xs text-neutral-500 ml-1">
                      {msg.isError ? (
                        <button
                          onClick={() => handleSend(msg.id)}
                          className="flex items-center gap-1.5 px-3 py-1 bg-cyan-500/20 text-cyan-600 dark:text-cyan-300 hover:bg-cyan-500/30 border border-cyan-500/40 rounded-lg font-medium transition-colors cursor-pointer"
                        >
                          <RefreshCw className="w-3.5 h-3.5" />
                          <span>Retry / Dobara Bhejein</span>
                        </button>
                      ) : (
                        <>
                          <button
                            onClick={() => speakText(msg.content)}
                            className="flex items-center gap-1 hover:text-cyan-600 dark:hover:text-cyan-400 transition-colors cursor-pointer"
                            title="Play Voice"
                          >
                            <Volume2 className="w-3.5 h-3.5" />
                            <span>Speak</span>
                          </button>

                          <button
                            onClick={() => copyText(msg.content, msg.id)}
                            className="flex items-center gap-1 hover:text-cyan-600 dark:hover:text-cyan-400 transition-colors cursor-pointer"
                            title="Copy to clipboard"
                          >
                            {copiedId === msg.id ? (
                              <>
                                <Check className="w-3.5 h-3.5 text-emerald-500" />
                                <span className="text-emerald-500">Copied</span>
                              </>
                            ) : (
                              <>
                                <Copy className="w-3.5 h-3.5" />
                                <span>Copy</span>
                              </>
                            )}
                          </button>
                        </>
                      )}
                    </div>
                  )}
                </div>
              </div>
            );
          })
        )}

        {/* Loading Indicator */}
        {isLoading && (
          <div className="flex gap-3 max-w-2xl">
            <img
              src={anayaAvatar}
              alt="ANAYA"
              className="w-8 h-8 rounded-full shrink-0 object-cover ring-1 ring-cyan-500/60 shadow-[0_0_12px_rgba(6,182,212,0.35)] animate-pulse"
            />
            <div className="p-3.5 rounded-2xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 text-neutral-700 dark:text-neutral-300 text-sm flex items-center gap-2 shadow-xs">
              <Sparkles className="w-4 h-4 text-cyan-500 dark:text-cyan-400 animate-spin" />
              <span>ANAYA is thinking...</span>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Floating Speaking Visualizer Bar */}
      {isPlayingVoice && (
        <div className="flex justify-center -mb-2 z-20">
          <div className="flex items-center gap-3 px-4 py-1.5 bg-neutral-900 border border-cyan-500/50 rounded-full shadow-[0_0_20px_rgba(6,182,212,0.3)] backdrop-blur-md">
            <div className="flex items-center gap-2">
              <Volume2 className="w-4 h-4 text-cyan-400 animate-pulse" />
              <span className="text-xs font-semibold text-cyan-300">ANAYA Speaking...</span>
            </div>
            <div className="flex items-center gap-1 h-4">
              {[0, 1, 2, 3, 4].map((i) => (
                <div
                  key={i}
                  className="w-1 bg-cyan-400 rounded-full animate-pulse"
                  style={{
                    height: `${6 + (i % 3) * 6}px`,
                    animationDuration: `${0.6 + i * 0.15}s`,
                  }}
                />
              ))}
            </div>
            <button
              onClick={stopVoice}
              className="flex items-center gap-1 px-2 py-0.5 text-xs text-rose-300 hover:text-rose-100 bg-rose-950/60 rounded-full border border-rose-500/40 cursor-pointer"
            >
              <Square className="w-2.5 h-2.5 fill-current" />
              <span>Stop</span>
            </button>
          </div>
        </div>
      )}

      {/* Bottom Input Deck (Chat, Voice, Microphone, Photo Attach) */}
      <footer className="p-4 bg-white/95 dark:bg-neutral-950 border-t border-neutral-200 dark:border-neutral-800/80 shrink-0 transition-colors">
        <div className="max-w-4xl mx-auto flex flex-col gap-2">
          {/* Microphone Permission Notice */}
          {micNotice && (
            <div className="flex items-center justify-between p-2.5 px-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-700 dark:text-amber-300 text-xs shadow-xs animate-fade-in">
              <div className="flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 text-amber-500" />
                <span>{micNotice}</span>
              </div>
              <button
                onClick={() => setMicNotice(null)}
                className="p-1 hover:text-amber-900 dark:hover:text-amber-100"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* Active Real-Time Microphone Sensor HUD */}
          {isRecording && (
            <div className="flex items-center justify-between p-2.5 px-3.5 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-600 dark:text-rose-300 text-xs shadow-md animate-fade-in">
              <div className="flex items-center gap-2.5">
                <span className="relative flex h-2.5 w-2.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75" />
                  <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-rose-500" />
                </span>
                <span className="font-semibold">Microphone Sensor Active:</span>
                <span className="text-neutral-700 dark:text-neutral-300">Sun rahi hoon... bolte rahiye</span>
              </div>

              {/* Live Audio Visualizer Wave Bars (Dancing with audioLevel) */}
              <div className="flex items-center gap-1 h-5">
                {[0, 1, 2, 3, 4, 5, 6].map((i) => {
                  const barHeight = Math.max(4, Math.round((audioLevel / 100) * 18 * (i % 2 === 0 ? 1 : 0.7)));
                  return (
                    <div
                      key={i}
                      className="w-1 bg-rose-500 dark:bg-rose-400 rounded-full transition-all duration-75"
                      style={{ height: `${barHeight}px` }}
                    />
                  );
                })}
              </div>

              <button
                onClick={toggleMicrophone}
                className="px-2.5 py-1 text-[11px] font-semibold bg-rose-600 hover:bg-rose-500 text-white rounded-lg cursor-pointer transition-colors shadow-xs"
              >
                Done (Bas)
              </button>
            </div>
          )}

          {/* Transcribing Indicator */}
          {isTranscribing && (
            <div className="flex items-center gap-2 p-2 px-3 rounded-xl bg-cyan-500/10 border border-cyan-500/30 text-cyan-700 dark:text-cyan-300 text-xs animate-pulse">
              <Sparkles className="w-4 h-4 animate-spin text-cyan-500" />
              <span>Awaz transcribe ho rahi hai (Converting speech to text via Gemini)...</span>
            </div>
          )}

          {/* Photo Preview Thumbnail when attached */}
          {attachedImage && (
            <div className="flex items-center gap-3 p-2 bg-neutral-100 dark:bg-neutral-900 border border-cyan-500/40 rounded-xl w-fit shadow-xs">
              <img
                src={attachedImage.dataUrl}
                alt="Selected photo"
                className="w-12 h-12 object-cover rounded-lg"
              />
              <div className="text-xs text-neutral-700 dark:text-neutral-300">
                <div className="font-semibold text-cyan-600 dark:text-cyan-300">Photo Attached</div>
                <div className="text-[10px] text-neutral-500 dark:text-neutral-400">Ready for Vision analysis</div>
              </div>
              <button
                onClick={() => setAttachedImage(null)}
                className="p-1 text-neutral-400 hover:text-rose-500 rounded-full"
                title="Remove photo"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Input Controls Row */}
          <div className="flex items-center gap-2 bg-neutral-100 dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-800 focus-within:border-cyan-500/60 rounded-2xl p-2 shadow-lg transition-all">
            {/* Hidden File Input for Photo Attachment */}
            <input
              type="file"
              ref={fileInputRef}
              onChange={handlePhotoSelect}
              accept="image/*"
              className="hidden"
            />

            {/* Photo Attach Button */}
            <button
              onClick={() => fileInputRef.current?.click()}
              className="p-2.5 text-neutral-500 dark:text-neutral-400 hover:text-cyan-600 dark:hover:text-cyan-400 hover:bg-neutral-200 dark:hover:bg-neutral-800/70 rounded-xl transition-colors cursor-pointer"
              title="Attach Photo / Image"
            >
              <ImageIcon className="w-5 h-5" />
            </button>

            {/* AI Text to Photo Generator Studio Button */}
            <button
              onClick={() => {
                if (!imagePromptInput.trim() && input.trim()) {
                  setImagePromptInput(input.trim());
                }
                setIsImageModalOpen(true);
              }}
              className="p-2.5 text-purple-600 dark:text-purple-400 hover:text-purple-700 dark:hover:text-purple-300 hover:bg-purple-500/10 rounded-xl transition-colors cursor-pointer"
              title="Text se Photo Banayein (AI Image Studio)"
            >
              <Wand2 className="w-5 h-5" />
            </button>

            {/* Microphone Sensor Button */}
            <button
              onClick={toggleMicrophone}
              className={`p-2.5 rounded-xl transition-all cursor-pointer relative ${
                isRecording
                  ? 'bg-rose-500 text-white animate-pulse shadow-[0_0_16px_rgba(244,63,94,0.6)]'
                  : 'text-neutral-500 dark:text-neutral-400 hover:text-cyan-600 dark:hover:text-cyan-400 hover:bg-neutral-200 dark:hover:bg-neutral-800/70'
              }`}
              title={isRecording ? 'Listening... click to stop' : 'Microphone (Boliye ANAYA se)'}
            >
              {isRecording ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
            </button>

            {/* Chat Text Input */}
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSend()}
              placeholder={
                isRecording
                  ? '🎤 Listening... bolte rahiye, text yahan aayega...'
                  : isTranscribing
                  ? 'Transcribing audio...'
                  : selectedLanguage === 'rajasthani'
                  ? 'हुकम, म्हारै सूं बात करो... या "फोटो बणाओ" कहो'
                  : selectedLanguage === 'punjabi'
                  ? 'ਜੀ, ਸੁਨੇਹਾ ਭੇਜੋ ਜਾਂ "ਫੋਟੋ ਬਣਾਓ" ਆਖੋ...'
                  : selectedLanguage === 'haryanvi'
                  ? 'राम राम भाई, कुछ भी बोल या "फोटो बणा दे" कह...'
                  : 'Message ANAYA... boliye (mic) ya "photo banao" likhein'
              }
              className="flex-1 bg-transparent text-neutral-900 dark:text-neutral-100 text-sm outline-none placeholder-neutral-400 dark:placeholder-neutral-500 px-2 py-1.5"
            />

            {/* Send Button */}
            <button
              onClick={() => handleSend()}
              disabled={isLoading || (!input.trim() && !attachedImage)}
              className="w-10 h-10 rounded-xl bg-gradient-to-tr from-cyan-500 to-indigo-600 text-white flex items-center justify-center disabled:opacity-30 disabled:cursor-not-allowed hover:opacity-90 transition-all cursor-pointer shrink-0 shadow-md shadow-cyan-500/20"
              title="Send Message"
            >
              <Send className="w-4 h-4" />
            </button>
          </div>
        </div>
      </footer>

      {/* AI Text-to-Photo Generator Studio Modal */}
      {isImageModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 overflow-y-auto animate-fade-in">
          <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-3xl max-w-xl w-full p-5 sm:p-6 shadow-2xl relative max-h-[92vh] flex flex-col my-auto">
            {/* Header */}
            <div className="flex items-center justify-between pb-4 border-b border-neutral-200 dark:border-neutral-800 shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-purple-500 to-pink-500 flex items-center justify-center text-white shadow-md shadow-purple-500/30">
                  <Wand2 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-neutral-900 dark:text-neutral-100 flex items-center gap-2">
                    AI Photo Studio
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-purple-500/20 text-purple-600 dark:text-purple-300 font-semibold border border-purple-500/30">
                      Text to Photo
                    </span>
                  </h3>
                  <p className="text-xs text-neutral-500 dark:text-neutral-400">
                    Aap jo likhenge, ANAYA AI uski shandaar photo bana degi
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsImageModalOpen(false)}
                className="p-1.5 text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-200 rounded-full hover:bg-neutral-100 dark:hover:bg-neutral-800 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="overflow-y-auto py-4 space-y-4 flex-1">
              {/* Generated Image Result Card (if ready) */}
              {generatedResult ? (
                <div className="space-y-4 animate-fade-in">
                  <div className="relative rounded-2xl overflow-hidden border border-purple-500/40 bg-neutral-950 shadow-xl group">
                    <img
                      src={generatedResult.dataUrl}
                      alt={generatedResult.prompt}
                      className="w-full max-h-80 object-contain rounded-2xl mx-auto"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end justify-between p-4">
                      <span className="text-xs text-white line-clamp-2">{generatedResult.prompt}</span>
                      <button
                        onClick={() => setPreviewImageModal(generatedResult.dataUrl)}
                        className="p-2 bg-white/20 hover:bg-white/40 text-white rounded-lg backdrop-blur-md cursor-pointer"
                        title="Full Screen"
                      >
                        <Maximize2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <button
                      onClick={() => setGeneratedResult(null)}
                      className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-neutral-100 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-200 dark:hover:bg-neutral-700 transition-colors cursor-pointer"
                    >
                      🔄 Nayi Photo Banayein
                    </button>
                    <div className="flex items-center gap-2">
                      <a
                        href={generatedResult.dataUrl}
                        download={`anaya-${Date.now()}.jpg`}
                        className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-neutral-100 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-200 dark:hover:bg-neutral-700 transition-colors flex items-center gap-1.5 cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Download</span>
                      </a>
                      <button
                        onClick={() => insertGeneratedImageIntoChat(generatedResult)}
                        className="px-4 py-2 rounded-xl text-xs font-bold bg-gradient-to-r from-purple-600 to-pink-600 text-white hover:opacity-90 transition-opacity flex items-center gap-1.5 shadow-md shadow-purple-500/20 cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>Chat me Bhejein</span>
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <>
                  {/* Prompt Textarea */}
                  <div>
                    <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1.5">
                      Photo ka Description (Prompt):
                    </label>
                    <div className="relative">
                      <textarea
                        value={imagePromptInput}
                        onChange={(e) => setImagePromptInput(e.target.value)}
                        rows={3}
                        placeholder={
                          selectedLanguage === 'rajasthani'
                            ? 'उदा: एक सुंदर राजस्थानी महल में नाचता हुआ रंग-बिरंगा मोर...'
                            : selectedLanguage === 'punjabi'
                            ? 'ਉਦਾ: ਪੰਜਾਬ ਦੇ ਸੋਹਣੇ ਸਰ੍ਹੋਂ ਦੇ ਖੇਤਾਂ ਵਿੱਚ ਖੜ੍ਹਾ ਰੰਗਲਾ ਟਰੈਕਟਰ...'
                            : selectedLanguage === 'haryanvi'
                            ? 'उदा: एक देसी हरियाणवी गांव, नीम का पेड़ अर चौपाल पर ताऊ का हुक्का...'
                            : 'उदा: Ek sundar royal Rajasthani mahal aur bagiche me mor...'
                        }
                        className="w-full p-3 rounded-2xl bg-neutral-100 dark:bg-neutral-800 border border-neutral-300 dark:border-neutral-700 text-neutral-900 dark:text-neutral-100 text-xs sm:text-sm outline-none focus:border-purple-500 resize-none transition-colors"
                      />
                      {imagePromptInput && (
                        <button
                          onClick={() => setImagePromptInput('')}
                          className="absolute top-2.5 right-2.5 p-1 text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-200 rounded-full"
                          title="Clear"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Inspiration Quick Chips */}
                  <div>
                    <span className="text-[11px] font-semibold text-neutral-500 dark:text-neutral-400 block mb-1.5">
                      💡 Click karke prompt chunein (Inspiration):
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {(selectedLanguage === 'rajasthani'
                        ? [
                            'एक सुंदर राजस्थानी शाही महल और नाचता मोर',
                            'जोधपुर का मेहरानगढ़ किला और थार रेगिस्तान',
                            'शाही पारंपरिक पोशाक में राजस्थानी राजकुमारी',
                            'ऊंटों का काफिला और जैसलमेर के सुनहरे धोरे',
                          ]
                        : selectedLanguage === 'punjabi'
                        ? [
                            'ਪੰਜਾਬ ਦੇ ਸੁਨਹਿਰੀ ਸਰ੍ਹੋਂ ਦੇ ਖੇਤ ਅਤੇ ਰੰਗਲਾ ਟਰੈਕਟਰ',
                            'ਢੋਲ ਦੀ ਥਾਪ ਤੇ ਭੰਗੜਾ ਪਾਉਂਦੇ ਪੰਜਾਬੀ ਗੱਭਰੂ',
                            'ਪਿੰਡ ਦੀ ਹਰੀ-ਭਰੀ ਸਵੇਰ ਅਤੇ ਕਿਸਾਨੀ ਵਿਰਸਾ',
                            'ਸੁੰਦਰ ਪੰਜਾਬੀ ਮੁਟਿਆਰ ਫੁਲਕਾਰੀ ਦੁਪੱਟੇ ਵਿੱਚ',
                          ]
                        : selectedLanguage === 'haryanvi'
                        ? [
                            'हरियाणवी देसी गांव, नीम का पेड़ अर चौपाल',
                            'अखाड़े में मिट्टी से लथपथ हरियाणवी पहलवान',
                            'हरियाणा के हरे-भरे खेत और ताऊ का हुक्का',
                            'देसी हरियाणवी बैलगाड़ी और सरसों के खेत',
                          ]
                        : [
                            'शाही महल के बागीचे में पंख फैलाए सुंदर मोर',
                            'A golden palace in royal desert oasis at sunset',
                            'Himalayan snow peaks reflecting in crystal lake',
                            'Futuristic Cyberpunk city with neon lights and flying cars',
                          ]
                      ).map((chip, idx) => (
                        <button
                          key={idx}
                          onClick={() => setImagePromptInput(chip)}
                          className="px-2.5 py-1 rounded-lg bg-neutral-100 dark:bg-neutral-800 hover:bg-purple-500/10 hover:text-purple-600 dark:hover:text-purple-300 border border-neutral-300 dark:border-neutral-700 text-[11px] text-neutral-700 dark:text-neutral-300 transition-colors cursor-pointer text-left line-clamp-1"
                        >
                          {chip}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Style Presets */}
                  <div>
                    <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1.5">
                      Art Style (कला शैली):
                    </label>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                      {[
                        { id: 'photorealistic', label: '📸 Photorealistic 8K' },
                        { id: 'rajasthani_royal', label: '🏜️ Rajasthani Royal' },
                        { id: 'punjabi_culture', label: '🌾 Punjabi Cultural' },
                        { id: 'haryanvi_desi', label: '🚜 Haryanvi Desi' },
                        { id: 'cinematic', label: '🎬 Cinematic' },
                        { id: 'painting', label: '🎨 Masterpiece Art' },
                        { id: '3d_render', label: '🔮 3D Render' },
                        { id: 'anime', label: '🌸 Anime Studio' },
                      ].map((st) => (
                        <button
                          key={st.id}
                          onClick={() => setImageStyle(st.id)}
                          className={`p-2 rounded-xl text-xs font-medium text-left transition-all border cursor-pointer ${
                            imageStyle === st.id
                              ? 'bg-purple-500/15 border-purple-500 text-purple-700 dark:text-purple-300 font-bold shadow-xs'
                              : 'bg-neutral-100 dark:bg-neutral-800 border-neutral-300 dark:border-neutral-700 text-neutral-700 dark:text-neutral-300 hover:border-neutral-400'
                          }`}
                        >
                          {st.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Aspect Ratio Selector */}
                  <div>
                    <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1.5">
                      Aspect Ratio (साइज):
                    </label>
                    <div className="flex gap-2">
                      {[
                        { id: '1:1', label: '1:1 Square (चौकोर)' },
                        { id: '16:9', label: '16:9 Landscape (वाइड)' },
                        { id: '9:16', label: '9:16 Portrait (रील/मोबाइल)' },
                      ].map((ar) => (
                        <button
                          key={ar.id}
                          onClick={() => setImageAspectRatio(ar.id)}
                          className={`flex-1 py-1.5 px-2 rounded-xl text-xs font-medium transition-all border cursor-pointer text-center ${
                            imageAspectRatio === ar.id
                              ? 'bg-purple-500/15 border-purple-500 text-purple-700 dark:text-purple-300 font-bold'
                              : 'bg-neutral-100 dark:bg-neutral-800 border-neutral-300 dark:border-neutral-700 text-neutral-700 dark:text-neutral-300 hover:border-neutral-400'
                          }`}
                        >
                          {ar.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </>
              )}
            </div>

            {/* Modal Footer */}
            {!generatedResult && (
              <div className="pt-3 border-t border-neutral-200 dark:border-neutral-800 flex justify-end gap-2 shrink-0">
                <button
                  onClick={() => setIsImageModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  onClick={() => handleGenerateImage()}
                  disabled={isGeneratingImage || !imagePromptInput.trim()}
                  className="px-5 py-2.5 rounded-xl text-xs font-bold bg-gradient-to-r from-purple-600 via-pink-600 to-amber-500 text-white disabled:opacity-40 disabled:cursor-not-allowed hover:opacity-95 transition-all flex items-center gap-2 shadow-lg shadow-purple-500/25 cursor-pointer"
                >
                  {isGeneratingImage ? (
                    <>
                      <Sparkles className="w-4 h-4 animate-spin text-white" />
                      <span>Photo ban rahi hai...</span>
                    </>
                  ) : (
                    <>
                      <Wand2 className="w-4 h-4 text-white" />
                      <span>✨ फोटो बनाएं (Generate Photo)</span>
                    </>
                  )}
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Fullscreen Lightbox Preview Modal */}
      {previewImageModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 backdrop-blur-md p-4 animate-fade-in"
          onClick={() => setPreviewImageModal(null)}
        >
          <div className="relative max-w-4xl w-full max-h-[92vh] flex flex-col items-center justify-center" onClick={(e) => e.stopPropagation()}>
            <img
              src={previewImageModal}
              alt="Enlarged view"
              className="max-w-full max-h-[82vh] object-contain rounded-2xl shadow-2xl border border-white/10"
            />
            <div className="flex items-center gap-3 mt-4">
              <a
                href={previewImageModal}
                download={`anaya-photo-${Date.now()}.jpg`}
                className="px-4 py-2 rounded-xl bg-white/20 hover:bg-white/30 text-white text-xs font-semibold backdrop-blur-md flex items-center gap-2 transition-colors"
              >
                <Download className="w-4 h-4" />
                <span>Save to Device</span>
              </a>
              <button
                onClick={() => setPreviewImageModal(null)}
                className="px-4 py-2 rounded-xl bg-white/20 hover:bg-white/30 text-white text-xs font-semibold backdrop-blur-md transition-colors cursor-pointer"
              >
                Close
              </button>
            </div>
            <button
              onClick={() => setPreviewImageModal(null)}
              className="absolute top-2 right-2 p-2 text-white/70 hover:text-white rounded-full bg-black/40 hover:bg-black/60 backdrop-blur-md cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>
      )}

      {/* Offline Status Indicator */}
      <OfflineIndicator />
    </div>
  );
}
