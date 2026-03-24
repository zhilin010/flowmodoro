import { useEffect, useRef, useCallback } from 'react';
import { useAudio } from '../contexts/AudioContext';

let apiLoaded = false;
let apiReady = false;
const apiReadyCallbacks: (() => void)[] = [];

function loadYTApi(): Promise<void> {
  return new Promise((resolve) => {
    if (apiReady) { resolve(); return; }
    apiReadyCallbacks.push(resolve);
    if (apiLoaded) return;
    apiLoaded = true;

    const prev = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      apiReady = true;
      if (prev) prev();
      apiReadyCallbacks.forEach(cb => cb());
      apiReadyCallbacks.length = 0;
    };

    const tag = document.createElement('script');
    tag.src = 'https://www.youtube.com/iframe_api';
    document.head.appendChild(tag);
  });
}

function parseEmbedUrl(url: string): { videoId?: string; listId?: string } {
  try {
    const u = new URL(url);
    const parts = u.pathname.split('/');
    const lastPart = parts[parts.length - 1];
    const listId = u.searchParams.get('list') || undefined;
    const videoId = lastPart && lastPart !== 'videoseries' ? lastPart : undefined;
    return { videoId, listId };
  } catch {
    return {};
  }
}

export default function PersistentYouTube() {
  const { audio, registerYtPlayer, markYtReady, syncYtPlaying } = useAudio();
  const containerRef = useRef<HTMLDivElement>(null);
  const playerRef = useRef<YT.Player | null>(null);
  const currentUrlRef = useRef<string | null>(null);
  const watchdogRef = useRef<number | null>(null);
  const userPausedRef = useRef(false);

  // Use refs for volume/muted so createPlayer doesn't re-run on slider changes
  const volumeRef = useRef(audio.volume);
  const mutedRef = useRef(audio.muted);
  useEffect(() => { volumeRef.current = audio.volume; }, [audio.volume]);
  useEffect(() => { mutedRef.current = audio.muted; }, [audio.muted]);

  // Track user-initiated pauses so the watchdog doesn't fight the user
  const ytPlayingRef = useRef(audio.ytPlaying);
  useEffect(() => {
    ytPlayingRef.current = audio.ytPlaying;
    userPausedRef.current = !audio.ytPlaying && audio.ytReady;
  }, [audio.ytPlaying, audio.ytReady]);

  const stopWatchdog = useCallback(() => {
    if (watchdogRef.current) {
      clearInterval(watchdogRef.current);
      watchdogRef.current = null;
    }
  }, []);

  const startWatchdog = useCallback(() => {
    stopWatchdog();
    watchdogRef.current = window.setInterval(() => {
      if (!playerRef.current || userPausedRef.current) return;
      try {
        const state = playerRef.current.getPlayerState();
        // State -1 (unstarted), 0 (ended), 2 (paused unexpectedly)
        // If the user didn't pause but the player stopped, resume it
        if (state === 2 || state === -1) {
          console.log('[Flowmodoro] YouTube watchdog: resuming playback (state:', state, ')');
          playerRef.current.playVideo();
        } else if (state === 0) {
          // Ended — for playlists this shouldn't happen, but for single videos replay
          playerRef.current.playVideo();
        }
        // Sync actual state → React state
        const isPlaying = state === 1 || state === 3; // playing or buffering
        syncYtPlaying(isPlaying);
      } catch {}
    }, 5000);
  }, [stopWatchdog, syncYtPlaying]);

  const createPlayer = useCallback((embedUrl: string) => {
    if (!containerRef.current) return;

    // Destroy previous
    if (playerRef.current) {
      try { playerRef.current.destroy(); } catch {}
      playerRef.current = null;
    }
    stopWatchdog();

    containerRef.current.innerHTML = '';
    const div = document.createElement('div');
    div.id = 'yt-persistent-player';
    containerRef.current.appendChild(div);

    const { videoId, listId } = parseEmbedUrl(embedUrl);

    const playerVars: Record<string, string | number> = {
      autoplay: 1,
      enablejsapi: 1,
      origin: window.location.origin,
      controls: 0,
      modestbranding: 1,
      rel: 0,
      playsinline: 1,
    };
    if (listId) {
      playerVars.list = listId;
      playerVars.listType = 'playlist';
      // Loop playlists
      playerVars.loop = 1;
    }

    userPausedRef.current = false;

    const player = new window.YT.Player('yt-persistent-player', {
      width: 160,
      height: 90,
      videoId: videoId || '',
      playerVars,
      events: {
        onReady: () => {
          registerYtPlayer(player);
          markYtReady();
          try {
            player.setVolume(volumeRef.current * 100);
            if (mutedRef.current) player.mute();
            player.playVideo();
          } catch {}
          // Start watchdog after player is ready
          startWatchdog();
        },
        onStateChange: (event: YT.OnStateChangeEvent) => {
          const state = event.data;
          if (state === 1) {
            // Playing
            syncYtPlaying(true);
            userPausedRef.current = false;
          } else if (state === 2) {
            // Paused
            syncYtPlaying(false);
          } else if (state === 0) {
            // Ended — try to replay (single video) or next in playlist
            syncYtPlaying(false);
            try { player.playVideo(); } catch {}
          }
        },
        onError: () => {
          // On error, try to skip to next video in playlist
          try { player.nextVideo(); } catch {}
        },
      },
    });

    playerRef.current = player;
    currentUrlRef.current = embedUrl;
  }, [registerYtPlayer, markYtReady, startWatchdog, stopWatchdog, syncYtPlaying]);

  // When ytEmbedUrl changes, create or destroy player
  useEffect(() => {
    if (!audio.ytEmbedUrl) {
      if (playerRef.current) {
        try { playerRef.current.destroy(); } catch {}
        playerRef.current = null;
      }
      currentUrlRef.current = null;
      stopWatchdog();
      return;
    }

    if (audio.ytEmbedUrl === currentUrlRef.current) return;

    loadYTApi().then(() => {
      if (audio.ytEmbedUrl) {
        createPlayer(audio.ytEmbedUrl);
      }
    });
  }, [audio.ytEmbedUrl, createPlayer, stopWatchdog]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      stopWatchdog();
      if (playerRef.current) {
        try { playerRef.current.destroy(); } catch {}
      }
    };
  }, [stopWatchdog]);

  if (!audio.ytEmbedUrl) return null;

  return (
    <div
      ref={containerRef}
      style={{
        position: 'fixed',
        // Position off-screen but keep it rendered (NOT opacity:0 which causes throttling)
        // The iframe needs to be "visible" to the browser to avoid media suspension
        bottom: -200,
        right: -200,
        width: 160,
        height: 90,
        overflow: 'hidden',
        pointerEvents: 'none',
        // Don't use opacity:0 — browsers throttle invisible media
        // Instead we just position it off-screen
      }}
      aria-hidden="true"
    />
  );
}
