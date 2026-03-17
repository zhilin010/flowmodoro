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

/** Get today's date string */
export function todayString(): string {
  return new Date().toISOString().split('T')[0];
}
