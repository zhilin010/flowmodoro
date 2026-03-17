import { useApp } from '../contexts/AppContext';
import { useAudio } from '../contexts/AudioContext';
import { Music } from 'lucide-react';

export default function MiniPlayer() {
  const { state, dispatch } = useApp();
  const { audio } = useAudio();

  if (state.showAudioPanel) return null;

  const hasAmbient = audio.activeSound !== 'none';
  const hasYt = !!audio.ytEmbedUrl;

  if (!hasAmbient && !hasYt) return null;

  const label = hasAmbient
    ? audio.activeSound.charAt(0).toUpperCase() + audio.activeSound.slice(1)
    : 'YouTube';

  return (
    <button
      onClick={() => dispatch({ type: 'TOGGLE_AUDIO_PANEL' })}
      className="fixed bottom-24 right-4 sm:bottom-6 sm:right-6 z-20 glass-button rounded-2xl px-4 py-2.5 flex items-center gap-2.5 animate-scale-in"
      aria-label="Open audio panel"
    >
      <div className="w-6 h-6 rounded-lg flex items-center justify-center bg-violet-500/15">
        <Music size={12} className="text-violet-300" />
      </div>
      <span className="text-xs text-[var(--color-text-secondary)]">{label}</span>
      {/* Animated bars to show audio is playing */}
      <div className="flex gap-[2px] items-end h-3">
        <div className="w-[3px] bg-violet-400/60 rounded-full" style={{ height: '40%', animation: 'pulse-soft 1s ease-in-out infinite' }} />
        <div className="w-[3px] bg-violet-400/60 rounded-full" style={{ height: '70%', animation: 'pulse-soft 1s ease-in-out infinite 0.15s' }} />
        <div className="w-[3px] bg-violet-400/60 rounded-full" style={{ height: '50%', animation: 'pulse-soft 1s ease-in-out infinite 0.3s' }} />
      </div>
    </button>
  );
}
