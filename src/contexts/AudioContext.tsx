import { createContext, useContext, useCallback, useRef, useEffect, useState, type ReactNode } from 'react';

const AMBIENT_FREQUENCIES: Record<string, number[]> = {
  rain: [200, 300, 400],
  forest: [150, 250, 350],
  ocean: [100, 200, 280],
  cafe: [180, 320, 420],
  whitenoise: [500, 1000, 2000],
};

export interface AudioState {
  activeSound: string;
  volume: number;
  muted: boolean;
  ytEmbedUrl: string | null;
  ytPlaying: boolean;
  ytReady: boolean;
}

interface AudioContextValue {
  audio: AudioState;
  playAmbient: (id: string) => void;
  stopAmbient: () => void;
  setVolume: (v: number) => void;
  toggleMute: () => void;
  setYtEmbed: (url: string | null) => void;
  ytPlay: () => void;
  ytPause: () => void;
  ytToggle: () => void;
  registerYtPlayer: (player: YT.Player) => void;
  markYtReady: () => void;
  syncYtPlaying: (playing: boolean) => void;
}

// Extend window for YT API
declare global {
  interface Window {
    YT: typeof YT;
    onYouTubeIframeAPIReady: (() => void) | undefined;
  }
}

const AudioCtx = createContext<AudioContextValue | null>(null);

