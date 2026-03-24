/**
 * Calculate recommended break duration.
 * Rule: break = focusDuration / 5
 * @param focusSeconds - focus session length in seconds
 * @returns break duration in seconds
 */
export function calculateBreak(focusSeconds: number): number {
  return Math.round(focusSeconds / 5);
}

/** Format seconds into MM:SS */
export function formatTime(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
}

/** Format seconds into H:MM:SS for longer durations */
export function formatTimeLong(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  if (h > 0) {
    return `${h}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  }
  return formatTime(seconds);
}

/** Format seconds into a human-readable string */
export function formatDurationHuman(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  if (h > 0 && m > 0) return `${h}h ${m}m`;
  if (h > 0) return `${h}h`;
  if (m > 0) return `${m}m`;
  return `${seconds}s`;
}

/** Generate a unique session ID */
export function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

/** Get today's date string in EST (America/New_York) */
export function todayString(): string {
  return new Date().toLocaleDateString('en-CA', { timeZone: 'America/New_York' });
}

/** Get a date string in EST for a given timestamp */
export function dateStringEST(timestamp: number): string {
  return new Date(timestamp).toLocaleDateString('en-CA', { timeZone: 'America/New_York' });
}

/** Get milliseconds until next midnight EST */
export function msUntilMidnightEST(): number {
  const now = new Date();
  // Build a string for "right now in EST", then figure out next midnight
  const estNow = new Date(now.toLocaleString('en-US', { timeZone: 'America/New_York' }));
  const midnight = new Date(estNow);
  midnight.setDate(midnight.getDate() + 1);
  midnight.setHours(0, 0, 0, 0);
  // Difference between actual midnight EST and now
  const diff = midnight.getTime() - estNow.getTime();
  return Math.max(diff, 1000); // at least 1s
}
