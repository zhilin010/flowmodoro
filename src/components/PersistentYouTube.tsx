import { useEffect, useRef, useCallback } from 'react';
import { useAudio } from '../contexts/AudioContext';

let apiLoaded = false;
let apiReady = false;
const apiReadyCallbacks: (() => void)[] = [];

function loadYTApi(): Promise<void> {
  return new Promise((resolve) => {
    if (apiReady) { resolve(); return; }
    apiReadyCallbacks.push(resolve);
    if (apiLoaded) return; // Already loading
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

/**
 * Extracts videoId and listId from our embed URL format.
 * Formats:
 *   https://www.youtube.com/embed/VIDEO_ID?...&list=LIST_ID&...
 *   https://www.youtube.com/embed/videoseries?list=LIST_ID&...
 */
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
  const { audio, registerYtPlayer, markYtReady } = useAudio();
  const containerRef = useRef<HTMLDivElement>(null);
  const playerRef = useRef<YT.Player | null>(null);
  const currentUrlRef = useRef<string | null>(null);

  const createPlayer = useCallback((embedUrl: string) => {
    if (!containerRef.current) return;

    // Destroy previous player
    if (playerRef.current) {
      try { playerRef.current.destroy(); } catch {}
      playerRef.current = null;
    }

    // Clear container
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
    };
    if (listId) playerVars.list = listId;
    if (listId) playerVars.listType = 'playlist';

    const player = new window.YT.Player('yt-persistent-player', {
      width: 320,
      height: 180,
      videoId: videoId || '',
      playerVars,
      events: {
        onReady: () => {
          registerYtPlayer(player);
          markYtReady();
          // Set volume from audio state
          try {
            player.setVolume(audio.volume * 100);
            if (audio.muted) player.mute();
            player.playVideo();
          } catch {}
        },
        onStateChange: (event: YT.OnStateChangeEvent) => {
          // YT.PlayerState: -1 unstarted, 0 ended, 1 playing, 2 paused, 3 buffering, 5 cued
          if (event.data === 1) {
            // Playing - sync state
          }
        },
      },
    });

    playerRef.current = player;
    currentUrlRef.current = embedUrl;
  }, [registerYtPlayer, markYtReady, audio.volume, audio.muted]);

  // When ytEmbedUrl changes, create or destroy player
  useEffect(() => {
    if (!audio.ytEmbedUrl) {
      // Destroy player
      if (playerRef.current) {
        try { playerRef.current.destroy(); } catch {}
        playerRef.current = null;
      }
      currentUrlRef.current = null;
      return;
    }

    // Only recreate if URL actually changed
    if (audio.ytEmbedUrl === currentUrlRef.current) return;

    loadYTApi().then(() => {
      if (audio.ytEmbedUrl) {
        createPlayer(audio.ytEmbedUrl);
      }
    });
  }, [audio.ytEmbedUrl, createPlayer]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (playerRef.current) {
        try { playerRef.current.destroy(); } catch {}
      }
    };
  }, []);

  if (!audio.ytEmbedUrl) return null;

  return (
    <div
      ref={containerRef}
      style={{
        position: 'fixed',
        width: 1,
        height: 1,
        bottom: 0,
        right: 0,
        overflow: 'hidden',
        opacity: 0,
        pointerEvents: 'none',
      }}
      aria-hidden="true"
    />
  );
}
