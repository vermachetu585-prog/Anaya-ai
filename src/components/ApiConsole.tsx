import React, { useState } from 'react';
import { Play, Activity, Volume2, ShieldCheck, Cpu, Terminal, ArrowRight } from 'lucide-react';

export const ApiConsole: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'health' | 'chat' | 'tts'>('health');
  const [healthStatus, setHealthStatus] = useState<any>(null);
  const [chatPrompt, setChatPrompt] = useState('Explain how Gemini 3.8 Flash powers ANAYA AI multi-modal assistant.');
  const [chatResponse, setChatResponse] = useState<string>('');
  const [ttsInput, setTtsInput] = useState('Greetings! ANAYA neural audio synthesis online.');
  const [selectedVoice, setSelectedVoice] = useState('Kore');
  const [ttsAudioUrl, setTtsAudioUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [latency, setLatency] = useState<number | null>(null);

  const testHealth = async () => {
    setLoading(true);
    const start = performance.now();
    try {
      const res = await fetch('/api/health');
      const data = await res.json();
      setLatency(Math.round(performance.now() - start));
      setHealthStatus(data);
    } catch (e: any) {
      setHealthStatus({ error: e.message });
    } finally {
      setLoading(false);
    }
  };

  const testChat = async () => {
    setLoading(true);
    setChatResponse('');
    const start = performance.now();
    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: [{ role: 'user', content: chatPrompt }],
          persona: 'architect',
        }),
      });
      const data = await res.json();
      setLatency(Math.round(performance.now() - start));
      setChatResponse(data.content || JSON.stringify(data, null, 2));
    } catch (e: any) {
      setChatResponse(`Error: ${e.message}`);
    } finally {
      setLoading(false);
    }
  };

  const testTts = async () => {
    setLoading(true);
    const start = performance.now();
    try {
      const res = await fetch('/api/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: ttsInput,
          voice: selectedVoice,
        }),
      });
      const data = await res.json();
      setLatency(Math.round(performance.now() - start));
      if (data.audio) {
        const audioUri = `data:audio/wav;base64,${data.audio}`;
        setTtsAudioUrl(audioUri);
        new Audio(audioUri).play();
      }
    } catch (e: any) {
      alert(`TTS error: ${e.message}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-full w-full max-w-5xl mx-auto p-6 overflow-y-auto">
      <div className="flex items-center justify-between pb-6 border-b border-neutral-800">
        <div>
          <h2 className="text-xl font-bold text-neutral-100 flex items-center gap-2">
            <Terminal className="w-5 h-5 text-cyan-400" />
            Backend REST API Console
          </h2>
          <p className="text-xs text-neutral-400 mt-1">
            Test and inspect backend endpoints powering the Web and Android clients.
          </p>
        </div>

        {latency !== null && (
          <div className="flex items-center gap-2 px-3 py-1 bg-neutral-900 border border-neutral-800 rounded-lg text-xs font-mono text-cyan-400">
            <Cpu className="w-3.5 h-3.5" />
            <span>RTT: {latency}ms</span>
          </div>
        )}
      </div>

      {/* Tabs */}
      <div className="flex gap-2 my-5">
        {(
          [
            ['health', 'GET /api/health', Activity],
            ['chat', 'POST /api/chat', Terminal],
            ['tts', 'POST /api/tts', Volume2],
          ] as const
        ).map(([tabId, label, Icon]) => (
          <button
            key={tabId}
            onClick={() => setActiveTab(tabId)}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
              activeTab === tabId
                ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/50 shadow-[0_0_15px_rgba(6,182,212,0.15)]'
                : 'bg-neutral-900 text-neutral-400 hover:text-neutral-200 border border-neutral-800'
            }`}
          >
            <Icon className="w-4 h-4" />
            <span>{label}</span>
          </button>
        ))}
      </div>

      {/* Tab Panels */}
      <div className="flex-1 bg-neutral-900/60 border border-neutral-800 rounded-2xl p-6">
        {activeTab === 'health' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-neutral-200">System Diagnostics</h3>
                <p className="text-xs text-neutral-400">Check server status and Gemini SDK link.</p>
              </div>
              <button
                onClick={testHealth}
                disabled={loading}
                className="flex items-center gap-2 px-4 py-2 bg-cyan-600 hover:bg-cyan-500 text-white rounded-lg text-xs font-bold transition-all cursor-pointer disabled:opacity-50"
              >
                <Play className="w-3.5 h-3.5" />
                <span>{loading ? 'Pinging...' : 'Execute Request'}</span>
              </button>
            </div>

            <div className="mt-4 p-4 bg-neutral-950 border border-neutral-800 rounded-xl font-mono text-xs text-neutral-300">
              <pre>{healthStatus ? JSON.stringify(healthStatus, null, 2) : '// Click "Execute Request" to test endpoint'}</pre>
            </div>
          </div>
        )}

        {activeTab === 'chat' && (
          <div className="space-y-4">
            <div>
              <label className="text-xs font-semibold text-neutral-300 block mb-2">Prompt Payload:</label>
              <textarea
                value={chatPrompt}
                onChange={(e) => setChatPrompt(e.target.value)}
                rows={3}
                className="w-full bg-neutral-950 border border-neutral-800 rounded-xl p-3 text-xs text-neutral-200 font-mono outline-none focus:border-cyan-500/60 resize-none"
              />
            </div>

            <div className="flex justify-end">
              <button
                onClick={testChat}
                disabled={loading}
                className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-cyan-600 to-indigo-600 hover:from-cyan-500 hover:to-indigo-500 text-white rounded-lg text-xs font-bold transition-all cursor-pointer disabled:opacity-50"
              >
                <Play className="w-3.5 h-3.5" />
                <span>{loading ? 'Generating...' : 'Send to /api/chat'}</span>
              </button>
            </div>

            <div>
              <label className="text-xs font-semibold text-neutral-300 block mb-2">Response Output:</label>
              <div className="p-4 bg-neutral-950 border border-neutral-800 rounded-xl font-mono text-xs text-cyan-300 min-h-32 max-h-72 overflow-y-auto whitespace-pre-wrap">
                {chatResponse || '// Awaiting response...'}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'tts' && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="md:col-span-2">
                <label className="text-xs font-semibold text-neutral-300 block mb-2">Speech Text:</label>
                <input
                  type="text"
                  value={ttsInput}
                  onChange={(e) => setTtsInput(e.target.value)}
                  className="w-full bg-neutral-950 border border-neutral-800 rounded-xl p-3 text-xs text-neutral-200 font-mono outline-none focus:border-cyan-500/60"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-neutral-300 block mb-2">Select Voice Model:</label>
                <select
                  value={selectedVoice}
                  onChange={(e) => setSelectedVoice(e.target.value)}
                  className="w-full bg-neutral-950 border border-neutral-800 rounded-xl p-3 text-xs text-neutral-200 font-mono outline-none"
                >
                  <option value="Kore">Kore (Warm)</option>
                  <option value="Zephyr">Zephyr (Modern)</option>
                  <option value="Puck">Puck (Fast)</option>
                  <option value="Fenrir">Fenrir (Deep)</option>
                  <option value="Charon">Charon (Calm)</option>
                </select>
              </div>
            </div>

            <div className="flex justify-end gap-3">
              <button
                onClick={testTts}
                disabled={loading}
                className="flex items-center gap-2 px-4 py-2 bg-cyan-600 hover:bg-cyan-500 text-white rounded-lg text-xs font-bold transition-all cursor-pointer disabled:opacity-50"
              >
                <Volume2 className="w-3.5 h-3.5" />
                <span>{loading ? 'Synthesizing...' : 'Synthesize Audio'}</span>
              </button>
            </div>

            {ttsAudioUrl && (
              <div className="p-4 bg-neutral-950 border border-cyan-500/30 rounded-xl flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-cyan-500/20 text-cyan-400 flex items-center justify-center">
                    <Volume2 className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-xs font-semibold text-neutral-200">24kHz Audio WAV Ready</div>
                    <div className="text-[10px] text-neutral-400 font-mono">Format: audio/wav (gemini-3.8-flash-lite-tts)</div>
                  </div>
                </div>

                <audio controls src={ttsAudioUrl} className="h-8" />
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
