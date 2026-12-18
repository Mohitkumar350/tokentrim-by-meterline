# Product Metrics (`METRICS.md`)

TokenTrim is a periodic cost-audit and lead-generation tool—engineering teams run an audit a few times a year (after a spike in API spend or before a quarterly budget review). Optimizing for Daily Active Users (DAU) would measure the wrong behavior.

## North Star Metric
**Qualified High-Savings Reports Saved per Week (`QSR/week`)** — defined as completed cost calculations with **> $1,000/month in identified savings** where the user enters their email to save/share the report.

**Why this metric:** It directly connects genuine user value (the user received an actionable, trustworthy audit large enough to matter) with Meterline's business outcome (capturing a high-intent engineering lead who is an immediate candidate for committed-capacity pricing and routing).

## 3 Input Metrics That Drive the North Star
1. **Calculator Completion Rate (`% of /calculator visitors who click Calculate`):** Measures whether the Plain-English Intake and multi-line form reduce friction enough for visitors to finish entering token volumes.
2. **Post-Result Save Rate (`% of /results views that submit email`):** Measures trust in the deterministic numbers—if recommendations feel fabricated or confusing, engineers bounce without giving their email.
3. **Public Report Share & Re-entry Rate (`clicks on /report/:id -> /calculator`):** Measures the organic viral growth loop when engineers paste their anonymized report card into Slack, X, or architecture reviews.

## What We Would Instrument First
Before adding complex funnels, instrument **4 core server + client events** with zero PII in analytics payloads:
1. `intake_parsed` (properties: `source: gemini | fallback`, `line_count`, `latency_ms`)
2. `calculation_completed` (properties: `line_count`, `experience_tier: high | moderate | low`, `direct_savings_bucket`)
3. `report_saved` (properties: `experience_tier`, `wants_meterline_call`, `wants_price_alerts`)
4. `public_report_viewed` (properties: `public_id`, `referrer_domain`)

## Decision Threshold: When We Would Change Direction
If after **200 completed calculations** (`calculation_completed`), our **Post-Result Save Rate on High-Savings reports is below 10%** (fewer than 1 in 10 engineers with >$1,000/mo in savings bother saving the report), we would pivot the product UX immediately. That number would signal either a trust gap in our model-tier recommendations (requiring live prompt spot-checks or OpenAI/Anthropic CSV usage import before email capture) or weak value in the static report artifact compared to an interactive migration checklist.
