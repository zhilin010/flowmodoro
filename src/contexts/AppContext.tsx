import { createContext, useContext, useReducer, useEffect, useCallback, useRef, type ReactNode } from 'react';
import { getPreferences, savePreferences, saveSession, getTodaySessions, type UserPreferences, type FocusSession } from '../utils/storage';
import { calculateBreak, generateId, todayString, msUntilMidnightEST } from '../utils/timer';

export type TimerState = 'idle' | 'focusing' | 'paused' | 'session-end' | 'break';
export type View = 'focus' | 'analytics' | 'settings' | 'audio';

interface AppState {
  view: View;
  timerState: TimerState;
  elapsed: number;
  pauseElapsed: number;
  breakRemaining: number;
  breakTotal: number;
  lastSessionDuration: number;
  todaySessions: FocusSession[];
  preferences: UserPreferences;
  sessionNote: string;
  sessionEnergy: number;
  showOnboarding: boolean;
  showSessionSummary: boolean;
  showAudioPanel: boolean;
  lastSavedSession: FocusSession | null;
}

type Action =
  | { type: 'SET_VIEW'; view: View }
  | { type: 'START_FOCUS' }
  | { type: 'PAUSE_FOCUS' }
  | { type: 'RESUME_FOCUS' }
  | { type: 'END_SESSION' }
  | { type: 'TICK' }
  | { type: 'BREAK_TICK' }
  | { type: 'START_BREAK' }
  | { type: 'SKIP_BREAK' }
  | { type: 'BREAK_DONE' }
  | { type: 'SET_PREFS'; prefs: Partial<UserPreferences> }
  | { type: 'SET_SESSION_NOTE'; note: string }
  | { type: 'SET_SESSION_ENERGY'; energy: number }
  | { type: 'SAVE_AND_CLOSE_SUMMARY'; breakTaken: boolean }
  | { type: 'DISMISS_ONBOARDING' }
  | { type: 'TOGGLE_AUDIO_PANEL' }
  | { type: 'REFRESH_TODAY' };

const initialPrefs = getPreferences();

const initialState: AppState = {
  view: 'focus',
  timerState: 'idle',
  elapsed: 0,
  pauseElapsed: 0,
  breakRemaining: 0,
  breakTotal: 0,
  lastSessionDuration: 0,
  todaySessions: getTodaySessions(),
  preferences: initialPrefs,
  sessionNote: '',
  sessionEnergy: 0,
  showOnboarding: !initialPrefs.onboardingComplete,
  showSessionSummary: false,
  showAudioPanel: false,
  lastSavedSession: null,
};

function reducer(state: AppState, action: Action): AppState {
  switch (action.type) {
    case 'SET_VIEW':
      return { ...state, view: action.view };

    case 'START_FOCUS':
      return { ...state, timerState: 'focusing', elapsed: 0, pauseElapsed: 0, sessionNote: '', sessionEnergy: 0 };

    case 'PAUSE_FOCUS':
      return { ...state, timerState: 'paused' };

    case 'RESUME_FOCUS':
      return { ...state, timerState: 'focusing' };

    case 'END_SESSION': {
      const dur = state.elapsed;
      const brk = calculateBreak(dur);
      return {
        ...state,
        timerState: 'session-end',
        lastSessionDuration: dur,
        breakTotal: brk,
        breakRemaining: brk,
        showSessionSummary: true,
      };
    }

    case 'TICK':
      return state.timerState === 'focusing' ? { ...state, elapsed: state.elapsed + 1 } : state;

    case 'BREAK_TICK':
      if (state.timerState !== 'break') return state;
      if (state.breakRemaining <= 1) {
        return { ...state, breakRemaining: 0, timerState: 'idle' };
      }
      return { ...state, breakRemaining: state.breakRemaining - 1 };

    case 'START_BREAK':
      return { ...state, timerState: 'break', showSessionSummary: false };

    case 'SKIP_BREAK':
      return { ...state, timerState: 'idle', showSessionSummary: false };

    case 'BREAK_DONE':
      return { ...state, timerState: 'idle' };

    case 'SET_PREFS': {
      const newPrefs = { ...state.preferences, ...action.prefs };
      return { ...state, preferences: newPrefs };
    }

    case 'SET_SESSION_NOTE':
      return { ...state, sessionNote: action.note };

    case 'SET_SESSION_ENERGY':
      return { ...state, sessionEnergy: action.energy };

    case 'SAVE_AND_CLOSE_SUMMARY': {
      const session: FocusSession = {
        id: generateId(),
        startTime: Date.now() - state.lastSessionDuration * 1000,
        endTime: Date.now(),
        duration: state.lastSessionDuration,
        breakDuration: state.breakTotal,
        breakTaken: action.breakTaken,
        note: state.sessionNote || undefined,
        energyRating: state.sessionEnergy || undefined,
        date: todayString(),
      };
      saveSession(session);
      return {
        ...state,
        todaySessions: getTodaySessions(),
        showSessionSummary: false,
        timerState: action.breakTaken ? 'break' : 'idle',
        lastSavedSession: session,
      };
    }

    case 'DISMISS_ONBOARDING':
      return { ...state, showOnboarding: false };

    case 'TOGGLE_AUDIO_PANEL':
      return { ...state, showAudioPanel: !state.showAudioPanel };

    case 'REFRESH_TODAY':
      return { ...state, todaySessions: getTodaySessions() };

    default:
      return state;
  }
}

