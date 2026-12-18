# Go-To-Market Plan (`GTM.md`)

## Exact Target User
**Head of Engineering or Staff/Principal AI Engineer at a Seed-to-Series B B2B SaaS company (15–120 employees)** shipping AI-powered workflows in production (support copilots, document extraction, internal RAG, or code assistants) with $3,000–$35,000/month in LLM API spend.

## The Trigger Moment
They just received the monthly OpenAI or Anthropic invoice showing a 40–80% month-over-month jump right after expanding an AI feature from beta to all customers—or their CFO/CEO asked in a finance sync, *"Why is our gross margin dropping on the AI tier?"* Immediately after that meeting, they search queries like `"reduce OpenAI API bill without hurting quality"`, `"LLM prompt caching vs batch savings calculator"`, or `"cheaper alternative to Claude Opus for classification"`.

## Where They Spend Time Online
1. **Hacker News** (`news.ycombinator.com` — "Show HN" threads on LLM inference cost and routing benchmarks).
2. **Latent Space Discord & Newsletter** (Swyx / AI Engineering community channels focused on production evals and inference economics).
3. **r/LocalLLaMA & r/MachineLearning** (threads comparing DeepSeek, Llama 4 on Groq, and closed frontier APIs).
4. **Pragmatic Engineer & TLDR AI newsletters**, plus curated X/Twitter lists following AI infra engineers (e.g., Artificial Analysis, Simon Willison, Hamel Husain).

## First 100 Users in 30 Days ($0 Paid Budget)
- **Days 1–7 (Direct Engineer Outreach & Seeding, ~25 users):** Share TokenTrim in 3–4 niche engineering Slack/Discord communities (Latent Space, MLOps Community, YC/startup founder groups) framed as a transparent, open-math audit tool—asking engineers to sanity-check the tiering assumptions.
- **Days 8–15 ("Show HN" + Interactive Tear-Downs, ~45 users):** Publish a data-backed post titled *"Show HN: Why your 200k classification calls shouldn't pay frontier chat rates (deterministic LLM cost audit)"*, paired with 3 shareable public TokenTrim report links analyzing common architectures (Support Bot, RAG Pipeline, Nightly Extraction).
- **Days 16–30 (Benchmark & Pricing-Drop Loops, ~30 users):** Post weekly side-by-side "Model Price Drop" threads on X and LinkedIn whenever a major provider updates rates, linking directly to a pre-filled TokenTrim comparison. Every saved report includes a clean public OG card designed to be pasted into internal `#eng-infra` Slack channels, generating viral internal word-of-mouth.

## Meterline's Unfair Distribution Channel
**Provider Billing & Gateway Telemetry Benchmarking:** Because Meterline operates a routing gateway and sells committed-use capacity, Meterline can publish an anonymized quarterly *"State of Production LLM Waste"* benchmark derived from real aggregate routing traffic—and automatically embed a one-click **"Test Your Invoice Against Our Benchmark"** TokenTrim widget inside developer billing docs and partner SDK READMEs. No standalone spreadsheet calculator has live routing distribution data to pair with committed capacity discounts.

## What Good Week-1 Numbers Look Like
- **120+ unique calculator completions** (users reaching `/results`)
- **30+ saved reports** (~25% email capture rate after viewing results)
- **12+ shared public report links opened** (viral K-factor signal in engineering Slack/X)
- **5+ qualified high-savings leads** (>$1,000/mo savings) requesting a Meterline committed-capacity call.
