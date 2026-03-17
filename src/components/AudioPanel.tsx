import { useState } from 'react';
import { useApp } from '../contexts/AppContext';
import { useAudio } from '../contexts/AudioContext';
import { parseYouTubeUrl, getEmbedUrl } from '../utils/youtube';
import {
  X, Volume2, VolumeX, CloudRain, Trees, Waves, Coffee,
  Radio, Music, Link, Trash2, Play, Pause, ChevronDown, ChevronUp, Loader2
} from 'lucide-react';

const AMBIENT_SOUNDS = [
  { id: 'rain', label: 'Rainfall', icon: CloudRain },
  { id: 'forest', label: 'Forest', icon: Trees },
  { id: 'ocean', label: 'Ocean', icon: Waves },
  { id: 'cafe', label: 'Café', icon: Coffee },
  { id: 'whitenoise', label: 'White noise', icon: Radio },
];

const PLAYLISTS = [
  { id: 'lofi', label: 'Lofi', ytId: 'PLOzDu-MXXLliO9fBNZOQTBDddoA3FzZUo' },
  { id: 'classical', label: 'Classical', ytId: 'PLVXcIDmhGSsEoJINdqBTkBfhKm9MgUxo3' },
  { id: 'jazz', label: 'Jazz', ytId: 'PLLXkjXEzSGBp4A2p3OzT3QaHs8a1xYEXX' },
];