interface AppContextValue {
  state: AppState;
  dispatch: React.Dispatch<Action>;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, initialState);
  const intervalRef = useRef<number | null>(null);
  const breakIntervalRef = useRef<number | null>(null);

  // Persist preferences
  useEffect(() => {
    savePreferences(state.preferences);
  }, [state.preferences]);

  // Focus timer tick
  useEffect(() => {
    if (state.timerState === 'focusing') {
      intervalRef.current = window.setInterval(() => dispatch({ type: 'TICK' }), 1000);
    } else {
      if (intervalRef.current) clearInterval(intervalRef.current);
    }
    return () => { if (intervalRef.current) clearInterval(intervalRef.current); };
  }, [state.timerState]);

  // Break timer tick
  useEffect(() => {
    if (state.timerState === 'break') {
      breakIntervalRef.current = window.setInterval(() => dispatch({ type: 'BREAK_TICK' }), 1000);
    } else {
      if (breakIntervalRef.current) clearInterval(breakIntervalRef.current);
    }
    return () => { if (breakIntervalRef.current) clearInterval(breakIntervalRef.current); };
  }, [state.timerState]);

  // Notification when break ends
  const notifyBreakDone = useCallback(() => {
    if (state.preferences.notifications && 'Notification' in window && Notification.permission === 'granted') {
      new Notification('Flowmodoro', { body: 'Break is over! Ready to focus again?', icon: '/favicon.ico' });
    }
  }, [state.preferences.notifications]);

  useEffect(() => {
    if (state.timerState === 'break' && state.breakRemaining === 0) {
      notifyBreakDone();
      dispatch({ type: 'BREAK_DONE' });
    }
  }, [state.breakRemaining, state.timerState, notifyBreakDone]);

  // Request notification permission
  useEffect(() => {
    if (state.preferences.notifications && 'Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission();
    }
  }, [state.preferences.notifications]);

  // Update document title with timer
  useEffect(() => {
    if (state.timerState === 'focusing') {
      const m = Math.floor(state.elapsed / 60);
      const s = state.elapsed % 60;
      document.title = `${m}:${s.toString().padStart(2, '0')} — Focusing | Flowmodoro`;
    } else if (state.timerState === 'break') {
      const m = Math.floor(state.breakRemaining / 60);
      const s = state.breakRemaining % 60;
      document.title = `${m}:${s.toString().padStart(2, '0')} — Break | Flowmodoro`;
    } else {
      document.title = 'Flowmodoro';
    }
  }, [state.timerState, state.elapsed, state.breakRemaining]);

  // Reset daily progress at midnight EST
  useEffect(() => {
    const scheduleMidnightReset = () => {
      const ms = msUntilMidnightEST();
      return window.setTimeout(() => {
        dispatch({ type: 'REFRESH_TODAY' });
        // Schedule the next one
        midnightTimer = scheduleMidnightReset();
      }, ms);
    };
    let midnightTimer = scheduleMidnightReset();
    return () => clearTimeout(midnightTimer);
  }, []);

  return (
    <AppContext.Provider value={{ state, dispatch }}>
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}
