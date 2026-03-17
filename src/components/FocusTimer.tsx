import { useApp } from '../contexts/AppContext';
import { formatTimeLong, formatDurationHuman } from '../utils/timer';
import { Play, Pause, Square, Coffee, SkipForward, Sparkles } from 'lucide-react';

const QUOTES = [
  'Deep work is the ability to focus without distraction on a cognitively demanding task.',
  'What you focus on grows.',
  'The successful warrior is the average person, with laser-like focus.',
  'Concentrate all your thoughts upon the work at hand.',
  'Where focus goes, energy flows.',
];

export default function FocusTimer() {
  const { state, dispatch } = useApp();
  const { timerState, elapsed, breakRemaining, breakTotal, todaySessions, preferences } = state;

  const todayTotal = todaySessions.reduce((s, x) => s + x.duration, 0);
  const goalSeconds = preferences.dailyGoalHours * 3600;
  const goalProgress = Math.min(1, (todayTotal + (timerState === 'focusing' ? elapsed : 0)) / goalSeconds);

  const randomQuote = QUOTES[Math.floor(Date.now() / 86400000) % QUOTES.length];

  const ringClass = timerState === 'focusing' ? 'focusing' : timerState === 'break' ? 'on-break' : '';

  return (
    <div className="flex flex-col items-center justify-center min-h-[70vh] relative">
      {/* Timer ring */}
      <div className={`timer-ring ${ringClass} mb-8`} style={{ width: 280, height: 280 }}>
        <div className="w-full h-full rounded-full flex flex-col items-center justify-center" style={{ background: 'rgba(6,10,18,0.85)' }}>
          {timerState === 'idle' && (
            <div className="text-center animate-fade-in">
              <p className="text-xs uppercase tracking-widest text-[var(--color-text-tertiary)] mb-2">Ready</p>
              <p className="text-4xl font-light tracking-tight font-[var(--font-mono)]" style={{ fontFamily: 'var(--font-mono)' }}>00:00</p>
            </div>
          )}

          {(timerState === 'focusing' || timerState === 'paused') && (
            <div className="text-center animate-fade-in">
              <p className="text-xs uppercase tracking-widest text-violet-300/70 mb-2">
                {timerState === 'paused' ? 'Paused' : 'Focus Session'}
              </p>
              <p className="text-4xl font-light tracking-tight" style={{ fontFamily: 'var(--font-mono)' }}>
                {formatTimeLong(elapsed)}
              </p>
            </div>
          )}

          {timerState === 'break' && (
            <div className="text-center animate-fade-in">
              <p className="text-xs uppercase tracking-widest text-emerald-300/70 mb-2">Break</p>
              <p className="text-4xl font-light tracking-tight" style={{ fontFamily: 'var(--font-mono)' }}>
                {formatTimeLong(breakRemaining)}
              </p>
              <p className="text-[10px] text-[var(--color-text-tertiary)] mt-2">
                of {formatDurationHuman(breakTotal)}
              </p>
            </div>
          )}

          {timerState === 'session-end' && (
            <div className="text-center animate-fade-in">
              <p className="text-xs uppercase tracking-widest text-violet-300/70 mb-2">Complete</p>
              <p className="text-3xl font-light tracking-tight" style={{ fontFamily: 'var(--font-mono)' }}>
                {formatTimeLong(state.lastSessionDuration)}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Controls */}
      <div className="flex items-center gap-3 mb-8 animate-slide-up" style={{ animationDelay: '0.1s' }}>
        {timerState === 'idle' && (
          <button
            onClick={() => dispatch({ type: 'START_FOCUS' })}
            className="accent-button rounded-2xl px-8 py-3.5 flex items-center gap-2.5 text-sm font-medium"
          >
            <Play size={16} fill="currentColor" /> Start Focus
          </button>
        )}

        {timerState === 'focusing' && (
          <>
            <button
              onClick={() => dispatch({ type: 'PAUSE_FOCUS' })}
              className="glass-button rounded-2xl px-5 py-3.5 flex items-center gap-2 text-sm"
              aria-label="Pause"
            >
              <Pause size={16} />
            </button>
            <button
              onClick={() => dispatch({ type: 'END_SESSION' })}
              className="glass-button rounded-2xl px-5 py-3.5 flex items-center gap-2 text-sm"
              aria-label="End session"
            >
              <Square size={14} fill="currentColor" />
            </button>
          </>
        )}

        {timerState === 'paused' && (
          <>
            <button
              onClick={() => dispatch({ type: 'RESUME_FOCUS' })}
              className="accent-button rounded-2xl px-6 py-3.5 flex items-center gap-2 text-sm font-medium"
            >
              <Play size={16} fill="currentColor" /> Resume
            </button>
            <button
              onClick={() => dispatch({ type: 'END_SESSION' })}
              className="glass-button rounded-2xl px-5 py-3.5 flex items-center gap-2 text-sm"
            >
              <Square size={14} fill="currentColor" /> End
            </button>
          </>
        )}

        {timerState === 'session-end' && (
          <>
            <button
              onClick={() => {
                dispatch({ type: 'SAVE_AND_CLOSE_SUMMARY', breakTaken: true });
              }}
              className="accent-button rounded-2xl px-6 py-3.5 flex items-center gap-2 text-sm font-medium"
            >
              <Coffee size={16} /> Take Break
            </button>
            <button
              onClick={() => {
                dispatch({ type: 'SAVE_AND_CLOSE_SUMMARY', breakTaken: false });
              }}
              className="glass-button rounded-2xl px-5 py-3.5 flex items-center gap-2 text-sm"
            >
              <SkipForward size={16} /> Skip
            </button>
          </>
        )}

        {timerState === 'break' && (
          <button
            onClick={() => dispatch({ type: 'BREAK_DONE' })}
            className="glass-button rounded-2xl px-6 py-3.5 flex items-center gap-2 text-sm"
          >
            <SkipForward size={16} /> End Break
          </button>
        )}
      </div>

      {/* Stats row */}
      <div className="flex items-center gap-6 text-center animate-slide-up" style={{ animationDelay: '0.2s' }}>
        <div>
          <p className="text-xs text-[var(--color-text-tertiary)] mb-0.5">Today</p>
          <p className="text-sm font-medium" style={{ fontFamily: 'var(--font-mono)' }}>
            {formatDurationHuman(todayTotal)}
          </p>
        </div>
        <div className="w-px h-6 bg-white/[0.06]" />
        <div>
          <p className="text-xs text-[var(--color-text-tertiary)] mb-0.5">Sessions</p>
          <p className="text-sm font-medium" style={{ fontFamily: 'var(--font-mono)' }}>{todaySessions.length}</p>
        </div>
        <div className="w-px h-6 bg-white/[0.06]" />
        <div>
          <p className="text-xs text-[var(--color-text-tertiary)] mb-0.5">Goal</p>
          <p className="text-sm font-medium" style={{ fontFamily: 'var(--font-mono)' }}>{Math.round(goalProgress * 100)}%</p>
        </div>
      </div>

      {/* Goal progress bar */}
      <div className="w-48 h-1 rounded-full bg-white/[0.06] mt-4 overflow-hidden animate-slide-up" style={{ animationDelay: '0.3s' }}>
        <div
          className="h-full rounded-full transition-all duration-1000 ease-out"
          style={{
            width: `${goalProgress * 100}%`,
            background: goalProgress >= 1
              ? 'linear-gradient(90deg, #34d399, #6ee7b7)'
              : 'linear-gradient(90deg, #a78bfa, #8b5cf6)',
          }}
        />
      </div>

      {/* Quote */}
      {timerState === 'idle' && (
        <div className="mt-10 max-w-xs text-center animate-slide-up" style={{ animationDelay: '0.4s' }}>
          <Sparkles size={14} className="text-violet-400/40 mx-auto mb-2" />
          <p className="text-xs text-[var(--color-text-tertiary)] leading-relaxed italic">
            "{randomQuote}"
          </p>
        </div>
      )}
    </div>
  );
}
