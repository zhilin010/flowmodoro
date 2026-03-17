import { useState } from 'react';
import { useApp } from '../contexts/AppContext';
import { Sparkles, ArrowRight, X } from 'lucide-react';

const SOUNDS = [
  { id: 'none', label: 'No sound' },
  { id: 'rain', label: 'Rainfall' },
  { id: 'forest', label: 'Forest' },
  { id: 'ocean', label: 'Ocean' },
  { id: 'cafe', label: 'Café' },
  { id: 'whitenoise', label: 'White noise' },
];

export default function Onboarding() {
  const { dispatch } = useApp();
  const [step, setStep] = useState(0);
  const [name, setName] = useState('');
  const [breakStyle, setBreakStyle] = useState<'short' | 'balanced' | 'long'>('balanced');
  const [sound, setSound] = useState('none');
  const [goal, setGoal] = useState(4);

  const finish = () => {
    dispatch({
      type: 'SET_PREFS',
      prefs: {
        displayName: name || 'Friend',
        breakStyle,
        ambientSound: sound,
        dailyGoalHours: goal,
        onboardingComplete: true,
      },
    });
    dispatch({ type: 'DISMISS_ONBOARDING' });
  };

  const skip = () => {
    dispatch({ type: 'SET_PREFS', prefs: { onboardingComplete: true } });
    dispatch({ type: 'DISMISS_ONBOARDING' });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ background: 'rgba(6,10,18,0.92)', backdropFilter: 'blur(24px)' }}>
      <div className="glass-strong rounded-3xl max-w-md w-full p-8 animate-scale-in relative">
        <button onClick={skip} className="absolute top-4 right-4 p-2 rounded-xl glass-button" aria-label="Skip onboarding">
          <X size={16} className="opacity-60" />
        </button>

        {step === 0 && (
          <div className="animate-fade-in">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 rounded-2xl flex items-center justify-center" style={{ background: 'linear-gradient(135deg, rgba(167,139,250,0.3), rgba(139,92,246,0.2))' }}>
                <Sparkles size={20} className="text-violet-300" />
              </div>
              <h1 className="text-2xl font-semibold tracking-tight">Flowmodoro</h1>
            </div>
            <p className="text-[var(--color-text-secondary)] leading-relaxed mb-3">
              Work until you find a natural stopping point. Then take a break proportional to how long you focused.
            </p>
            <p className="text-[var(--color-text-tertiary)] text-sm leading-relaxed mb-8">
              No rigid intervals. Just flow — and rest when it's time.
            </p>
            <div className="space-y-3">
              <label className="block text-sm text-[var(--color-text-secondary)] mb-1">What should I call you?</label>
              <input
                type="text"
                placeholder="Your name"
                value={name}
                onChange={e => setName(e.target.value)}
                className="w-full px-4 py-3 rounded-xl bg-white/[0.04] border border-white/[0.08] text-[var(--color-text-primary)] placeholder:text-white/20 focus:outline-none focus:border-violet-400/40 transition-colors"
                autoFocus
              />
            </div>
            <button onClick={() => setStep(1)} className="mt-6 w-full py-3 rounded-xl accent-button flex items-center justify-center gap-2 text-sm font-medium">
              Continue <ArrowRight size={16} />
            </button>
          </div>
        )}

        {step === 1 && (
          <div className="animate-fade-in">
            <h2 className="text-xl font-semibold mb-2">Break preference</h2>
            <p className="text-[var(--color-text-secondary)] text-sm mb-6">Breaks are 1/5 of your focus time. Choose your style:</p>
            <div className="space-y-2">
              {([
                ['short', 'Quick & frequent', 'Short bursts with regular resets'],
                ['balanced', 'Balanced', 'Even pacing between focus and rest'],
                ['long', 'Deep recovery', 'Longer sessions, fuller breaks'],
              ] as const).map(([key, title, desc]) => (
                <button
                  key={key}
                  onClick={() => setBreakStyle(key)}
                  className={`w-full text-left px-4 py-3 rounded-xl border transition-all ${breakStyle === key ? 'border-violet-400/40 bg-violet-500/10' : 'border-white/[0.06] bg-white/[0.02] hover:bg-white/[0.04]'}`}
                >
                  <span className="text-sm font-medium">{title}</span>
                  <span className="block text-xs text-[var(--color-text-tertiary)] mt-0.5">{desc}</span>
                </button>
              ))}
            </div>
            <button onClick={() => setStep(2)} className="mt-6 w-full py-3 rounded-xl accent-button flex items-center justify-center gap-2 text-sm font-medium">
              Continue <ArrowRight size={16} />
            </button>
          </div>
        )}

        {step === 2 && (
          <div className="animate-fade-in">
            <h2 className="text-xl font-semibold mb-2">Ambient sound</h2>
            <p className="text-[var(--color-text-secondary)] text-sm mb-6">Choose a default background sound for focus sessions.</p>
            <div className="grid grid-cols-2 gap-2">
              {SOUNDS.map(s => (
                <button
                  key={s.id}
                  onClick={() => setSound(s.id)}
                  className={`px-4 py-3 rounded-xl border text-sm transition-all ${sound === s.id ? 'border-violet-400/40 bg-violet-500/10' : 'border-white/[0.06] bg-white/[0.02] hover:bg-white/[0.04]'}`}
                >
                  {s.label}
                </button>
              ))}
            </div>
            <div className="mt-6">
              <label className="block text-sm text-[var(--color-text-secondary)] mb-2">Daily focus goal (hours)</label>
              <div className="flex items-center gap-4">
                <input
                  type="range"
                  min={1}
                  max={12}
                  value={goal}
                  onChange={e => setGoal(Number(e.target.value))}
                  className="flex-1 accent-violet-400"
                />
                <span className="text-sm font-mono w-8 text-right">{goal}h</span>
              </div>
            </div>
            <button onClick={finish} className="mt-6 w-full py-3 rounded-xl accent-button flex items-center justify-center gap-2 text-sm font-medium">
              Start focusing <Sparkles size={16} />
            </button>
          </div>
        )}

        <div className="flex justify-center gap-1.5 mt-6">
          {[0, 1, 2].map(i => (
            <div key={i} className={`w-1.5 h-1.5 rounded-full transition-all ${i === step ? 'bg-violet-400 w-4' : 'bg-white/15'}`} />
          ))}
        </div>
      </div>
    </div>
  );
}
