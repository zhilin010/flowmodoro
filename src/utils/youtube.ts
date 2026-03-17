export interface YouTubeParseResult {
  type: 'video' | 'playlist' | 'invalid';
  videoId?: string;
  playlistId?: string;
}

export function parseYouTubeUrl(url: string): YouTubeParseResult {
  try {
    const u = new URL(url);
    const hostname = u.hostname.replace('www.', '');

    // Handle youtu.be short links
    if (hostname === 'youtu.be') {
      const videoId = u.pathname.slice(1);
      const listId = u.searchParams.get('list');
      if (listId) return { type: 'playlist', playlistId: listId, videoId };
      if (videoId) return { type: 'video', videoId };
      return { type: 'invalid' };
    }

    // Handle youtube.com
    if (hostname === 'youtube.com' || hostname === 'm.youtube.com' || hostname === 'music.youtube.com') {
      const videoId = u.searchParams.get('v') || undefined;
      const listId = u.searchParams.get('list') || undefined;

      // Playlist page
      if (u.pathname === '/playlist' && listId) {
        return { type: 'playlist', playlistId: listId };
      }

      // Video with playlist
      if (listId) {
        return { type: 'playlist', playlistId: listId, videoId };
      }

      // Regular video
      if (videoId) {
        return { type: 'video', videoId };
      }

      // Embed
      const embedMatch = u.pathname.match(/^\/embed\/([a-zA-Z0-9_-]+)/);
      if (embedMatch) {
        return { type: 'video', videoId: embedMatch[1] };
      }
    }

    return { type: 'invalid' };
  } catch {
    return { type: 'invalid' };
  }
}

export function getEmbedUrl(result: YouTubeParseResult): string | null {
  if (result.type === 'playlist' && result.playlistId) {
    const vid = result.videoId ? `${result.videoId}?` : `videoseries?`;
    return `https://www.youtube.com/embed/${vid}list=${result.playlistId}&autoplay=1&enablejsapi=1`;
  }
  if (result.type === 'video' && result.videoId) {
    return `https://www.youtube.com/embed/${result.videoId}?autoplay=1&enablejsapi=1`;
  }
  return null;
}
