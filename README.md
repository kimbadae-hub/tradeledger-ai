# TradeLedger AI

Trading journal, P&L analytics, MT5 bridge, live charts, daily price alerts and an AI trade-documentation coach.
Next.js (App Router) + PostgreSQL (Drizzle ORM) + Tailwind CSS.

## 1. Prerequisites

- Node.js 20+ (developed on 22)
- A PostgreSQL database

## 2. Configure the database

`.env` in the project root:

```bash
DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:5432/app_db
```

Create the database if it does not exist:

```bash
createdb app_db        # or: psql -c "create database app_db;"
```

## 3. Install dependencies

```bash
npm install
```

## 4. Create the tables

```bash
npx drizzle-kit push
```

This creates `users`, `sessions`, `trades`, `rules`, `alerts` and `ai_messages`.

## 5. Launch

Development (hot reload):

```bash
npm run dev
# → http://localhost:3000
```

Production:

```bash
npm run build
npm run start
# → http://localhost:3000
```

Health check: `GET /api/health` → `{ "ok": true }`

## 6. First run

1. Open `/signup` and create a free account with any email + password (8+ characters).
2. Demo rules, 38 sample trades and 3 live price alerts are seeded automatically so every screen has data.
3. Sign out / sign in again any time from the sidebar.

## Optional: cloud AI coach

The AI coach works out of the box with an on-device parsing engine. To use OpenAI instead, add to `.env`:

```bash
OPENAI_API_KEY=sk-...
OPENAI_MODEL=gpt-4o-mini   # optional
```

Restart the server after changing `.env`.

## Optional: MetaTrader 5 link

1. Go to **Settings → MT5 bridge**.
2. Enter your MT5 login, broker server and **investor (read-only) password**.
3. Copy your bridge token (`tl_…`) and the Python bridge script.
4. On the machine running MT5: `pip install MetaTrader5 requests`, paste your token into the script, run it.
   It streams closed deals to `POST /api/mt5/sync` every 60 seconds and they appear in the journal tagged `mt5`.
5. "Test bridge sync" on the settings page verifies the pipeline end to end.

## Useful commands

| Command | Purpose |
| --- | --- |
| `npm run dev` | Dev server with hot reload |
| `npm run build` | Production build |
| `npm run start` | Serve the production build |
| `npm run typecheck` | `tsc --noEmit` |
| `npx drizzle-kit push` | Apply schema changes |
| `psql $DATABASE_URL -c "\dt"` | List tables |

## Notes

- Market data comes from the public Yahoo Finance chart endpoint; if it is unreachable the app falls back to a deterministic simulated feed so charts and alerts always render.
- MT5 credentials are stored server-side and only used for read-only history sync. The app never places orders.
- This is a journaling/analytics tool, not financial advice.
