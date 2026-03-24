import { useState } from 'react';
import { useSync } from '../contexts/SyncContext';
import { Cloud, CloudOff, LogOut, RefreshCw, Check, AlertCircle, Loader2 } from 'lucide-react';

export default function SyncSettings() {
  const { user, syncStatus, configured, signIn, signUp, signOut, syncNow, lastSynced } = useSync();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isSignUp, setIsSignUp] = useState(false);
  const [loading, setLoading] = useState(false);

  if (!configured) {
    return (
      <div className="glass rounded-2xl p-5">
        <div className="flex items-center gap-2 mb-3">
          <CloudOff size={15} className="text-[var(--color-text-tertiary)]" />
          <p className="text-sm font-medium">Multi-device sync</p>
        </div>
        <p className="text-xs text-[var(--color-text-tertiary)] leading-relaxed">
          To enable sync, add your Supabase credentials to <code className="px-1 py-0.5 rounded bg-white/[0.04] text-[10px]">.env</code>. See README for setup instructions.
        </p>
      </div>
    );
  }

  const handleSubmit = async () => {
    if (!email.trim() || !password.trim()) return;
    setError('');
    setLoading(true);
    const result = isSignUp
      ? await signUp(email.trim(), password)
      : await signIn(email.trim(), password);
    setLoading(false);
    if (result) setError(result);
  };

  if (!user) {
    return (
      <div className="glass rounded-2xl p-5">
        <div className="flex items-center gap-2 mb-4">
          <Cloud size={15} className="text-violet-300" />
          <p className="text-sm font-medium">{isSignUp ? 'Create sync account' : 'Sign in to sync'}</p>
        </div>

        <div className="space-y-2.5">
          <input
            type="email"
            placeholder="Email"
            value={email}
            onChange={e => setEmail(e.target.value)}
            className="w-full px-3 py-2.5 rounded-xl bg-white/[0.04] border border-white/[0.06] text-sm text-[var(--color-text-primary)] placeholder:text-white/15 focus:outline-none focus:border-violet-400/30 transition-colors"
            autoComplete="email"
          />
          <input
            type="password"
            placeholder="Password"
            value={password}
            onChange={e => setPassword(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && handleSubmit()}
            className="w-full px-3 py-2.5 rounded-xl bg-white/[0.04] border border-white/[0.06] text-sm text-[var(--color-text-primary)] placeholder:text-white/15 focus:outline-none focus:border-violet-400/30 transition-colors"
            autoComplete={isSignUp ? 'new-password' : 'current-password'}
          />

          {error && (
            <div className="flex items-center gap-1.5 text-xs text-red-400">
              <AlertCircle size={12} /> {error}
            </div>
          )}

          <button
            onClick={handleSubmit}
            disabled={loading}
            className="w-full py-2.5 rounded-xl accent-button text-sm font-medium flex items-center justify-center gap-2 disabled:opacity-50"
          >
            {loading ? <Loader2 size={14} className="animate-spin" /> : null}
            {isSignUp ? 'Create account' : 'Sign in'}
          </button>

          <button
            onClick={() => { setIsSignUp(!isSignUp); setError(''); }}
            className="w-full text-center text-xs text-[var(--color-text-tertiary)] hover:text-[var(--color-text-secondary)] transition-colors"
          >
            {isSignUp ? 'Already have an account? Sign in' : 'Need an account? Create one'}
          </button>
        </div>
      </div>
    );
  }

  // Signed in state
  const statusIcon = {
    idle: <Cloud size={13} className="text-[var(--color-text-tertiary)]" />,
    syncing: <Loader2 size={13} className="text-violet-300 animate-spin" />,
    synced: <Check size={13} className="text-emerald-400" />,
    error: <AlertCircle size={13} className="text-red-400" />,
    offline: <CloudOff size={13} className="text-[var(--color-text-tertiary)]" />,
  }[syncStatus];

  const statusText = {
    idle: 'Ready',
    syncing: 'Syncing...',
    synced: lastSynced ? `Synced ${new Date(lastSynced).toLocaleTimeString('en', { hour: 'numeric', minute: '2-digit' })}` : 'Synced',
    error: 'Sync failed',
    offline: 'Offline',
  }[syncStatus];

  return (
    <div className="glass rounded-2xl p-5 space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Cloud size={15} className="text-violet-300" />
          <p className="text-sm font-medium">Sync</p>
        </div>
        <div className="flex items-center gap-1.5 text-xs text-[var(--color-text-tertiary)]">
          {statusIcon}
          <span>{statusText}</span>
        </div>
      </div>

      <div className="flex items-center justify-between text-xs">
        <span className="text-[var(--color-text-tertiary)] truncate max-w-[180px]">{user.email}</span>
        <div className="flex gap-1.5">
          <button
            onClick={syncNow}
            disabled={syncStatus === 'syncing'}
            className="p-1.5 rounded-lg glass-button disabled:opacity-40"
            aria-label="Sync now"
          >
            <RefreshCw size={12} className={syncStatus === 'syncing' ? 'animate-spin' : ''} />
          </button>
          <button
            onClick={signOut}
            className="p-1.5 rounded-lg glass-button"
            aria-label="Sign out"
          >
            <LogOut size={12} />
          </button>
        </div>
      </div>
    </div>
  );
}
