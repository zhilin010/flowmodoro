import { AppProvider, useApp } from './contexts/AppContext';
import { AudioProvider } from './contexts/AudioContext';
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
import { useKeyboardShortcuts } from './hooks/useKeyboardShortcuts';
import { Sparkles } from 'lucide-react';

function AppContent() {
  const { state } = useApp();
  useKeyboardShortcuts();

  return (
    <AudioProvider
      initialVolume={state.preferences.volume}
    >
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
          {state.preferences.displayName && (
            <p className="text-xs text-[var(--color-text-tertiary)]">
              Hi, {state.preferences.displayName}
            </p>
          )}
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

        {/* Persistent audio layer — always mounted at root */}
        <PersistentYouTube />
      </div>
    </AudioProvider>
  );
}

export default function App() {
  return (
    <AppProvider>
      <AppContent />
    </AppProvider>
  );
}
