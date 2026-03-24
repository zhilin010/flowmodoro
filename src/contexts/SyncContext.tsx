import { createContext, useContext, useState, useEffect, useCallback, useRef, type ReactNode } from 'react';
import { getSupabase, isSupabaseConfigured } from '../utils/supabase';
import { getSessions, getPreferences, savePreferences, type FocusSession, type UserPreferences } from '../utils/storage';
import type { User } from '@supabase/supabase-js';

export type SyncStatus = 'idle' | 'syncing' | 'synced' | 'error' | 'offline';

interface SyncContextValue {
  user: User | null;
  syncStatus: SyncStatus;
  configured: boolean;
  signIn: (email: string, password: string) => Promise<string | null>;
  signUp: (email: string, password: string) => Promise<string | null>;
  signOut: () => Promise<void>;
  syncNow: () => Promise<void>;
  lastSynced: number | null;
}

const SyncCtx = createContext<SyncContextValue | null>(null);

export function SyncProvider({ children, onSessionsChanged }: {
  children: ReactNode;
  onSessionsChanged: () => void;
}) {
  const configured = isSupabaseConfigured();
  const [user, setUser] = useState<User | null>(null);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>(configured ? 'idle' : 'offline');
  const [lastSynced, setLastSynced] = useState<number | null>(null);
  const syncingRef = useRef(false);

  // Listen to auth state
  useEffect(() => {
    if (!configured) return;
    const sb = getSupabase();
    if (!sb) return;

    sb.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
    });

    const { data: { subscription } } = sb.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });

    return () => subscription.unsubscribe();
  }, [configured]);

  // Auto-sync on sign in
  useEffect(() => {
    if (user && configured) {
      syncNow();
    }
  }, [user]);

  const signIn = useCallback(async (email: string, password: string): Promise<string | null> => {
    const sb = getSupabase();
    if (!sb) return 'Supabase not configured';

    const { error } = await sb.auth.signInWithPassword({ email, password });
    if (error) return error.message;
    return null;
  }, []);

  const signUp = useCallback(async (email: string, password: string): Promise<string | null> => {
    const sb = getSupabase();
    if (!sb) return 'Supabase not configured';

    const { error } = await sb.auth.signUp({ email, password });
    if (error) return error.message;
    return null;
  }, []);

  const signOut = useCallback(async () => {
    const sb = getSupabase();
    if (!sb) return;
    await sb.auth.signOut();
    setUser(null);
    setSyncStatus('idle');
    setLastSynced(null);
  }, []);

  // ──── Core sync logic ────

  const pushSessions = useCallback(async (userId: string, localSessions: FocusSession[]) => {
    const sb = getSupabase();
    if (!sb || localSessions.length === 0) return;

    const rows = localSessions.map(s => ({
      id: s.id,
      user_id: userId,
      start_time: s.startTime,
      end_time: s.endTime,
      duration: s.duration,
      break_duration: s.breakDuration,
      break_taken: s.breakTaken,
      note: s.note || null,
      energy_rating: s.energyRating || null,
      date: s.date,
    }));

    // Upsert in batches of 50
    for (let i = 0; i < rows.length; i += 50) {
      const batch = rows.slice(i, i + 50);
      await sb.from('sessions').upsert(batch, { onConflict: 'id' });
    }
  }, []);

  const pullSessions = useCallback(async (userId: string): Promise<FocusSession[]> => {
    const sb = getSupabase();
    if (!sb) return [];

    const { data, error } = await sb
      .from('sessions')
      .select('*')
      .eq('user_id', userId)
      .order('start_time', { ascending: false });

    if (error || !data) return [];

    return data.map((r: Record<string, unknown>) => ({
      id: r.id as string,
      startTime: r.start_time as number,
      endTime: r.end_time as number,
      duration: r.duration as number,
      breakDuration: r.break_duration as number,
      breakTaken: r.break_taken as boolean,
      note: (r.note as string) || undefined,
      energyRating: (r.energy_rating as number) || undefined,
      date: r.date as string,
    }));
  }, []);

  const pushPreferences = useCallback(async (userId: string, prefs: UserPreferences) => {
    const sb = getSupabase();
    if (!sb) return;

    await sb.from('preferences').upsert({
      user_id: userId,
      data: prefs,
      updated_at: new Date().toISOString(),
    }, { onConflict: 'user_id' });
  }, []);

  const pullPreferences = useCallback(async (userId: string): Promise<UserPreferences | null> => {
    const sb = getSupabase();
    if (!sb) return null;

    const { data, error } = await sb
      .from('preferences')
      .select('data, updated_at')
      .eq('user_id', userId)
      .single();

    if (error || !data) return null;
    return data.data as UserPreferences;
  }, []);

  // ──── Full sync ────

  const syncNow = useCallback(async () => {
    if (!user || syncingRef.current) return;
    syncingRef.current = true;
    setSyncStatus('syncing');

    try {
      const userId = user.id;

      // 1. Pull remote sessions
      const remoteSessions = await pullSessions(userId);
      const localSessions = getSessions();

      // 2. Merge by ID (union, deduplicate)
      const mergedMap = new Map<string, FocusSession>();
      for (const s of remoteSessions) mergedMap.set(s.id, s);
      for (const s of localSessions) mergedMap.set(s.id, s); // local wins on conflict
      const merged = Array.from(mergedMap.values())
        .sort((a, b) => a.startTime - b.startTime);

      // 3. Write merged sessions to localStorage
      localStorage.setItem('flowmodoro_sessions', JSON.stringify(merged));

      // 4. Push all merged sessions to remote
      await pushSessions(userId, merged);

      // 5. Sync preferences (remote wins if exists, otherwise push local)
      const remotePrefs = await pullPreferences(userId);
      const localPrefs = getPreferences();

      if (remotePrefs) {
        // Merge: remote wins for most fields, but keep local onboardingComplete if true
        const mergedPrefs = {
          ...localPrefs,
          ...remotePrefs,
          onboardingComplete: localPrefs.onboardingComplete || remotePrefs.onboardingComplete,
        };
        savePreferences(mergedPrefs);
      } else {
        await pushPreferences(userId, localPrefs);
      }

      setSyncStatus('synced');
      setLastSynced(Date.now());
      onSessionsChanged();
    } catch (e) {
      console.error('[Flowmodoro] Sync error:', e);
      setSyncStatus('error');
    } finally {
      syncingRef.current = false;
    }
  }, [user, pullSessions, pushSessions, pullPreferences, pushPreferences, onSessionsChanged]);

  return (
    <SyncCtx.Provider value={{
      user, syncStatus, configured, signIn, signUp, signOut, syncNow, lastSynced,
    }}>
      {children}
    </SyncCtx.Provider>
  );
}

export function useSync() {
  const ctx = useContext(SyncCtx);
  if (!ctx) throw new Error('useSync must be used within SyncProvider');
  return ctx;
}
