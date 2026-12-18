# TokenTrim by Meterline — LLM Cost Optimizer

**TokenTrim** is a free, zero-login LLM API cost optimization tool built for engineering leads and founders whose monthly AI bills have outgrown their launch-day model choices. Users describe their workloads in plain English or via a multi-line calculator, receive a deterministic cost audit across model tiering, prompt caching, batch pricing, and smart routing, and can save an anonymized shareable report with dynamic Open Graph previews.

- **Deployed URL:** *Pending deployment (Vercel frontend + Render backend + Neon Postgres)*
- **Demo Video & Screenshots:** *To be added after staging/production deployment (3+ screenshots + walkthrough video link)*

---

## Quick Start

### 1. Prerequisites
- Node.js `>= 20` (tested on `v26.13.1`)
- npm `>= 10`
- PostgreSQL / Neon database URL (required only for saving/sharing reports)
- Google Gemini API key (optional — manual calculator works without it)
- Resend API key (optional — reports still save to DB if omitted)

### 2. Install & Configure
```bash
npm install
cp .env.example backend/.env
# Fill in DATABASE_URL, GEMINI_API_KEY, RESEND_API_KEY as needed
```

### 3. Build Shared Package & Generate Prisma Client
```bash
npm run build --workspace=shared
npm run prisma:generate --workspace=backend
# When DATABASE_URL is configured:
npm run prisma:push --workspace=backend
```

### 4. Run Locally
```bash
# Start both backend (:4000) and frontend (:5173)
npm run dev
```

### 5. Run Checks & Tests
```bash
npm run typecheck
npm run lint
npm test
```

### 6. Production Deployment
- **Database (Neon):** Create a Neon PostgreSQL project, copy the pooled connection string to `DATABASE_URL`, and run `npm run prisma:push --workspace=backend`.
- **Backend (Render):** Deploy as a Web Service from repo root with:
  - Build command: `npm install && npm run build --workspace=shared && npm run prisma:generate --workspace=backend && npm run build --workspace=backend`
  - Start command: `npm run start --workspace=backend`
  - Env vars: `NODE_ENV=production`, `DATABASE_URL`, `GEMINI_API_KEY`, `RESEND_API_KEY`, `RESEND_FROM_EMAIL`, `FRONTEND_URL`, `PUBLIC_API_URL`, `AI_DAILY_BUDGET_USD=5.00`
- **Frontend (Vercel):** Deploy from `frontend/` (or set Root Directory to `frontend` with build override `cd .. && npm run build --workspace=shared && npm run build --workspace=frontend`) and set `VITE_API_URL` to your Render backend URL.

---

## Environment Variables

| Variable | Side | Purpose |
| :--- | :--- | :--- |
| `PORT` | Backend | Express port (default `4000`) |
| `FRONTEND_URL` | Backend | Allowed CORS origin & report link base URL |
| `PUBLIC_API_URL` | Backend | Base URL used in OG image & share metadata tags |
| `DATABASE_URL` | Backend | Neon PostgreSQL connection string |
| `GEMINI_API_KEY` | Backend | Google Gemini API key for Plain-English Intake |
| `GEMINI_MODEL` | Backend | Gemini model ID (default `gemini-2.5-flash`) |
| `AI_DAILY_BUDGET_USD` | Backend | Hard daily spending cap (default `5.00`) |
| `RESEND_API_KEY` | Backend | Resend API key for report emails |
| `RESEND_FROM_EMAIL` | Backend | Verified sender address in Resend |
| `VITE_API_URL` | Frontend | Public backend API base URL (no secrets!) |

---

## Decisions (5 Key Trade-Offs)

1. **Sequential lever pipeline instead of additive/multiplicative percentages:** Applying `downgrade -> caching -> batch -> routing -> committed capacity` in strict order guarantees zero double-counting (for example, caching savings are computed on the cheaper recommended model's prices, not the legacy model's prices). The trade-off is slightly lower headline savings numbers, which earns engineering trust.
2. **Gemini strictly isolated to Plain-English Intake (`@tokentrim/shared` owns all math):** Using an LLM to estimate costs introduces arithmetic hallucinations and price drift. Restricting Gemini to structured JSON extraction (with `inferredFields` badges and full manual fallback) keeps cost calculations 100% deterministic and testable.
3. **Separate `shared` workspace package instead of duplicating types:** Sharing Zod schemas, `MODEL_CATALOG`, and `calculatePortfolioCost` across backend and frontend prevents client/server validation drift, at the minor cost of building `shared` before `backend` and `frontend`.
4. **Conservative Peak pricing for DeepSeek & explicit `unavailable` flags on Groq Enterprise models:** Rather than guessing unverified rates or assuming 100% Off-Peak traffic, we used DeepSeek's Peak rate card and marked `Llama 3.3 70B` on Groq as price-unavailable (`null`), preferring honesty over inflated catalog coverage.
5. **Server-rendered PNG Open Graph cards (`@resvg/resvg-js`) + `/share` HTML meta endpoint:** Many social platforms (notably X/Twitter and Slack) ignore client-side React meta updates and reject raw SVG `og:image` files. Rendering a real 1200×630 PNG and serving crawler-friendly HTML metadata from `/api/reports/:publicId/share` makes rich link previews work reliably without moving the entire frontend to SSR.
