# HealthyRoutine Planner

**Student:** Sanjith Sastry · **ID:** 2102508644 · **Theme:** Daily routine consistency planner

A full-stack MERN web app for coordinating **sleep, hydration, movement and breaks** against **goals the user chooses**. It shows personal historical trends and consistency measurements — it never gives medical advice, diagnoses or universal targets.

## Problem statement
People building healthier routines find it hard to coordinate sleep, hydration, breaks and movement goals. HealthyRoutine Planner is a flexible routine tracker with personal targets.

**Differentiating feature:** trends are always shown against *self-selected* goals, with no medical claims.

## Features
- Landing page, registration, login/logout, JWT (httpOnly cookie) auth, bcrypt hashing, protected routes
- Dashboard: greeting, date, daily completion %, 4 tracker cards, progress ring, weekly chart, recent activity, quick-add, progress-based motivational messages
- Sleep (bedtime/wake → duration), Hydration (quick-add + custom), Movement (activity, minutes, optional steps), Breaks (work/study session + break length, configurable reminders)
- Goals: custom daily/weekly targets per category, edit/delete/pause, per-goal progress
- Analytics: daily/weekly/monthly, Recharts charts, actual vs target, category performance, consistency %, previous-period comparison, 8-week / 6-month history
- History & calendar: monthly calendar, per-day completed/incomplete goals, category + date filters, search, CSV export
- Settings: profile, password, default personal goals, quick-add amounts, streak threshold, dark/light theme, reminders, browser notifications (permission requested only on click)
- Streak counter, goal-completion celebration, loading skeletons, toasts, empty states, delete confirmations, responsive/mobile navigation, graceful API error handling

## Technology stack
React 19, Vite, React Router, Tailwind CSS v4, Axios, Recharts, Lucide · Node.js, Express 5 · MongoDB + Mongoose · JWT, bcrypt, zod validation, helmet, CORS, rate-limiting.

## Folder structure
```
HealthyRoutine-Planner/
  backend/
    config/ (env, db)   controllers/   middleware/ (auth, validate, error, requireDb)
    models/ (User, Goal, DailyLog, Reminder)   routes/   services/ (analytics, logs)
    validators/   utils/   tests/api.test.js   app.js   server.js
  frontend/
    src/ components/ (ui, forms, charts, layout)  pages/  layouts/  services/
         hooks/  context/  utils/  assets/
  Dockerfile  docker-compose.yml  render.yaml  README.md
```

## Installation
Requires Node 18+ and MongoDB (local or Atlas).
```bash
npm run install:all
cp backend/.env.example backend/.env      # then edit values
```

### MongoDB setup
- **Local:** install MongoDB Community, run `mongod`, keep `MONGODB_URI=mongodb://127.0.0.1:27017/healthyroutine`.
- **Docker:** `docker run -d -p 27017:27017 mongo:7`
- **Atlas:** create a free cluster, add a database user, allow your IP, copy the `mongodb+srv://…` string into `MONGODB_URI`.
Collections and indexes are created automatically.

### Environment variables (`backend/.env`)
| Variable | Purpose |
|---|---|
| `MONGODB_URI` | MongoDB connection string |
| `JWT_SECRET` | ≥16 random chars (required) |
| `JWT_EXPIRES_IN` | token lifetime, default `7d` |
| `CLIENT_URL` | comma-separated allowed origins (CORS) |
| `COOKIE_SAMESITE` | `lax` (same site) or `none` (cross-domain, HTTPS only) |
| `SERVE_CLIENT` | `true` to serve `frontend/dist` from Express |
| `PORT`, `NODE_ENV`, `AUTH_RATE_LIMIT` | server options |

Frontend (`frontend/.env`, optional): `VITE_API_URL` only if the API is on another origin.

## Run
```bash
npm run dev:backend     # API on http://localhost:5000
npm run dev:frontend    # app on http://localhost:5173 (proxies /api)
```
Production (single service): `npm run build`, set `SERVE_CLIENT=true NODE_ENV=production`, then `npm start`.

