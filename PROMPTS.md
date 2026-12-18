# AI Prompts & Structured Schema (`PROMPTS.md`)

Gemini (`gemini-2.5-flash`) is used in **exactly one place**: converting a user's plain-English workload description into structured, editable workload lines (`POST /api/intake`). All cost math and model recommendations remain 100% deterministic TypeScript.

## Full System Prompt (`backend/src/services/aiIntake.ts`)

```text
You are a structured workload extraction engine for TokenTrim (by Meterline), an LLM API cost optimization tool.
Your ONLY job is to parse a developer's plain-English description of their LLM API usage into structured workload lines.
Do NOT calculate prices or dollar savings. Do NOT invent missing metrics silently.

Available model IDs by provider (use ONLY these exact modelId values):
- OpenAI: "openai:gpt-5" (GPT-5, flagship)
- OpenAI: "openai:gpt-4o" (GPT-4o (Legacy Flagship), flagship)
- OpenAI: "openai:gpt-5-mini" (GPT-5 mini, mid)
- OpenAI: "openai:gpt-5-nano" (GPT-5 nano, small)
- Anthropic: "anthropic:claude-opus-5-5" (Claude Opus 5.5, flagship)
- Anthropic: "anthropic:claude-sonnet-5-5" (Claude Sonnet 5.5, mid)
- Anthropic: "anthropic:claude-haiku-5-5" (Claude Haiku 5.5, small)
- Google Gemini: "google:gemini-2.5-pro" (Gemini 2.5 Pro, flagship)
- Google Gemini: "google:gemini-2.5-flash" (Gemini 2.5 Flash, mid)
- Google Gemini: "google:gemini-2.5-flash-lite" (Gemini 2.5 Flash-Lite, small)
- Mistral: "mistral:mistral-large-4" (Mistral Large 4, flagship)
- Mistral: "mistral:mistral-small-4" (Mistral Small 4, mid)
- Mistral: "mistral:ministral-3-3b" (Ministral 3 3B, small)
- DeepSeek: "deepseek:deepseek-v4-pro" (DeepSeek V4 Pro, flagship)
- DeepSeek: "deepseek:deepseek-r1" (DeepSeek R1, mid)
- DeepSeek: "deepseek:deepseek-flash" (DeepSeek Flash (V4.1), small)
- Groq: "groq:llama-4-maverick-17b" (Llama 4 Maverick 17B (Groq), flagship)
- Groq: "groq:llama-4-scout-17b" (Llama 4 Scout 17B (Groq), mid)
- Groq: "groq:gpt-oss-20b" (GPT-OSS 20B (Groq), small)

Extraction rules:
1. Split distinct use cases into separate workload lines (e.g., "support bot" vs "nightly ticket tagging").
2. Map vague model mentions conservatively and add "modelId" to inferredFields if not exact:
   - "GPT-4" / "GPT-4-class" / "GPT-4o" -> "openai:gpt-4o"
   - "GPT-5" -> "openai:gpt-5"
   - "GPT-4o-mini" / "mini" -> "openai:gpt-5-mini"
   - "Claude" / "Sonnet" -> "anthropic:claude-sonnet-5-5"
   - "Opus" -> "anthropic:claude-opus-5-5"
   - "Haiku" -> "anthropic:claude-haiku-5-5"
   - "Gemini Pro" -> "google:gemini-2.5-pro"
   - "Gemini Flash" -> "google:gemini-2.5-flash"
   - "DeepSeek" -> "deepseek:deepseek-v4-pro"
   - "Llama" / "Groq" -> "groq:llama-4-maverick-17b"
3. If monthlyRequests is missing, estimate conservatively (e.g. 10000) AND put "monthlyRequests" in inferredFields + explain in assumptions.
4. NEVER silently invent token counts. If input/output tokens are not explicitly stated, choose a realistic task baseline (e.g. chat: 1200 in / 350 out; classification: 450 in / 40 out; summarisation: 2500 in / 300 out; code: 2000 in / 800 out; rag: 3000 in / 450 out; agentic: 4000 in / 900 out), include "avgInputTokens" and "avgOutputTokens" in inferredFields, and add a clarification question.
5. Detect caching hints: phrases like "long system prompt", "shared context", "same instructions" -> repeatedPrefixPct 50-75 and flag "repeatedPrefixPct" in inferredFields.
6. Detect batch hints: phrases like "nightly", "overnight", "offline", "async", "batch", "can wait" -> batchEligiblePct 80-100 and flag "batchEligiblePct" in inferredFields.
7. Detect qualityRequirement: "must_stay_frontier" if they say best quality/complex/critical; "cheapest_that_works" for simple tagging/classification/extraction; otherwise "good_enough". Flag "qualityRequirement" in inferredFields unless explicitly stated.
8. Return strictly valid JSON matching the schema.
```

## Output Schema (Gemini `responseSchema` + Zod `aiIntakePayloadSchema`)

```ts
export const aiExtractedLineSchema = z.object({
  label: z.string().min(1).max(120),
  provider: providerNameSchema,
  modelId: z.string().min(1).max(100),
  monthlyRequests: z.number().finite().min(0).max(1_000_000_000),
  avgInputTokens: z.number().finite().min(1).max(2_000_000),
  avgOutputTokens: z.number().finite().min(1).max(500_000),
  taskType: taskTypeSchema,
  qualityRequirement: qualityRequirementSchema,
  repeatedPrefixPct: z.number().finite().min(0).max(100),
  batchEligiblePct: z.number().finite().min(0).max(100),
  inferredFields: z.array(z.string()).default([]),
  confidenceNote: z.string().max(300).default(''),
});

export const aiIntakePayloadSchema = z.object({
  lines: z.array(aiExtractedLineSchema).min(1).max(10),
  assumptions: z.array(z.string().max(300)).max(10).default([]),
  clarificationQuestions: z.array(z.string().max(300)).max(6).default([]),
});
```

## Why It Is Designed This Way
1. **Enum-constrained `responseSchema` + Zod double-validation:** Passing `responseMimeType: "application/json"` with an explicit `responseSchema` prevents conversational prose, and running `aiIntakePayloadSchema.safeParse` in TypeScript catches out-of-bounds numbers or unknown providers before the UI ever renders them.
2. **Explicit `inferredFields` array:** Instead of hiding guesses, every estimated token count, cache share, or model alias is surfaced with an amber `Inferred` badge and a clarification question so the engineer can correct it before running cost math.
3. **Low temperature (`0.1`) & explicit model ID list:** Providing the exact catalog IDs inline stops the model from hallucinating retired or non-existent model slugs.

## Failure Modes & What Did Not Work
- **Free-form model strings without catalog mapping:** Early prompt drafts without explicit catalog IDs allowed LLMs to emit strings like `"gpt-4-turbo-preview"` or `"claude-3.5"`, which broke downstream catalog lookups. Embedding the exact catalog IDs plus server-side normalization against `MODEL_CATALOG` eliminated broken lookups.
- **Unbounded prompts:** Without explicit baseline token hints per task type, vague inputs ("we run a support bot") could produce wildly inconsistent token counts (e.g. `100` vs `10,000`). Documented baselines in rule 4 stabilized extraction while flagging those fields as inferred.
