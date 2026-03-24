import { useApp } from '../contexts/AppContext';
import { clearAllData, getPreferences } from '../utils/storage';
import { Trash2 } from 'lucide-react';
import { useState } from 'react';
import SyncSettings from './SyncSettings';

export default function SettingsPanel() {
  const { state, dispatch } = useApp();
  const { preferences } = state;
  const [showReset, setShowReset] = useState(false);

  const toggle = (key: keyof typeof preferences) => {
    dispatch({ type: 'SET_PREFS', prefs: { [key]: !preferences[key] } });
  };

  const handleReset = () => {
    clearAllData();
    dispatch({ type: 'SET_PREFS', prefs: getPreferences() });
    dispatch({ type: 'REFRESH_TODAY' });
    setShowReset(false);
  };

  const SettingRow = ({ label, desc, children }: { label: string; desc?: string; children: React.ReactNode }) => (
    <div className="flex items-center justify-between py-3">
      <div className="flex-1 mr-4">
        <p className="text-sm font-medium">{label}</p>
        {desc && <p className="text-xs text-[var(--color-text-tertiary)] mt-0.5">{desc}</p>}
      </div>
      {children}
    </div>
  );

  const ToggleButton = ({ on, onToggle, ariaLabel }: { on: boolean; onToggle: () => void; ariaLabel: string }) => (
    <button
      onClick={onToggle}
      aria-label={ariaLabel}
      className={`w-11 h-6 rounded-full relative transition-all ${on ? 'bg-violet-500/30 border border-violet-400/30' : 'bg-white/[0.06] border border-white/[0.08]'}`}
    >
      <div className={`absolute top-0.5 w-5 h-5 rounded-full transition-all ${on ? 'left-[calc(100%-22px)] bg-violet-300' : 'left-0.5 bg-white/30'}`} />
    </button>
  );

  return (
    <div className="max-w-lg mx-auto px-4 py-6 animate-fade-in space-y-6">
      {/* Sync / Auth */}
      <SyncSettings />

      <div className="glass rounded-2xl divide-y divide-white/[0.04]">
        <div className="px-5">
          <SettingRow label="Display name" desc={preferences.displayName || 'Not set'}>
            <input
              type="text"
              value={preferences.displayName}
              onChange={e => dispatch({ type: 'SET_PREFS', prefs: { displayName: e.target.value } })}
              className="w-32 px-3 py-1.5 rounded-lg bg-white/[0.04] border border-white/[0.06] text-sm text-right text-[var(--color-text-primary)] focus:outline-none focus:border-violet-400/30"
              placeholder="Your name"
            />
          </SettingRow>
        </div>

        <div className="px-5">
          <SettingRow label="Daily goal" desc={`${preferences.dailyGoalHours} hours`}>
            <div className="flex items-center gap-2">
              <input
                type="range"
                min={1}
                max={12}
                value={preferences.dailyGoalHours}
                onChange={e => dispatch({ type: 'SET_PREFS', prefs: { dailyGoalHours: Number(e.target.value) } })}
                className="w-24 accent-violet-400"
              />
              <span className="text-xs w-6 text-right" style={{ fontFamily: 'var(--font-mono)' }}>{preferences.dailyGoalHours}h</span>
            </div>
          </SettingRow>
        </div>

        <div className="px-5">
          <SettingRow label="Notifications" desc="Alert when break ends">
            <ToggleButton on={preferences.notifications} onToggle={() => toggle('notifications')} ariaLabel="Toggle notifications" />
          </SettingRow>
        </div>

        <div className="px-5">
          <SettingRow label="Sound cues" desc="Subtle audio feedback">
            <ToggleButton on={preferences.soundCues} onToggle={() => toggle('soundCues')} ariaLabel="Toggle sound cues" />
          </SettingRow>
        </div>

        <div className="px-5">
          <SettingRow label="Autoplay audio" desc="Start audio with focus session">
            <ToggleButton on={preferences.autoplay} onToggle={() => toggle('autoplay')} ariaLabel="Toggle autoplay" />
          </SettingRow>
        </div>

        <div className="px-5">
          <SettingRow label="Break style">
            <div className="flex gap-1 p-0.5 rounded-lg glass">
              {(['short', 'balanced', 'long'] as const).map(s => (
                <button
                  key={s}
                  onClick={() => dispatch({ type: 'SET_PREFS', prefs: { breakStyle: s } })}
                  className={`px-2.5 py-1 rounded-md text-xs capitalize transition-all ${
                    preferences.breakStyle === s
                      ? 'bg-violet-500/15 text-violet-200'
                      : 'text-[var(--color-text-tertiary)] hover:text-[var(--color-text-secondary)]'
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
          </SettingRow>
        </div>
      </div>

      {/* Danger zone */}
      <div className="mt-6 glass rounded-2xl px-5">
        <SettingRow label="Reset all data" desc="Clear all sessions and preferences">
          {!showReset ? (
            <button
              onClick={() => setShowReset(true)}
              className="px-3 py-1.5 rounded-lg text-xs text-red-400/70 border border-red-400/15 hover:bg-red-400/10 transition-all"
            >
              <Trash2 size={12} className="inline mr-1.5" />Reset
            </button>
          ) : (
            <div className="flex gap-2">
              <button onClick={handleReset} className="px-3 py-1.5 rounded-lg text-xs text-red-400 bg-red-400/10 border border-red-400/20 hover:bg-red-400/20 transition-all">
                Confirm
              </button>
              <button onClick={() => setShowReset(false)} className="px-3 py-1.5 rounded-lg text-xs text-[var(--color-text-tertiary)] glass-button">
                Cancel
              </button>
            </div>
          )}
        </SettingRow>
      </div>

      {/* Keyboard shortcuts */}
      <div className="mt-6 glass rounded-2xl p-5">
        <p className="text-xs text-[var(--color-text-tertiary)] uppercase tracking-wider mb-3">Keyboard Shortcuts</p>
        <div className="space-y-2">
          {[
            ['Space', 'Start / Pause / Resume'],
            ['Escape', 'End session'],
            ['B', 'Take break'],
            ['S', 'Skip break'],
            ['M', 'Toggle audio panel'],
            ['1-4', 'Switch tabs'],
          ].map(([key, desc]) => (
            <div key={key} className="flex items-center justify-between text-xs">
              <span className="text-[var(--color-text-tertiary)]">{desc}</span>
              <kbd className="px-2 py-0.5 rounded-md bg-white/[0.04] border border-white/[0.06] font-mono text-[var(--color-text-secondary)]">{key}</kbd>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