Tests (need a running MongoDB): `npm test` — 13 integration tests covering auth, validation, CRUD, data isolation, analytics math, CSV.

## Deployment
- **Render + Atlas (recommended):** push to GitHub → Render "New Blueprint" (uses `render.yaml`) → set `MONGODB_URI` and `CLIENT_URL`.
- **Docker:** `JWT_SECRET=$(openssl rand -hex 32) docker compose up --build` → http://localhost:5000
- Split hosting (static frontend + API): set `VITE_API_URL`, `CLIENT_URL`, `COOKIE_SAMESITE=none`, and widen CSP `connect-src` in `backend/app.js`.

## REST API
All JSON. Errors: `{ "message": "...", "errors": [{ "field", "message" }] }`. Auth is via the `hr_token` httpOnly cookie or `Authorization: Bearer <token>`. Cookie-authenticated writes must send `X-Requested-With: XMLHttpRequest`. Clients should send `X-Client-Date: YYYY-MM-DD` (local date) so "today" and streaks match their timezone.

| Method | Path | Description |
|---|---|---|
| POST | `/api/auth/register` | `{name,email,password}` → `201 {user,token}` (409 duplicate) |
| POST | `/api/auth/login` | `{email,password}` → `{user,token}` (401 invalid) |
| POST | `/api/auth/logout` | clear session |
| GET | `/api/auth/me` | current user |
| PUT | `/api/auth/me` | update name/email/bio/preferences/defaults |
| PUT | `/api/auth/password` | `{currentPassword,newPassword}` |
| GET/POST | `/api/goals` | list / create `{title,category,dailyTarget,weeklyTarget?,startDate?,note?}` |
| PUT/DELETE | `/api/goals/:id` | update / delete |
| GET | `/api/logs` | filters: `category,from,to,q,page,limit,sort` |
| GET/PUT/DELETE | `/api/logs/:id` | read / update / delete |
| POST | `/api/logs` | body by category (below) → `{data, progress:{newlyCompleted}}` |
| GET | `/api/analytics/summary` | `range=day\|week\|month\|last7\|last30&date=` |
| GET | `/api/analytics/weekly` | `date, weeks` – week + history |
| GET | `/api/analytics/monthly` | `month=YYYY-MM, months` – month + history |
| GET/POST | `/api/reminders` | list / create |
| PUT/DELETE | `/api/reminders/:id` | update / delete |
| GET | `/api/export/csv` | `from,to,category` → CSV download |
| GET | `/api/health` | liveness + DB status |

Log bodies (`category` + `date` + optional `note`):
- `sleep`: `bedtime "HH:mm"`, `wakeTime "HH:mm"` (duration computed server-side)
- `hydration`: `amount` ml (1–5000)
- `movement`: `activity`, `duration` min, `steps?`
- `break`: `sessionType work|study`, `sessionMinutes`, `breakMinutes`

## How analytics are calculated
For each day, every active goal (that started on/before that day) scores `min(1, logged/dailyTarget)`. **Daily completion** is the mean of those scores; a day is *complete* when it reaches the user's streak threshold (default 100%). **Consistency** = complete days ÷ days with goals. **Streak** = consecutive complete days (today doesn't break it until the day ends). Paused goals are excluded entirely; deleted goals no longer count.

## Security notes
bcrypt (12 rounds), httpOnly SameSite cookie + CSRF header check, helmet CSP, rate-limited auth, zod validation on every route, per-user query scoping on every data access, CSV formula-injection escaping. Only the theme preference is kept in localStorage.

## Limitations
Reminders/notifications fire only while the app is open in a browser tab. Goal changes apply to the whole history of a goal (no per-day target versioning). Single timezone per request via `X-Client-Date`.

> HealthyRoutine Planner is a personal routine-consistency tool, not a medical application.
