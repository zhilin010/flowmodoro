import { useState, useMemo } from 'react';
import { getSessionsInRange, getTodaySessions, type FocusSession } from '../utils/storage';
import { formatDurationHuman } from '../utils/timer';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { Clock, Zap, TrendingUp, Coffee, Inbox } from 'lucide-react';
import StreakHeatmap from './StreakHeatmap';

type Range = '1' | '7' | '30';

function getHourLabel(h: number): string {
  if (h === 0) return '12am';
  if (h < 12) return `${h}am`;
  if (h === 12) return '12pm';
  return `${h - 12}pm`;
}

function buildDailyChart(sessions: FocusSession[], days: number): { label: string; minutes: number }[] {
  const map = new Map<string, number>();
  const now = new Date();
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(d.getDate() - i);
    const key = d.toLocaleDateString('en-CA', { timeZone: 'America/New_York' });
    map.set(key, 0);
  }
  for (const s of sessions) {
    const existing = map.get(s.date) || 0;
    map.set(s.date, existing + Math.round(s.duration / 60));
  }
  return Array.from(map.entries()).map(([date, minutes]) => {
    const d = new Date(date + 'T12:00:00');
    const label = days <= 7
      ? d.toLocaleDateString('en', { weekday: 'short' })
      : d.toLocaleDateString('en', { month: 'short', day: 'numeric' });
    return { label, minutes };
  });
}

function findPeakHour(sessions: FocusSession[]): string {
  if (sessions.length === 0) return '—';
  const hours = new Array(24).fill(0);
  for (const s of sessions) {
    const h = new Date(s.startTime).getHours();
    hours[h] += s.duration;
  }
  const peak = hours.indexOf(Math.max(...hours));
  return getHourLabel(peak);
}

const CustomTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="glass rounded-lg px-3 py-2 text-xs">
      <p className="text-[var(--color-text-secondary)]">{label}</p>
      <p className="font-medium">{payload[0].value} min</p>
    </div>
  );
};

