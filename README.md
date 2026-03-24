# Flowmodoro

A calm, premium deep-work timer. Work until a natural stopping point, then take a break proportional to your focus time.

## Setup

```bash
npm install
npm run dev
```

The app works fully offline with localStorage. No account or backend required.

## Multi-device sync (optional)

To sync sessions across devices, set up a free Supabase project:

### 1. Create a Supabase project

Go to [supabase.com](https://supabase.com) and create a free project.

### 2. Create the database tables

In your Supabase dashboard, go to **SQL Editor → New query** and paste the contents of `supabase-schema.sql`, then click **Run**. This creates the `sessions` and `preferences` tables with row-level security.

### 3. Enable email auth

In Supabase dashboard → **Authentication → Providers**, make sure **Email** is enabled. For personal use, you can disable "Confirm email" under **Authentication → Settings** to skip email verification.

### 4. Add your credentials

Copy `.env.example` to `.env` and fill in your project URL and anon key (found in **Settings → API**):

```
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=eyJ...your-anon-key
```

### 5. Sign in from the app

Restart the dev server. Go to **Settings** and you'll see the sync panel. Create an account or sign in. Your sessions sync automatically.

### How sync works

- **Offline-first**: all data is always saved to localStorage first
- **Background push**: new sessions are pushed to Supabase as they complete
- **Full sync on sign-in**: pulls remote sessions, merges with local (union by ID), pushes everything back
- **Manual sync**: hit the refresh button in Settings to force a sync
- **No data loss**: if Supabase is down, everything stays in localStorage

### Cost

Supabase free tier includes 500 MB database, 50,000 auth users, unlimited API requests. A personal focus timer will never come close to these limits. $0/month.

## Break formula

`breakDuration = focusDuration / 5`

50 min focus → 10 min break. Daily progress resets at midnight EST.

## Keyboard shortcuts

| Key   | Action                 |
|-------|------------------------|
| Space | Start / Pause / Resume |
| Esc   | End session            |
| B     | Take break             |
| S     | Skip break             |
| M     | Toggle audio           |
| 1-4   | Switch tabs            |

## Deploy

Run `npm run build` and deploy the `dist/` folder to Vercel, Netlify, or Cloudflare Pages (all free). If using sync, set the `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` environment variables in your hosting provider's dashboard.

## Tech

React, TypeScript, Vite, Tailwind CSS v4, Recharts, Lucide, Supabase, Web Audio API, YouTube IFrame API.
