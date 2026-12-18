# Build Log (`BUILD_LOG.md`)

## Day 1 — 2026-12-18
**Hours worked:** Pending developer entry (initial application scaffold & core implementation generated)
**Shipped today:**
- Monorepo setup (`shared`, `backend`, `frontend`) with TypeScript, ESLint, Vite, Tailwind CSS, Express, Prisma, and GitHub Actions CI.
- Verified 20-model pricing & task-tier catalog across 6 providers (`OpenAI`, `Anthropic`, `Google Gemini`, `Mistral`, `DeepSeek`, `Groq`) in `shared/src/models.ts`.
- Deterministic 5-step cost engine (`shared/src/costEngine.ts`) preventing double-counting across model downgrade, prompt caching, batch processing, routing, and Meterline's assumed 20% committed capacity discount.
- Backend REST API (`/api/health`, `/api/models`, `/api/calculate`, `/api/intake`, `/api/reports`, `/api/reports/:id/og-image.png`, `/api/reports/:id/share`) with Gemini structured JSON intake, Zod validation, 12s timeout, manual fallback, rate limiting, and $5/day AI spend guard.
- Frontend 6-page SaaS UI (Landing, Calculator with `localStorage` persistence, Results Dashboard with Recharts & 3 savings tiers, Public Report, Privacy, Terms).
- Automated Vitest + Supertest suite (18 tests) and initial project documentation.
**Learned:** Separating `@tokentrim/shared` keeps Zod schemas, pricing models, and deterministic cost math identical across frontend validation, API execution, and unit tests.
**Stuck on:** Needs live `DATABASE_URL` (Neon), `GEMINI_API_KEY`, `RESEND_API_KEY`, Vercel/Render deployment, and 3 real user interviews to complete production rollout.
**Tomorrow:** Configure external credentials, push Prisma schema to Neon, test live AI intake & Resend email delivery, and conduct the first customer interview.

## Day 2 — YYYY-MM-DD (Planned / Not Yet Worked)
**Hours worked:** 0
**Shipped today:** Planned — Connect Neon PostgreSQL, Google Gemini API key, and Resend API key; verify end-to-end report persistence and email delivery in staging.
**Learned:** [To be completed after Day 2 work]
**Stuck on:** [To be completed after Day 2 work]
**Tomorrow:** [To be completed after Day 2 work]

## Day 3 — YYYY-MM-DD (Planned / Not Yet Worked)
**Hours worked:** 0
**Shipped today:** Planned — Deploy frontend to Vercel and backend to Render; run mobile Lighthouse audits and fix any performance/accessibility gaps.
**Learned:** [To be completed after Day 3 work]
**Stuck on:** [To be completed after Day 3 work]
**Tomorrow:** [To be completed after Day 3 work]

## Day 4 — YYYY-MM-DD (Planned / Not Yet Worked)
**Hours worked:** 0
**Shipped today:** Planned — Conduct 3 real 10–15 minute customer conversations with developers/founders paying for LLM APIs and document notes in `CUSTOMER_CONVERSATIONS.md`.
**Learned:** [To be completed after Day 4 work]
**Stuck on:** [To be completed after Day 4 work]
**Tomorrow:** [To be completed after Day 4 work]

## Day 5 — YYYY-MM-DD (Planned / Not Yet Worked)
**Hours worked:** 0
**Shipped today:** Planned — Apply product/UI improvements uncovered during customer interviews; test Open Graph image rendering in X/Slack/LinkedIn card validators.
**Learned:** [To be completed after Day 5 work]
**Stuck on:** [To be completed after Day 5 work]
**Tomorrow:** [To be completed after Day 5 work]

## Day 6 — YYYY-MM-DD (Planned / Not Yet Worked)
**Hours worked:** 0
**Shipped today:** Planned — Record demo video, capture 3+ production screenshots, complete `RETRO.md` honestly, and verify green CI on `main` before final submission.
**Learned:** [To be completed after Day 6 work]
**Stuck on:** [To be completed after Day 6 work]
**Tomorrow:** Final submission review.