export default function Analytics() {
  const [range, setRange] = useState<Range>('7');

  const sessions = useMemo(() => {
    if (range === '1') return getTodaySessions();
    return getSessionsInRange(Number(range));
  }, [range]);

  const totalFocus = sessions.reduce((s, x) => s + x.duration, 0);
  const avgSession = sessions.length > 0 ? Math.round(totalFocus / sessions.length) : 0;
  const breaksTaken = sessions.filter(s => s.breakTaken).length;
  const breakAdherence = sessions.length > 0 ? Math.round((breaksTaken / sessions.length) * 100) : 0;
  const peakHour = findPeakHour(sessions);

  const chartData = useMemo(() => {
    const days = range === '1' ? 1 : Number(range);
    return buildDailyChart(sessions, days);
  }, [sessions, range]);

  const maxMinutes = Math.max(...chartData.map(d => d.minutes), 1);

  const stats = [
    { icon: Clock, label: 'Total focus', value: formatDurationHuman(totalFocus), color: 'violet' },
    { icon: Zap, label: 'Avg session', value: formatDurationHuman(avgSession), color: 'amber' },
    { icon: TrendingUp, label: 'Peak hour', value: peakHour, color: 'blue' },
    { icon: Coffee, label: 'Break adherence', value: `${breakAdherence}%`, color: 'emerald' },
  ];

  return (
    <div className="max-w-lg mx-auto px-4 py-6 space-y-6 animate-fade-in">
      {/* Range selector */}
      <div className="flex gap-1 p-1 rounded-xl glass" style={{ width: 'fit-content' }}>
        {([['1', 'Today'], ['7', '7 days'], ['30', '30 days']] as [Range, string][]).map(([val, label]) => (
          <button
            key={val}
            onClick={() => setRange(val)}
            className={`px-4 py-1.5 rounded-lg text-xs font-medium transition-all ${
              range === val
                ? 'bg-violet-500/15 text-violet-200 border border-violet-400/20'
                : 'text-[var(--color-text-tertiary)] hover:text-[var(--color-text-secondary)]'
            }`}
            style={range !== val ? { border: '1px solid transparent' } : undefined}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Stats grid */}
      <div className="grid grid-cols-2 gap-3">
        {stats.map(({ icon: Icon, label, value, color }) => (
          <div key={label} className="glass rounded-2xl p-4">
            <div className="flex items-center gap-2 mb-2">
              <div className={`w-7 h-7 rounded-lg flex items-center justify-center bg-${color}-500/10`}>
                <Icon size={14} className={`text-${color}-300`} />
              </div>
            </div>
            <p className="text-lg font-semibold" style={{ fontFamily: 'var(--font-mono)' }}>{value}</p>
            <p className="text-xs text-[var(--color-text-tertiary)] mt-0.5">{label}</p>
          </div>
        ))}
      </div>

      {/* Streak heatmap */}
      <StreakHeatmap />

      {/* Sessions count */}
      <div className="glass rounded-2xl p-4 flex items-center justify-between">
        <div>
          <p className="text-sm font-medium">Completed sessions</p>
          <p className="text-xs text-[var(--color-text-tertiary)] mt-0.5">
            {range === '1' ? 'Today' : `Last ${range} days`}
          </p>
        </div>
        <p className="text-2xl font-semibold" style={{ fontFamily: 'var(--font-mono)' }}>{sessions.length}</p>
      </div>

      {/* Chart */}
      {sessions.length > 0 && range !== '1' ? (
        <div className="glass rounded-2xl p-4">
          <p className="text-xs text-[var(--color-text-tertiary)] uppercase tracking-wider mb-4">Daily Focus (minutes)</p>
          <div style={{ height: 180 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} barCategoryGap="20%">
                <XAxis
                  dataKey="label"
                  tick={{ fill: 'rgba(240,240,245,0.3)', fontSize: 10 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis hide />
                <Tooltip content={<CustomTooltip />} cursor={false} />
                <Bar dataKey="minutes" radius={[4, 4, 0, 0]} maxBarSize={32}>
                  {chartData.map((entry, i) => (
                    <Cell
                      key={i}
                      fill={entry.minutes > 0
                        ? `rgba(167,139,250,${0.2 + (entry.minutes / maxMinutes) * 0.5})`
                        : 'rgba(255,255,255,0.03)'}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      ) : sessions.length === 0 ? (
        <div className="glass rounded-2xl p-8 flex flex-col items-center text-center">
          <Inbox size={32} className="text-[var(--color-text-tertiary)] mb-3" />
          <p className="text-sm text-[var(--color-text-secondary)]">No sessions yet</p>
          <p className="text-xs text-[var(--color-text-tertiary)] mt-1">Complete a focus session to see your stats here.</p>
        </div>
      ) : null}

      {/* Recent sessions list */}
      {sessions.length > 0 && (
        <div>
          <p className="text-xs text-[var(--color-text-tertiary)] uppercase tracking-wider mb-3">Recent Sessions</p>
          <div className="space-y-2">
            {sessions.slice(-10).reverse().map(s => (
              <div key={s.id} className="glass rounded-xl px-4 py-3 flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium" style={{ fontFamily: 'var(--font-mono)' }}>
                    {formatDurationHuman(s.duration)}
                  </p>
                  {s.note && <p className="text-xs text-[var(--color-text-tertiary)] mt-0.5">{s.note}</p>}
                </div>
                <div className="text-right">
                  <p className="text-xs text-[var(--color-text-tertiary)]">
                    {new Date(s.startTime).toLocaleTimeString('en', { hour: 'numeric', minute: '2-digit' })}
                  </p>
                  {s.breakTaken && (
                    <p className="text-[10px] text-emerald-400/60 mt-0.5">
                      {formatDurationHuman(s.breakDuration)} break
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
