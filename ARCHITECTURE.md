# System Architecture

## Overview Diagram

```mermaid
flowchart LR
    U[Visitor Browser<br/>React 19 + Vite + Tailwind] -->|localStorage draft| U
    U -->|POST /api/intake| API[Express REST API<br/>Node.js + TypeScript]
    U -->|POST /api/calculate| API
    U -->|POST /api/reports| API
    U -->|GET /api/reports/:id| API

    API -->|Zod + $5/day cap + 12s timeout| GEM[Google Gemini 2.5 Flash]
    API -->|Pure deterministic math| ENG[Cost Engine<br/>@tokentrim/shared]
    API -->|Prisma ORM| DB[(Neon PostgreSQL)]
    API -->|Transactional link email| RES[Resend API]
    API -->|Dynamic 1200x630 PNG| OG[Resvg OG Renderer]
```

## Data Flow: Plain-English Input to Public Report
1. **Plain-English Intake (Optional):** The user types a workload description (<= 2,000 chars). The frontend posts to `POST /api/intake`. The backend enforces per-IP rate limiting (10 req / 15 min), checks the hard `$5.00/day` Gemini spending guard, invokes Gemini 2.5 Flash with a 12-second timeout and structured JSON schema, validates the output with Zod, and returns editable draft lines with `inferredFields` marked. On timeout, invalid JSON, missing key, or budget exhaustion, it returns a graceful `fallback` response so the manual form works uninterrupted.
2. **Workload Editing & Persistence:** Draft lines persist across browser reloads in `localStorage`.
3. **Deterministic Calculation:** Submitting the form sends validated lines to `POST /api/calculate`. The shared deterministic engine executes in 5 strict sequential steps (Baseline -> Model Downgrade -> Prompt Caching -> Batch API -> Intelligent Routing -> Meterline 20% Committed Capacity) without double-counting.
4. **Results & Lead Capture:** The dashboard renders headline spend/savings, experience-tiered messaging (`high` >$1k, `moderate` $50–$1k, `low` <$50), a Recharts lever chart, and top-3 model comparison tables. Only after seeing results can the user submit their email to `POST /api/reports`.
5. **Storage, Email & Public Sharing:** The backend re-calculates results deterministically on the server, upserts the `Lead` by normalized email, persists a `Report` with a `publicId`, sends the report URL via Resend, and exposes `GET /api/reports/:publicId`, `GET /api/reports/:publicId/og-image.png`, and `GET /api/reports/:publicId/share` with all PII (`email`, `companyName`, `jobRole`, internal IDs) stripped.

## Stack Justification
- **React 19 + TypeScript + Vite + Tailwind CSS:** Fast local builds, strict end-to-end types shared with the backend via `@tokentrim/shared`, zero runtime CSS-in-JS overhead for strong mobile Lighthouse scores, and clean deployability to Vercel.
- **Node.js + Express + Zod:** Minimal, predictable REST API layer with first-class TypeScript support, straightforward rate-limiting (`express-rate-limit`), and fast Supertest integration testing.
- **PostgreSQL (Neon) + Prisma ORM:** Serverless Postgres with strict relational schema, safe parameterized queries, and explicit `select` projections to guarantee PII never leaks into public endpoints.
- **Google Gemini (`@google/genai`):** Supports native `responseSchema` structured JSON output at very low cost (`gemini-2.5-flash` at $0.30/1M input tokens), keeping the $5/day safety budget viable for thousands of requests.

## Bounding LLM Cost & Latency
- **Cost Cap (`aiBudget.ts`):** Every Gemini call records `promptTokenCount` and `candidatesTokenCount` in the `DailyAiUsage` table (plus an in-memory instance guard) at official Gemini 2.5 Flash rates. Before any call runs, a pre-flight check verifies `dailySpend + $0.01 <= $5.00`. Once hit, `/api/intake` returns a clean fallback directing users to the manual form.
- **Latency & Abuse Bounds:** Input length is capped at 2,000 characters, IP rate limiting restricts `/api/intake` to 10 requests per 15 minutes, and `Promise.race` aborts slow calls after 12 seconds.

## Scaling to 10,000 Reports per Day
At 10,000 reports/day (~7 req/min average, ~30 req/min peak):
1. **Cache OG Images on a CDN / Object Store:** Move `/og-image.png` rendering to pre-generated PNGs cached in Cloudflare R2 / S3 or behind `Cache-Control: immutable` on a CDN edge so repeated social crawler hits never re-run `@resvg/resvg-js`.
2. **Redis-backed Rate Limiting & AI Budget Counter:** Replace single-instance in-memory rate-limit and budget fallback state with Upstash Redis so horizontal Render replicas share exact IP limits and daily AI spend counters atomically.
3. **Async Email Queue:** Move Resend email dispatch onto a lightweight job queue (e.g., BullMQ or Inngest) with retries so `POST /api/reports` returns in <50ms regardless of third-party email latency.
4. **Read Replicas / Connection Pooling:** Enable Neon's built-in PgBouncer pooler for Prisma connections under burst traffic.