export function AudioProvider({ children, initialVolume }: {
  children: ReactNode;
  initialVolume: number;
}) {
  const [audio, setAudio] = useState<AudioState>({
    activeSound: 'none',
    volume: initialVolume,
    muted: false,
    ytEmbedUrl: null,
    ytPlaying: false,
    ytReady: false,
  });

  // Web Audio refs
  const ctxRef = useRef<AudioContext | null>(null);
  const gainRef = useRef<GainNode | null>(null);
  const oscsRef = useRef<OscillatorNode[]>([]);
  const lfosRef = useRef<OscillatorNode[]>([]);

  // YouTube player ref
  const ytPlayerRef = useRef<YT.Player | null>(null);

  // ──── Web Audio (ambient sounds) ────

  const destroyNodes = useCallback(() => {
    oscsRef.current.forEach(o => { try { o.stop(); } catch {} });
    lfosRef.current.forEach(o => { try { o.stop(); } catch {} });
    oscsRef.current = [];
    lfosRef.current = [];
    gainRef.current = null;
    if (ctxRef.current) {
      ctxRef.current.close().catch(() => {});
      ctxRef.current = null;
    }
  }, []);

  const startOscillators = useCallback((frequencies: number[], vol: number) => {
    destroyNodes();
    try {
      const ctx = new AudioContext();
      ctxRef.current = ctx;
      const gain = ctx.createGain();
      gain.gain.value = vol * 0.15;
      gain.connect(ctx.destination);
      gainRef.current = gain;

      const oscs: OscillatorNode[] = [];
      const lfos: OscillatorNode[] = [];

      frequencies.forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const oscGain = ctx.createGain();
        oscGain.gain.value = 0.3 / (i + 1);
        osc.type = i === 0 ? 'sine' : 'triangle';
        osc.frequency.value = freq;
        osc.detune.value = Math.random() * 20 - 10;
        const lfo = ctx.createOscillator();
        const lfoGain = ctx.createGain();
        lfo.frequency.value = 0.1 + Math.random() * 0.3;
        lfoGain.gain.value = freq * 0.05;
        lfo.connect(lfoGain);
        lfoGain.connect(osc.frequency);
        lfo.start();
        osc.connect(oscGain);
        oscGain.connect(gain);
        osc.start();
        oscs.push(osc);
        lfos.push(lfo);
      });

      oscsRef.current = oscs;
      lfosRef.current = lfos;
    } catch (e) {
      console.warn('Web Audio not supported:', e);
    }
  }, [destroyNodes]);

  const playAmbient = useCallback((id: string) => {
    const freqs = AMBIENT_FREQUENCIES[id];
    if (!freqs) return;
    // Stop YouTube when switching to ambient
    if (ytPlayerRef.current) {
      try { ytPlayerRef.current.stopVideo(); } catch {}
    }
    setAudio(prev => ({ ...prev, activeSound: id, ytEmbedUrl: null, ytPlaying: false, ytReady: false }));
    // Use latest audio state via functional ref
    setAudio(prev => {
      startOscillators(freqs, prev.muted ? 0 : prev.volume);
      return { ...prev, activeSound: id, ytEmbedUrl: null, ytPlaying: false, ytReady: false };
    });
  }, [startOscillators]);

  const stopAmbient = useCallback(() => {
    destroyNodes();
    setAudio(prev => ({ ...prev, activeSound: 'none' }));
  }, [destroyNodes]);

  // ──── YouTube controls ────

  const registerYtPlayer = useCallback((player: YT.Player) => {
    ytPlayerRef.current = player;
  }, []);

  const markYtReady = useCallback(() => {
    setAudio(prev => ({ ...prev, ytReady: true }));
  }, []);

  const ytPlay = useCallback(() => {
    if (ytPlayerRef.current) {
      try { ytPlayerRef.current.playVideo(); } catch {}
      setAudio(prev => ({ ...prev, ytPlaying: true }));
    }
  }, []);

  const ytPause = useCallback(() => {
    if (ytPlayerRef.current) {
      try { ytPlayerRef.current.pauseVideo(); } catch {}
      setAudio(prev => ({ ...prev, ytPlaying: false }));
    }
  }, []);

  const ytToggle = useCallback(() => {
    if (!ytPlayerRef.current) return;
    try {
      const state = ytPlayerRef.current.getPlayerState();
      if (state === 1) { // playing
        ytPlayerRef.current.pauseVideo();
        setAudio(prev => ({ ...prev, ytPlaying: false }));
      } else {
        ytPlayerRef.current.playVideo();
        setAudio(prev => ({ ...prev, ytPlaying: true }));
      }
    } catch {}
  }, []);

  // ──── Unified volume & mute ────

  const setVolume = useCallback((v: number) => {
    setAudio(prev => {
      // Ambient
      if (gainRef.current) {
        gainRef.current.gain.value = v * 0.15;
      }
      // YouTube (0-100 scale)
      if (ytPlayerRef.current) {
        try {
          ytPlayerRef.current.setVolume(v * 100);
          ytPlayerRef.current.unMute();
        } catch {}
      }
      return { ...prev, volume: v, muted: false };
    });
  }, []);

  const toggleMute = useCallback(() => {
    setAudio(prev => {
      const nowMuted = !prev.muted;
      // Ambient
      if (gainRef.current) {
        gainRef.current.gain.value = nowMuted ? 0 : prev.volume * 0.15;
      }
      // YouTube
      if (ytPlayerRef.current) {
        try {
          if (nowMuted) ytPlayerRef.current.mute();
          else ytPlayerRef.current.unMute();
        } catch {}
      }
      return { ...prev, muted: nowMuted };
    });
  }, []);

  const setYtEmbed = useCallback((url: string | null) => {
    if (url) {
      destroyNodes();
      ytPlayerRef.current = null;
      setAudio(prev => ({ ...prev, activeSound: 'none', ytEmbedUrl: url, ytPlaying: false, ytReady: false }));
    } else {
      if (ytPlayerRef.current) {
        try { ytPlayerRef.current.stopVideo(); } catch {}
      }
      ytPlayerRef.current = null;
      setAudio(prev => ({ ...prev, ytEmbedUrl: null, ytPlaying: false, ytReady: false }));
    }
  }, [destroyNodes]);

  const syncYtPlaying = useCallback((playing: boolean) => {
    setAudio(prev => (prev.ytPlaying !== playing ? { ...prev, ytPlaying: playing } : prev));
  }, []);

  // Cleanup
  useEffect(() => () => destroyNodes(), [destroyNodes]);

  return (
    <AudioCtx.Provider value={{
      audio, playAmbient, stopAmbient, setVolume, toggleMute,
      setYtEmbed, ytPlay, ytPause, ytToggle, registerYtPlayer, markYtReady, syncYtPlaying,
    }}>
      {children}
    </AudioCtx.Provider>
  );
}

export function useAudio() {
  const ctx = useContext(AudioCtx);
  if (!ctx) throw new Error('useAudio must be used within AudioProvider');
  return ctx;
}
