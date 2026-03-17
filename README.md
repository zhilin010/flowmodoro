<<<<<<< HEAD
# Flowmodoro

A calm, premium deep-work timer. Work until a natural stopping point, then take a break proportional to your focus time.

## How it works

1. **Start a focus session** — no fixed timer, just flow
2. **End when ready** — stop at a natural stopping point
3. **Proportional break** — break = focus time / 5 (e.g. 50 min → 10 min break)
4. **Get notified** when your break ends
5. **Track your rhythm** — daily/weekly/monthly analytics

## Setup

```bash
npm install
npm run dev
```

## Build

```bash
npm run build
```

## Keyboard shortcuts

| Key   | Action                 |
|-------|------------------------|
| Space | Start / Pause / Resume |
| Esc   | End session            |
| B     | Take break             |
| S     | Skip break             |
| M     | Toggle audio           |
| 1-4   | Switch tabs            |

## Tech

React + TypeScript, Vite, Tailwind CSS v4, Recharts, Lucide icons, Web Audio API, YouTube IFrame embed.

## Break formula

`breakDuration = focusDuration / 5`

Implemented in `src/utils/timer.ts`.
=======
# flowmodoro
>>>>>>> 891c16b1abad8fb358ce8e1eb4ab15fd95693669
