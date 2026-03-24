import { useCallback } from 'react';
import { AppProvider, useApp } from './contexts/AppContext';
import { AudioProvider } from './contexts/AudioContext';
import { SyncProvider } from './contexts/SyncContext';
import Background from './components/Background';
import Onboarding from './components/Onboarding';
import FocusTimer from './components/FocusTimer';
import SessionSummary from './components/SessionSummary';
import AudioPanel from './components/AudioPanel';
import Analytics from './components/Analytics';
import SettingsPanel from './components/SettingsPanel';
import MiniPlayer from './components/MiniPlayer';
import PersistentYouTube from './components/PersistentYouTube';
import Navigation from './components/Navigation';
import SyncEffect from './components/SyncEffect';
import { useSync } from './contexts/SyncContext';
import { useKeyboardShortcuts } from './hooks/useKeyboardShortcuts';
import { Sparkles, Cloud, Loader2 } from 'lucide-react';

function SyncIndicator() {
  const { user, syncStatus } = useSync();
  if (!user) return null;

  return (
    <div className="flex items-center gap-1.5" title={`Sync: ${syncStatus}`}>
      {syncStatus === 'syncing' ? (
        <Loader2 size={11} className="text-violet-300/60 animate-spin" />
      ) : syncStatus === 'synced' ? (
        <Cloud size={11} className="text-emerald-400/60" />
      ) : syncStatus === 'error' ? (
        <Cloud size={11} className="text-red-400/60" />
      ) : (
        <Cloud size={11} className="text-[var(--color-text-tertiary)]" />
      )}
    </div>
  );
}

function AppInner() {
  const { state } = useApp();
  useKeyboardShortcuts();

  return (
    <AudioProvider initialVolume={state.preferences.volume}>
      <div className="relative min-h-dvh pb-24">
        <Background />

        {/* Header */}
        <header className="relative z-10 flex items-center justify-between px-5 pt-5 pb-2 max-w-lg mx-auto">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl flex items-center justify-center" style={{ background: 'linear-gradient(135deg, rgba(167,139,250,0.2), rgba(139,92,246,0.15))' }}>
              <Sparkles size={14} className="text-violet-300" />
            </div>
            <h1 className="text-sm font-semibold tracking-tight text-[var(--color-text-secondary)]">Flowmodoro</h1>
          </div>
          <div className="flex items-center gap-3">
            <SyncIndicator />
            {state.preferences.displayName && (
              <p className="text-xs text-[var(--color-text-tertiary)]">
                Hi, {state.preferences.displayName}
              </p>
            )}
          </div>
        </header>

        {/* Main content */}
        <main className="relative z-10">
          {state.view === 'focus' && <FocusTimer />}
          {state.view === 'analytics' && <Analytics />}
          {state.view === 'settings' && <SettingsPanel />}
        </main>

        {/* Overlays */}
        {state.showOnboarding && <Onboarding />}
        <SessionSummary />
        <AudioPanel />
        <MiniPlayer />
        <Navigation />

        {/* Background layers */}
        <PersistentYouTube />
        <SyncEffect />
      </div>
    </AudioProvider>
  );
}

function AppContent() {
  const { dispatch } = useApp();
  const onSessionsChanged = useCallback(() => {
    dispatch({ type: 'REFRESH_TODAY' });
  }, [dispatch]);

  return (
    <SyncProvider onSessionsChanged={onSessionsChanged}>
      <AppInner />
    </SyncProvider>
  );
}

export default function App() {
  return (
    <AppProvider>
      <AppContent />
    </AppProvider>
  );
}
