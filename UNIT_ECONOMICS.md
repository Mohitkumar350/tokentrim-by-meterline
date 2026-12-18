# Unit Economics (`UNIT_ECONOMICS.md`)

## Customer Value to Meterline
TokenTrim is a free top-of-funnel lead-generation product for **Meterline**, which sells discounted committed-use LLM API capacity and a smart routing gateway.

**Assumptions for an Average Converted Customer:**
- Target qualified lead (high-savings tier): spends **$8,000/month** baseline on LLM APIs before optimization.
- After direct optimizations (model downgrade, caching, batching), their remaining addressable spend routed through Meterline is **$4,500/month** ($54,000/year).
- Meterline sells committed capacity at a **20% discount** to the customer ($4,500 -> $3,600/month billed to customer, **$43,200/year ACV**).
- Meterline procures wholesale/reserved cluster capacity at ~35% below list and captures a **15% net gross margin** on billed API volume:
  - Monthly gross profit per customer: `$3,600 × 15% = $540/month` (`$6,480/year` gross margin).
- Assuming an average 24-month customer retention (net revenue retention ~100% as AI usage grows offsetting unit price drops):
  - **Customer Lifetime Value (LTV):** `$540/mo × 24 months = $12,960` gross profit per customer (conservative; ignores usage expansion).

## Customer Acquisition Cost (CAC) by GTM Channel
- **Organic Community / Show HN / Newsletter Seeding ($0 ad spend):**
  - Engineering/founder time equivalent: ~$600/month allocated across content & community replies.
  - At 400 monthly calculator runs -> 100 saved reports -> 10 booked calls -> 2.5 closed customers/month:
  - **Blended Organic CAC:** `$600 / 2.5 = $240` (plus ~$40/month in Neon, Render, Resend, and <$5/day Gemini intake costs -> **~$256/customer**).
- **Sales-Assisted Founder Call Cost (for booked calls):**
  - 30-min SE + AE call + follow-up onboarding = ~$150 per booked call. At 25% call-to-close rate, **$600 sales cost per closed customer**.
- **Fully Loaded CAC:** `$256 (marketing/infra) + $600 (sales) = $856 per customer`.
- **LTV : CAC Ratio:** `$12,960 / $856 ≈ 15.1 : 1`, with **CAC payback under 2 months** (`$856 / $540 ≈ 1.6 months`).

## Required Conversion Funnel (Profitability Check)
From **1,000 completed TokenTrim calculations**:
1. **Report Saved (Email Capture):** 25% -> **250 saved reports**
2. **High-Savings Qualified (>$1,000/mo savings):** 28% of saved -> **70 qualified leads**
3. **Call Booked:** 20% of qualified -> **14 booked calls**
4. **Paying Customer:** 25% close rate -> **3.5 paying customers**
- End-to-end report-to-customer rate: `0.35%` (or `1.4%` from saved report).
- Gross profit generated per 1,000 reports: `3.5 × $12,960 LTV = $45,360` against `~$3,100` total acquisition/sales/infra cost.

## Path to $1M ARR in 18 Months
- **Target:** `$1,000,000 ARR` = **`$83,333 MRR`** in gross Meterline revenue (at $3,600 average MRR per customer = **~24 active paying customers**; or in net gross margin terms, ~155 customers at $540/mo margin).
- Taking **$1M Gross Platform ARR (24 customers)** over 18 months:
  1. TokenTrim needs **~7,000 total completed audits** over 18 months (~390 audits/month, scaling from 120/mo in Month 1 to 700/mo by Month 18).
  2. Maintain **>=25% email save rate** (1,750 saved reports) and **>=20% call booking rate** among high-savings leads (~98 booked calls).
  3. Close **25% of booked calls** into 12-month Meterline committed-capacity contracts (~24–25 customers × $43,200 ACV = **$1.04M–$1.08M ARR**), while keeping intake AI costs bounded under $150/month via the $5/day cap.
