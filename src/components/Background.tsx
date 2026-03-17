import { useApp } from '../contexts/AppContext';

export default function Background() {
  const { state } = useApp();
  const isFocusing = state.timerState === 'focusing';
  const isBreak = state.timerState === 'break';

  return (
    <div className="fixed inset-0 overflow-hidden pointer-events-none" aria-hidden="true">
      {/* Primary orb */}
      <div
        className="absolute rounded-full"
        style={{
          width: 500,
          height: 500,
          top: '15%',
          left: '50%',
          transform: 'translateX(-50%)',
          background: isFocusing
            ? 'radial-gradient(circle, rgba(139,92,246,0.12) 0%, transparent 70%)'
            : isBreak
            ? 'radial-gradient(circle, rgba(52,211,153,0.1) 0%, transparent 70%)'
            : 'radial-gradient(circle, rgba(99,102,241,0.08) 0%, transparent 70%)',
          filter: 'blur(60px)',
          transition: 'background 2s ease',
          animation: 'pulse-soft 6s ease-in-out infinite',
        }}
      />
      {/* Secondary orb */}
      <div
        className="absolute rounded-full"
        style={{
          width: 300,
          height: 300,
          bottom: '20%',
          right: '10%',
          background: 'radial-gradient(circle, rgba(167,139,250,0.06) 0%, transparent 70%)',
          filter: 'blur(50px)',
          animation: 'pulse-soft 8s ease-in-out infinite 2s',
        }}
      />
      {/* Tertiary orb */}
      <div
        className="absolute rounded-full"
        style={{
          width: 200,
          height: 200,
          top: '60%',
          left: '5%',
          background: 'radial-gradient(circle, rgba(99,102,241,0.05) 0%, transparent 70%)',
          filter: 'blur(40px)',
          animation: 'pulse-soft 7s ease-in-out infinite 4s',
        }}
      />
    </div>
  );
}
