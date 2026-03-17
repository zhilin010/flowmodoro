import { useApp, type View } from '../contexts/AppContext';
import { Target, BarChart3, Settings, Music } from 'lucide-react';

const TABS: { id: View; label: string; icon: typeof Target }[] = [
  { id: 'focus', label: 'Focus', icon: Target },
  { id: 'analytics', label: 'History', icon: BarChart3 },
  { id: 'audio', label: 'Audio', icon: Music },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export default function Navigation() {
  const { state, dispatch } = useApp();

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-30 px-4 pb-[env(safe-area-inset-bottom,8px)]">
      <div className="max-w-lg mx-auto glass-strong rounded-2xl mb-2 px-2 py-1.5 flex items-center justify-around">
        {TABS.map(({ id, label, icon: Icon }) => {
          const active = state.view === id || (id === 'audio' && state.showAudioPanel);
          return (
            <button
              key={id}
              onClick={() => {
                if (id === 'audio') {
                  dispatch({ type: 'TOGGLE_AUDIO_PANEL' });
                } else {
                  dispatch({ type: 'SET_VIEW', view: id });
                }
              }}
              className={`flex flex-col items-center gap-0.5 px-4 py-2 rounded-xl transition-all ${
                active
                  ? 'text-violet-300 bg-violet-500/10'
                  : 'text-[var(--color-text-tertiary)] hover:text-[var(--color-text-secondary)]'
              }`}
              aria-label={label}
              aria-current={active ? 'page' : undefined}
            >
              <Icon size={18} strokeWidth={active ? 2 : 1.5} />
              <span className="text-[10px] font-medium">{label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
