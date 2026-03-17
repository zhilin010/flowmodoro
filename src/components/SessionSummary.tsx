import { useApp } from '../contexts/AppContext';
import { formatDurationHuman } from '../utils/timer';
import { X, Coffee, SkipForward, Zap } from 'lucide-react';

export default function SessionSummary() {
  const { state, dispatch } = useApp();

  if (!state.showSessionSummary) return null;

  const focusDur = state.lastSessionDuration;
  const breakDur = state.breakTotal;

  return (
    <div className="fixed inset-0 z-40 flex items-end sm:items-center justify-center p-4" style={{ background: 'rgba(6,10,18,0.8)', backdropFilter: 'blur(12px)' }}>
      <div className="glass-strong rounded-3xl max-w-sm w-full p-6 animate-scale-in">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-lg font-semibold">Session Complete</h2>
          <button
            onClick={() => dispatch({ type: 'SAVE_AND_CLOSE_SUMMARY', breakTaken: false })}
            className="p-2 rounded-xl glass-button"
            aria-label="Close"
          >
            <X size={14} className="opacity-60" />
          </button>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 gap-3 mb-6">
          <div className="rounded-2xl p-4" style={{ background: 'rgba(167,139,250,0.08)', border: '1px solid rgba(167,139,250,0.12)' }}>
            <p className="text-xs text-violet-300/60 mb-1">Focus time</p>
            <p className="text-xl font-semibold text-violet-200" style={{ fontFamily: 'var(--font-mono)' }}>
              {formatDurationHuman(focusDur)}
            </p>
          </div>
          <div className="rounded-2xl p-4" style={{ background: 'rgba(52,211,153,0.08)', border: '1px solid rgba(52,211,153,0.12)' }}>
            <p className="text-xs text-emerald-300/60 mb-1">Break suggestion</p>
            <p className="text-xl font-semibold text-emerald-200" style={{ fontFamily: 'var(--font-mono)' }}>
              {formatDurationHuman(breakDur)}
            </p>
          </div>
        </div>

        {/* Note */}
        <div className="mb-4">
          <label className="block text-xs text-[var(--color-text-tertiary)] mb-1.5">What did you finish?</label>
          <input
            type="text"
            placeholder="Optional note..."
            value={state.sessionNote}
            onChange={e => dispatch({ type: 'SET_SESSION_NOTE', note: e.target.value })}
            className="w-full px-4 py-2.5 rounded-xl bg-white/[0.04] border border-white/[0.06] text-sm text-[var(--color-text-primary)] placeholder:text-white/15 focus:outline-none focus:border-violet-400/30 transition-colors"
          />
        </div>

        {/* Energy rating */}
        <div className="mb-6">
          <label className="block text-xs text-[var(--color-text-tertiary)] mb-2">Energy level</label>
          <div className="flex gap-1.5">
            {[1, 2, 3, 4, 5].map(n => (
              <button
                key={n}
                onClick={() => dispatch({ type: 'SET_SESSION_ENERGY', energy: n })}
                className={`flex-1 py-2 rounded-lg text-xs font-medium transition-all ${
                  state.sessionEnergy >= n
                    ? 'bg-amber-400/20 border border-amber-400/30 text-amber-300'
                    : 'bg-white/[0.03] border border-white/[0.06] text-white/25 hover:text-white/40'
                }`}
                aria-label={`Energy level ${n}`}
              >
                <Zap size={12} className="mx-auto" fill={state.sessionEnergy >= n ? 'currentColor' : 'none'} />
              </button>
            ))}
          </div>
        </div>

        {/* Actions */}
        <div className="flex gap-2">
          <button
            onClick={() => dispatch({ type: 'SAVE_AND_CLOSE_SUMMARY', breakTaken: true })}
            className="flex-1 accent-button rounded-xl py-3 flex items-center justify-center gap-2 text-sm font-medium"
          >
            <Coffee size={15} /> Take Break
          </button>
          <button
            onClick={() => dispatch({ type: 'SAVE_AND_CLOSE_SUMMARY', breakTaken: false })}
            className="glass-button rounded-xl py-3 px-4 flex items-center justify-center gap-2 text-sm"
          >
            <SkipForward size={15} /> Skip
          </button>
        </div>
      </div>
    </div>
  );
}
