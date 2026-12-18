# Automated Tests (`TESTS.md`)

All automated tests run via **Vitest** and **Supertest** inside `backend/`.

## How to Run
From the repository root:
```bash
npm run build --workspace=shared
npm test
```

## Test Inventory (19 Automated Tests)

### 1. `backend/src/__tests__/costEngine.test.ts` (8 tests)
Covers deterministic math, lever ordering, and boundary edge cases:
1. **Exact deterministic baseline calculation:** Verifies `(requests × inputTokens × inputPrice + requests × outputTokens × outputPrice) / 1,000,000` on `GPT-4o`.
2. **Anti-double-counting proof across all 5 sequential levers:** Proves `C0 >= C1 >= C2 >= C3 >= C4 >= C5`, caching and batch run strictly on the downgraded model's remaining spend, routing is `$0` when already on a `small` model, and sum of levers matches total savings.
3. **`must_stay_frontier` enforcement:** Verifies mid/small models are never recommended for downgrade when frontier quality is required, while routing models easy-query offload.
4. **Zero-requests edge case:** Ensures `monthlyRequests: 0` yields `$0` spend, `$0` savings, and `low` tier without `NaN`.
5. **Unavailable model pricing error:** Verifies `ModelPricingUnavailableError` is thrown when pricing is `null` (`groq:llama-3-3-70b-enterprise`).
6. **Zero caching & zero batch percentages:** Confirms `0%` repeated prefix and `0%` batch eligibility yield exactly `$0` caching and batch savings.
7. **Very large enterprise workload:** Tests 50M requests/month (`>$1M/mo` baseline) without overflow, verifying annual scaling (`×12`) and `high` experience tier.
8. **Experience tier boundaries:** Validates `high` (`>= $1,000/mo`), `moderate` (`$50–$999.99/mo`), and `low` (`< $50/mo`).

### 2. `backend/src/__tests__/aiIntake.test.ts` (4 tests)
Covers Gemini structured JSON validation, error handling, and spending caps:
1. **Valid structured JSON & inferred field markers:** Verifies `validateAiIntakeJson` parses multi-line output and preserves `inferredFields` and `clarificationQuestions`.
2. **Malformed JSON & schema rejection:** Ensures invalid JSON syntax and out-of-bounds/unknown-provider payloads are rejected.
3. **Timeout graceful fallback:** Simulates a slow Gemini call exceeding `timeoutMs` and verifies clean `source: 'fallback'` response.
4. **Hard $5/day AI budget enforcement:** Simulates `$5.00` daily usage and confirms subsequent calls are blocked before hitting the Gemini SDK (`called === false`), returning a clean manual fallback.

### 3. `backend/src/__tests__/api.test.ts` (7 tests)
Supertest & service integration tests against the Express app:
1. **`GET /api/health`:** Verifies 200 status and `$5.00` AI daily budget telemetry.
2. **`GET /api/models`:** Verifies >= 6 providers and flagship, mid, and smallest models for every provider.
3. **`POST /api/calculate` (valid):** Returns deterministic savings and top-3 model options.
4. **`POST /api/calculate` (invalid):** Rejects negative requests with HTTP `400 VALIDATION_ERROR`.
5. **`POST /api/intake`:** Enforces `2,000`-character limit (`400`) and falls back gracefully when `GEMINI_API_KEY` is absent.
6. **`POST /api/reports`:** Rejects malformed email addresses with HTTP `400 VALIDATION_ERROR` before database writes.
7. **`renderOgImagePng`:** Verifies dynamic 1200×630 Open Graph PNG generation returns a valid PNG binary (`89504e47` header).
