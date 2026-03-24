import { useEffect, useRef } from 'react';
import { useApp } from '../contexts/AppContext';
import { useSync } from '../contexts/SyncContext';
import { getSupabase } from '../utils/supabase';

/**
 * Invisible component that watches for newly saved sessions
 * and pushes them to Supabase in the background.
 */
export default function SyncEffect() {
  const { state } = useApp();
  const { user } = useSync();
  const lastPushedRef = useRef<string | null>(null);

  useEffect(() => {
    const session = state.lastSavedSession;
    if (!session || !user) return;
    if (session.id === lastPushedRef.current) return; // Already pushed
    lastPushedRef.current = session.id;

    const sb = getSupabase();
    if (!sb) return;

    sb.from('sessions').upsert({
      id: session.id,
      user_id: user.id,
      start_time: session.startTime,
      end_time: session.endTime,
      duration: session.duration,
      break_duration: session.breakDuration,
      break_taken: session.breakTaken,
      note: session.note || null,
      energy_rating: session.energyRating || null,
      date: session.date,
    }, { onConflict: 'id' }).then(({ error }) => {
      if (error) console.warn('[Flowmodoro] Failed to sync session:', error);
    });
  }, [state.lastSavedSession, user]);

  return null;
}
