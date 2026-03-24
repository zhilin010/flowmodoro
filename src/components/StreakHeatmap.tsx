import { useMemo } from 'react';
import { getSessions, type FocusSession } from '../utils/storage';
import { formatDurationHuman } from '../utils/timer';
import { Flame } from 'lucide-react';

const WEEKS_TO_SHOW = 16; // ~4 months
const DAYS = WEEKS_TO_SHOW * 7;
const DAY_LABELS = ['', 'Mon', '', 'Wed', '', 'Fri', ''];

function getESTDateString(date: Date): string {
  return date.toLocaleDateString('en-CA', { timeZone: 'America/New_York' });
}

function buildHeatmapData(sessions: FocusSession[]) {
  // Map date string → total seconds
  const map = new Map<string, number>();
  for (const s of sessions) {
    map.set(s.date, (map.get(s.date) || 0) + s.duration);
  }

  // Build grid from DAYS ago to today (EST)
  const today = new Date();
  const cells: { date: string; minutes: number; level: number }[] = [];

  for (let i = DAYS - 1; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    const dateStr = getESTDateString(d);
    const totalSec = map.get(dateStr) || 0;
    const minutes = Math.round(totalSec / 60);
    cells.push({ date: dateStr, minutes, level: 0 });
  }

  // Calculate intensity levels (0-4)
  const maxMinutes = Math.max(...cells.map(c => c.minutes), 1);
  for (const cell of cells) {
    if (cell.minutes === 0) cell.level = 0;
    else if (cell.minutes < maxMinutes * 0.25) cell.level = 1;
    else if (cell.minutes < maxMinutes * 0.5) cell.level = 2;
    else if (cell.minutes < maxMinutes * 0.75) cell.level = 3;
    else cell.level = 4;
  }

  return cells;
}

function calculateStreak(sessions: FocusSession[]): number {
  const dates = new Set(sessions.map(s => s.date));
  let streak = 0;
  const today = new Date();

  for (let i = 0; i < 365; i++) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    const dateStr = getESTDateString(d);
    if (dates.has(dateStr)) {
      streak++;
    } else if (i > 0) {
      // Allow "today" to be missing (day isn't over yet)
      break;
    }
  }
  return streak;
}

const LEVEL_COLORS = [
  'rgba(255,255,255,0.03)',    // 0 — no activity
  'rgba(167,139,250,0.15)',    // 1 — light
  'rgba(167,139,250,0.30)',    // 2 — medium
  'rgba(167,139,250,0.50)',    // 3 — strong
  'rgba(167,139,250,0.75)',    // 4 — max
];

export default function StreakHeatmap() {
  const sessions = useMemo(() => getSessions(), []);
  const cells = useMemo(() => buildHeatmapData(sessions), [sessions]);
  const streak = useMemo(() => calculateStreak(sessions), [sessions]);

  // Arrange into columns (weeks), each with 7 rows (days)
  const weeks: typeof cells[] = [];
  for (let i = 0; i < cells.length; i += 7) {
    weeks.push(cells.slice(i, i + 7));
  }

  // Month labels
  const monthLabels: { label: string; col: number }[] = [];
  let lastMonth = '';
  weeks.forEach((week, wi) => {
    if (week.length > 0) {
      const d = new Date(week[0].date + 'T12:00:00');
      const m = d.toLocaleDateString('en', { month: 'short' });
      if (m !== lastMonth) {
        monthLabels.push({ label: m, col: wi });
        lastMonth = m;
      }
    }
  });

  const totalDaysActive = cells.filter(c => c.minutes > 0).length;
  const totalMinutes = cells.reduce((s, c) => s + c.minutes, 0);

  return (
    <div className="glass rounded-2xl p-4 space-y-3">
      {/* Header */}
      <div className="flex items-center justify-between">
        <p className="text-xs text-[var(--color-text-tertiary)] uppercase tracking-wider">Focus Streak</p>
        <div className="flex items-center gap-1.5">
          <Flame size={13} className={streak > 0 ? 'text-amber-400' : 'text-[var(--color-text-tertiary)]'} />
          <span className="text-sm font-semibold" style={{ fontFamily: 'var(--font-mono)' }}>
            {streak} {streak === 1 ? 'day' : 'days'}
          </span>
        </div>
      </div>

      {/* Heatmap grid */}
      <div className="overflow-x-auto -mx-1 px-1">
        <div className="inline-flex flex-col gap-0.5" style={{ minWidth: 'max-content' }}>
          {/* Month labels */}
          <div className="flex gap-0.5 ml-7 mb-1">
            {monthLabels.map((m, i) => (
              <span
                key={i}
                className="text-[9px] text-[var(--color-text-tertiary)]"
                style={{
                  position: 'relative',
                  left: m.col * 13,
                  ...(i > 0 ? { marginLeft: -((monthLabels[i - 1]?.col || 0) * 13 + 20) } : {}),
                }}
              >
                {m.label}
              </span>
            ))}
          </div>

          {/* Grid rows */}
          {[0, 1, 2, 3, 4, 5, 6].map(dayIndex => (
            <div key={dayIndex} className="flex items-center gap-0.5">
              <span className="w-6 text-[9px] text-[var(--color-text-tertiary)] text-right pr-1">
                {DAY_LABELS[dayIndex]}
              </span>
              {weeks.map((week, wi) => {
                const cell = week[dayIndex];
                if (!cell) return <div key={wi} className="w-[11px] h-[11px]" />;
                return (
                  <div
                    key={wi}
                    className="w-[11px] h-[11px] rounded-[2px] transition-colors"
                    style={{ background: LEVEL_COLORS[cell.level] }}
                    title={`${cell.date}: ${cell.minutes > 0 ? formatDurationHuman(cell.minutes * 60) : 'No activity'}`}
                  />
                );
              })}
            </div>
          ))}
        </div>
      </div>

      {/* Legend and summary */}
      <div className="flex items-center justify-between pt-1">
        <p className="text-[10px] text-[var(--color-text-tertiary)]">
          {totalDaysActive} active days · {formatDurationHuman(totalMinutes * 60)} total
        </p>
        <div className="flex items-center gap-1">
          <span className="text-[9px] text-[var(--color-text-tertiary)]">Less</span>
          {LEVEL_COLORS.map((color, i) => (
            <div key={i} className="w-[9px] h-[9px] rounded-[2px]" style={{ background: color }} />
          ))}
          <span className="text-[9px] text-[var(--color-text-tertiary)]">More</span>
        </div>
      </div>
    </div>
  );
}
