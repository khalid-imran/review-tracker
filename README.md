# Review Tracker

Daily employee star-rating app. React (Vite + TypeScript) frontend talking directly to Supabase — no custom backend. Deploys to Vercel as a static site.

Add employees, rate them 1–5 stars on 11 criteria each day, and view an averages report (leaderboard, bands, charts) in the same style as the consolidated performance review.

## 1. Supabase setup (one time)

1. Create a free project at [supabase.com](https://supabase.com).
2. Open **SQL Editor → New query**, paste the contents of `supabase/schema.sql`, and run it. This creates the `employees`, `criteria`, and `ratings` tables, enables Row Level Security, and seeds the 11 review criteria.
3. Create your admin login: **Authentication → Users → Add user** → enter your email + password, check **Auto Confirm User**.
4. Block anyone else from registering: **Authentication → Sign In / Providers** → turn **off** "Allow new users to sign up".

## 2. Run locally

```bash
cp .env.example .env   # then fill in the two values
npm install
npm run dev
```

Get the two `.env` values from **Project Settings → API Keys**: the Project URL and the **Publishable key** (`sb_publishable_...`; create one under the API Keys tab if none exists). The legacy `anon` key works too, but the publishable key is Supabase's recommended replacement — same RLS-guarded low privileges, but rotatable without downtime.

## 3. Deploy to Vercel

1. Push this folder to a Git repo (GitHub/GitLab).
2. In Vercel: **Add New → Project** → import the repo. Framework preset: **Vite** (auto-detected).
3. Add the two environment variables (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`) in the project settings.
4. Deploy. `vercel.json` already rewrites all routes to `index.html` so React Router works on refresh.

## Architecture

```
supabase/schema.sql        Database: tables, RLS policies, seed criteria
src/
  lib/                     Cross-cutting: supabase client, dates, errors, criteria api
  components/              Shared UI (Layout, StarRating)
  features/
    auth/                  Session context + login page
    employees/             Employee CRUD (add / edit / archive / delete)
    ratings/               Daily star-rating entry (upserts, one row per employee × criterion × day)
    reports/               Averages report: pure calc functions + charts (lazy-loaded chunk)
```

Key decisions:

- **Security** — RLS on every table; only authenticated users can read/write, so the public `anon` key in the bundle exposes nothing. Sign-ups disabled = only your admin user exists.
- **Data model** — one rating row per employee/criterion/date with a unique constraint; re-rating the same star upserts instead of duplicating. Averages are computed client-side from raw rows (paged past the 1,000-row API cap).
- **Bands** — same thresholds as the shared review: ≥4.5 Outstanding, ≥4 Exceeds, ≥3.5 Strong, ≥3 Meets, ≥2.5 Developing, else Needs Improvement.

## Daily use

1. **Employees** — add your team members once.
2. **Daily Rating** — pick a date (defaults to today), click stars per criterion; every click saves instantly. "Set all" rates all 11 criteria at once; you can backfill past dates.
3. **Report** — pick a preset range (month, season, year) or custom dates; see leaderboard with ranks + bands, criterion heatmap, charts, member profiles, and findings. Use **Print / PDF** to export.
