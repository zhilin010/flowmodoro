export interface FocusSession {
  id: string;
  startTime: number;
  endTime: number;
  duration: number; // in seconds
  breakDuration: number; // recommended break in seconds
  breakTaken: boolean;
  note?: string;
  energyRating?: number; // 1-5
  date: string; // YYYY-MM-DD
}

export interface UserPreferences {
  displayName: string;
  breakStyle: 'short' | 'balanced' | 'long';
  ambientSound: string;
  dailyGoalHours: number;
  theme: 'dark' | 'light';
  autoplay: boolean;
  notifications: boolean;
  soundCues: boolean;
  onboardingComplete: boolean;
  youtubeUrl?: string;
  volume: number;
}

const SESSIONS_KEY = 'flowmodoro_sessions';
const PREFS_KEY = 'flowmodoro_prefs';

const defaultPrefs: UserPreferences = {
  displayName: '',
  breakStyle: 'balanced',
  ambientSound: 'none',
  dailyGoalHours: 4,
  theme: 'dark',
  autoplay: true,
  notifications: true,
  soundCues: true,
  onboardingComplete: false,
  volume: 0.7,
};

export function getSessions(): FocusSession[] {
  try {
    const raw = localStorage.getItem(SESSIONS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function saveSession(session: FocusSession): void {
  const sessions = getSessions();
  sessions.push(session);
  localStorage.setItem(SESSIONS_KEY, JSON.stringify(sessions));
}

export function getPreferences(): UserPreferences {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    return raw ? { ...defaultPrefs, ...JSON.parse(raw) } : defaultPrefs;
  } catch {
    return defaultPrefs;
  }
}

export function savePreferences(prefs: Partial<UserPreferences>): void {
  const current = getPreferences();
  const updated = { ...current, ...prefs };
  localStorage.setItem(PREFS_KEY, JSON.stringify(updated));
}

export function clearAllData(): void {
  localStorage.removeItem(SESSIONS_KEY);
  localStorage.removeItem(PREFS_KEY);
}

export function getTodaySessions(): FocusSession[] {
  const today = new Date().toLocaleDateString('en-CA', { timeZone: 'America/New_York' });
  return getSessions().filter(s => s.date === today);
}

export function getSessionsInRange(days: number): FocusSession[] {
  const cutoff = Date.now() - days * 86400000;
  return getSessions().filter(s => s.startTime >= cutoff);
}
