import React from 'react';
import { Volume2, Square } from 'lucide-react';

interface VoiceVisualizerProps {
  isPlaying: boolean;
  voiceName: string;
  onStop: () => void;
}

export const VoiceVisualizer: React.FC<VoiceVisualizerProps> = ({
  isPlaying,
  voiceName,
  onStop,
}) => {
  if (!isPlaying) return null;

  return (
    <div className="flex items-center gap-3 px-4 py-2 bg-neutral-900/90 border border-cyan-500/40 rounded-full shadow-[0_0_20px_rgba(6,182,212,0.25)] backdrop-blur-md transition-all">
      <div className="flex items-center gap-2">
        <Volume2 className="w-4 h-4 text-cyan-400 animate-pulse" />
        <span className="text-xs font-semibold text-cyan-300">
          ANAYA Speaking ({voiceName})
        </span>
      </div>

      <div className="flex items-center gap-1 h-5 px-1">
        {[0, 1, 2, 3, 4, 5, 6].map((i) => (
          <div
            key={i}
            className="w-1 bg-cyan-400 rounded-full animate-pulse"
            style={{
              height: `${8 + (i % 3) * 6}px`,
              animationDuration: `${0.6 + (i % 4) * 0.2}s`,
              animationDelay: `${i * 0.1}s`,
            }}
          />
        ))}
      </div>

      <button
        onClick={onStop}
        className="flex items-center gap-1 px-2 py-0.5 text-xs text-rose-300 hover:text-rose-100 bg-rose-950/60 hover:bg-rose-900/80 border border-rose-500/40 rounded-full transition-colors cursor-pointer"
        title="Stop Voice Playback"
      >
        <Square className="w-2.5 h-2.5 fill-current" />
        <span>Stop</span>
      </button>
    </div>
  );
};