export default function AudioPanel() {
  const { state, dispatch } = useApp();
  const {
    audio, playAmbient, stopAmbient, setVolume, toggleMute,
    setYtEmbed, ytToggle,
  } = useAudio();

  const [ytUrl, setYtUrl] = useState(state.preferences.youtubeUrl || '');
  const [ytError, setYtError] = useState('');
  const [showYt, setShowYt] = useState(false);

  const handleSoundSelect = (id: string) => {
    if (audio.activeSound === id) {
      stopAmbient();
      dispatch({ type: 'SET_PREFS', prefs: { ambientSound: 'none' } });
    } else {
      playAmbient(id);
      dispatch({ type: 'SET_PREFS', prefs: { ambientSound: id } });
    }
  };

  const handlePlaylistSelect = (ytId: string) => {
    stopAmbient();
    dispatch({ type: 'SET_PREFS', prefs: { ambientSound: 'none' } });
    setYtEmbed(`https://www.youtube.com/embed/videoseries?list=${ytId}&autoplay=1&enablejsapi=1`);
  };

  const handleYtSubmit = () => {
    if (!ytUrl.trim()) return;
    const result = parseYouTubeUrl(ytUrl);
    if (result.type === 'invalid') { setYtError('Invalid YouTube URL'); return; }
    const embed = getEmbedUrl(result);
    if (embed) {
      stopAmbient();
      dispatch({ type: 'SET_PREFS', prefs: { ambientSound: 'none', youtubeUrl: ytUrl } });
      setYtEmbed(embed);
      setYtError('');
    }
  };

  const handleVolumeChange = (v: number) => {
    setVolume(v);
    dispatch({ type: 'SET_PREFS', prefs: { volume: v } });
  };

  const clearYt = () => {
    setYtEmbed(null);
    setYtUrl('');
    dispatch({ type: 'SET_PREFS', prefs: { youtubeUrl: undefined } });
  };

  if (!state.showAudioPanel) return null;

  const hasYt = !!audio.ytEmbedUrl;

  return (
    <div className="fixed inset-0 z-40 flex items-end sm:items-center justify-center p-4" style={{ background: 'rgba(6,10,18,0.7)', backdropFilter: 'blur(8px)' }}>
      <div className="glass-strong rounded-3xl max-w-md w-full max-h-[85vh] overflow-y-auto animate-scale-in">
        <div className="sticky top-0 z-10 flex items-center justify-between p-5 pb-3" style={{ background: 'rgba(13,16,32,0.85)', backdropFilter: 'blur(12px)', borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
          <div className="flex items-center gap-2">
            <Music size={16} className="text-violet-300" />
            <h2 className="text-base font-semibold">Audio</h2>
          </div>
          <button onClick={() => dispatch({ type: 'TOGGLE_AUDIO_PANEL' })} className="p-2 rounded-xl glass-button" aria-label="Close audio panel">
            <X size={14} className="opacity-60" />
          </button>
        </div>

        <div className="p-5 pt-4 space-y-5">
          {/* Volume control */}
          <div className="flex items-center gap-3">
            <button onClick={toggleMute} className="p-2 rounded-lg glass-button" aria-label={audio.muted ? 'Unmute' : 'Mute'}>
              {audio.muted ? <VolumeX size={15} className="opacity-60" /> : <Volume2 size={15} className="opacity-60" />}
            </button>
            <input
              type="range" min={0} max={1} step={0.05}
              value={audio.muted ? 0 : audio.volume}
              onChange={e => handleVolumeChange(Number(e.target.value))}
              className="flex-1 accent-violet-400 h-1"
              aria-label="Volume"
            />
            <span className="text-[10px] text-[var(--color-text-tertiary)] w-7 text-right" style={{ fontFamily: 'var(--font-mono)' }}>
              {Math.round((audio.muted ? 0 : audio.volume) * 100)}
            </span>
          </div>

          {/* Now playing indicator for ambient */}
          {audio.activeSound !== 'none' && (
            <div className="flex items-center gap-2 px-3 py-2 rounded-xl animate-fade-in" style={{ background: 'rgba(167,139,250,0.06)', border: '1px solid rgba(167,139,250,0.12)' }}>
              <div className="flex gap-0.5 items-end h-3">
                <div className="w-0.5 bg-violet-400 rounded-full" style={{ height: '40%', animation: 'pulse-soft 1s ease-in-out infinite' }} />
                <div className="w-0.5 bg-violet-400 rounded-full" style={{ height: '70%', animation: 'pulse-soft 1s ease-in-out infinite 0.15s' }} />
                <div className="w-0.5 bg-violet-400 rounded-full" style={{ height: '50%', animation: 'pulse-soft 1s ease-in-out infinite 0.3s' }} />
              </div>
              <span className="text-xs text-violet-300/80">
                Playing — {audio.activeSound.charAt(0).toUpperCase() + audio.activeSound.slice(1)}
              </span>
            </div>
          )}

          {/* YouTube now-playing with controls */}
          {hasYt && (
            <div className="rounded-xl animate-fade-in overflow-hidden" style={{ background: 'rgba(239,68,68,0.04)', border: '1px solid rgba(239,68,68,0.1)' }}>
              <div className="flex items-center gap-3 px-3 py-2.5">
                {/* Play/pause button */}
                <button
                  onClick={ytToggle}
                  className="w-8 h-8 rounded-lg flex items-center justify-center transition-all"
                  style={{
                    background: audio.ytPlaying ? 'rgba(239,68,68,0.12)' : 'rgba(255,255,255,0.06)',
                    border: '1px solid rgba(255,255,255,0.08)',
                  }}
                  aria-label={audio.ytPlaying ? 'Pause YouTube' : 'Play YouTube'}
                >
                  {!audio.ytReady ? (
                    <Loader2 size={14} className="text-white/40 animate-spin" />
                  ) : audio.ytPlaying ? (
                    <Pause size={13} className="text-red-300" fill="currentColor" />
                  ) : (
                    <Play size={13} className="text-white/70" fill="currentColor" />
                  )}
                </button>

                <div className="flex-1 min-w-0">
                  <p className="text-xs font-medium text-white/80 truncate">YouTube</p>
                  <p className="text-[10px] text-white/35">
                    {!audio.ytReady ? 'Loading...' : audio.ytPlaying ? 'Playing' : 'Paused'}
                  </p>
                </div>

                {/* Remove button */}
                <button
                  onClick={clearYt}
                  className="p-1.5 rounded-lg hover:bg-white/[0.06] transition-colors"
                  aria-label="Remove YouTube"
                >
                  <Trash2 size={12} className="text-white/30 hover:text-red-400" />
                </button>
              </div>
            </div>
          )}

          {/* Ambient sounds */}
          <div>
            <p className="text-xs text-[var(--color-text-tertiary)] uppercase tracking-wider mb-3">Ambient Sounds</p>
            <div className="grid grid-cols-3 gap-2">
              {AMBIENT_SOUNDS.map(s => {
                const Icon = s.icon;
                const isActive = audio.activeSound === s.id;
                return (
                  <button key={s.id} onClick={() => handleSoundSelect(s.id)}
                    className={`flex flex-col items-center gap-1.5 py-3 px-2 rounded-xl text-xs transition-all ${isActive ? 'bg-violet-500/15 border border-violet-400/30 text-violet-200' : 'bg-white/[0.02] border border-white/[0.05] text-[var(--color-text-secondary)] hover:bg-white/[0.04]'}`}>
                    <Icon size={16} />{s.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Music playlists */}
          <div>
            <p className="text-xs text-[var(--color-text-tertiary)] uppercase tracking-wider mb-3">Music Playlists</p>
            <div className="grid grid-cols-3 gap-2">
              {PLAYLISTS.map(p => (
                <button key={p.id} onClick={() => handlePlaylistSelect(p.ytId)}
                  className="flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl text-xs bg-white/[0.02] border border-white/[0.05] text-[var(--color-text-secondary)] hover:bg-white/[0.04] transition-all">
                  <Play size={12} /> {p.label}
                </button>
              ))}
            </div>
          </div>

          {/* YouTube custom URL input */}
          <div>
            <button onClick={() => setShowYt(!showYt)}
              className="flex items-center gap-2 text-xs text-[var(--color-text-tertiary)] uppercase tracking-wider mb-3 hover:text-[var(--color-text-secondary)] transition-colors">
              <Link size={12} /> Custom YouTube URL
              {showYt ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
            </button>
            {showYt && (
              <div className="space-y-2 animate-fade-in">
                <div className="flex gap-2">
                  <input type="url" placeholder="Paste YouTube URL..." value={ytUrl}
                    onChange={e => { setYtUrl(e.target.value); setYtError(''); }}
                    onKeyDown={e => e.key === 'Enter' && handleYtSubmit()}
                    className="flex-1 px-3 py-2 rounded-xl bg-white/[0.04] border border-white/[0.06] text-sm text-[var(--color-text-primary)] placeholder:text-white/15 focus:outline-none focus:border-violet-400/30 transition-colors" />
                  <button onClick={handleYtSubmit} className="accent-button rounded-xl px-3 py-2 text-xs font-medium">Load</button>
                </div>
                {ytError && <p className="text-xs text-red-400">{ytError}</p>}
                <p className="text-[10px] text-[var(--color-text-tertiary)]">
                  Supports individual videos and playlists
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
