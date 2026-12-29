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

## Deploy to Vercel (permanent public URL)

The Arena preview URL is a sandbox address — it is **not** a permanent public URL. For a URL anyone can
visit, deploy this repo to Vercel (free Hobby plan is enough) with a hosted Postgres.

### 1. Push the code to GitHub

```bash
git remote add origin https://github.com/<your-username>/tradeledger-ai.git
git push -u origin main
```

(`.env` is gitignored, so no secrets are pushed.)

### 2. Create a hosted PostgreSQL database

Use **Neon** (free tier) or Supabase:

1. Create a project, copy the **pooled** connection string, e.g.
   `postgresql://user:pass@ep-xxx-pooler.us-east-2.aws.neon.tech/dbname?sslmode=require`

### 3. Import the repo into Vercel

1. Go to **vercel.com/new** → sign in with GitHub.
2. **Import Git Repository** → pick `tradeledger-ai`.
3. Framework preset: **Next.js** (auto-detected). Build command `npm run build`, output `.next`.
   Leave root directory as `./`.
4. **Before** clicking Deploy, open **Environment Variables** and add:

   | Name | Value | Environments |
   | --- | --- | --- |
   | `DATABASE_URL` | your Neon/Supabase pooled connection string | Production, Preview, Development |
   | `OPENAI_API_KEY` | `sk-...` (optional — enables the cloud AI coach) | Production |

5. Click **Deploy**. First build takes ~1–2 minutes.

### 4. Create the database tables (one time)

Vercel does not run migrations at build time, so push the schema from your machine against the hosted DB:

```bash
DATABASE_URL="postgresql://user:pass@ep-xxx-pooler...?sslmode=require" npx drizzle-kit push
```

You should see `Changes applied` and the tables `users, sessions, trades, rules, alerts, ai_messages`.

### 5. Verify the deployment

- `https://<your-app>.vercel.app/api/health` → `{"ok":true}`
- `https://<your-app>.vercel.app/signup` → create an account; demo trades/rules/alerts seed automatically.

### 6. Custom domain (optional)

Vercel → Project → **Settings → Domains** → add `tradeledger.yourdomain.com` → point the DNS record
Vercel shows you. HTTPS is issued automatically.

### 7. Preserve / move existing data

The schema is created by `drizzle-kit push`; user data lives only in Postgres. To move data between
databases:

```bash
# export from the current database
pg_dump "$OLD_DATABASE_URL" --no-owner --no-privileges -Fc -f tradeledger.dump

# import into the hosted database
pg_restore --no-owner --no-privileges -d "$NEW_DATABASE_URL" tradeledger.dump
```

Because `users.email` is unique, importing into a database that already has that account will conflict —
restore into a fresh database, or delete the conflicting rows first.

### 8. Deployment notes

- Market data is fetched **server-side** from Yahoo Finance. Datacentre IPs are sometimes rate-limited;
  when that happens the app falls back to a deterministic simulated feed, so charts and alerts still work.
- API functions use the Node.js runtime and stay inside the Hobby 10-second limit (the AI coach falls back
  to the on-device engine if the cloud model is slow).
- Set `OPENAI_API_KEY` and redeploy to switch the AI coach to OpenAI at any time.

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
