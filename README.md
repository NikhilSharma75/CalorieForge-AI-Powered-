# 🔥 CalorieForge

Track calories, weight and workouts, and generate AI-powered diet and workout plans.

- **frontend/** – React 19 + Tailwind (Create React App)
- **backend/** – Node.js, Express 5, MongoDB (Mongoose)

## Quick start

### 1. Backend
```bash
cd backend
cp .env.example .env        # then fill in MONGO_URI, JWT_SECRET and at least one AI key
npm install
npm run dev                 # or: npm start
```
Generate a JWT secret: `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`

The server refuses to start if `MONGO_URI` or `JWT_SECRET` (min. 32 chars) is missing.
Health check: `GET /api/health`.

### 2. Frontend
```bash
cd frontend
cp .env.example .env        # set REACT_APP_API_URL if the API is not on localhost:5000
npm install --legacy-peer-deps
npm start
```

## Configuration

| Variable | Where | Purpose |
|---|---|---|
| `MONGO_URI`, `JWT_SECRET` | backend | required |
| `CLIENT_URL` | backend | comma-separated allowed CORS origins (default `http://localhost:3000`) |
| `APP_TIMEZONE` | backend | timezone for "today / this week" (default `Asia/Kolkata`) |
| `TRUST_PROXY` | backend | set to `1` behind a reverse proxy so rate limiting sees real IPs |
| `GEMINI_API_KEY`, `GROQ_API_KEY`, `OPENROUTER_API_KEY` | backend | AI providers, tried in that order |
| `GEMINI_MODEL`, `GEMINI_FALLBACK_MODEL`, `GROQ_MODEL`, `OPENROUTER_MODEL` | backend | override model names when a provider retires one – no code change needed |
| `REACT_APP_API_URL` | frontend | API base URL |

> Model names change often. Defaults are `gemini-3.6-flash` → `gemini-3.5-flash-lite`,
> `llama-3.3-70b-versatile` and `openrouter/auto`; check each provider's deprecation page and
> override via env if needed.

## Tests
```bash
cd backend  && npm test     # API, validation, AI client, date/timezone helpers (no DB or API keys needed)
cd frontend && npm test     # auth/token helpers
```

## API overview
`/api/auth` (register, login, me, profile, password, account) · `/api/food` · `/api/weight` ·
`/api/workout` · `/api/dashboard` · `/api/progress` · `/api/saved-plans` ·
`/api/ai` (analyze-food, analyze-and-save, suggestions) · `/api/ai/diet` · `/api/ai/workout`

## Security notes
Helmet headers, CORS allow-list, rate limits (auth + AI endpoints), request-body sanitising
(NoSQL operator stripping, control chars, length caps on AI-bound text), JWT pinned to HS256,
ObjectId validation on all `/:id` routes, and passwords hashed with bcrypt.
**Never commit `.env`.** If a `.env` was ever shared or committed, rotate those keys.
