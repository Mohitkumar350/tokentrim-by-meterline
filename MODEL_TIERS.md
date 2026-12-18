# Model Quality Tiers & Defensibility

TokenTrim maps every model into explicit quality tiers (`frontier`, `mid`, `small`) **per task type** rather than assigning a single global label. When a user selects `Must stay frontier`, only `frontier` models for that specific task are eligible.

## Primary Benchmark & Documentation Sources
1. **Artificial Analysis LLM Leaderboard (Intelligence Index, Coding, Speed)** — https://artificialanalysis.ai
2. **OpenAI Model Documentation & Benchmarks** — https://platform.openai.com/docs/models
3. **Anthropic Claude Model Overview & SWE-bench Evaluations** — https://www.anthropic.com/claude
4. **Google Gemini Model Capabilities & Long-Context Benchmarks** — https://ai.google.dev/gemini-api/docs/models
5. **Mistral AI Model Documentation** — https://docs.mistral.ai/getting-started/models/models_overview/
6. **DeepSeek API Model Documentation** — https://api-docs.deepseek.com
7. **Groq Supported Models Documentation** — https://console.groq.com/docs/models

---

## Quality Tiers by Task Type

### 1. Chat / Conversational AI (`chat`)
- **Frontier:** `GPT-5`, `Claude Opus 5.5`, `Gemini 2.5 Pro`, `Mistral Large 4`, `DeepSeek V4 Pro`
- **Mid:** `GPT-4o`, `GPT-5 mini`, `Claude Sonnet 5.5`, `DeepSeek R1`, `Mistral Small 4`, `Llama 4 Maverick 17B`
- **Small:** `GPT-5 nano`, `Claude Haiku 5.5`, `Gemini 2.5 Flash-Lite`, `Ministral 3 3B`, `DeepSeek Flash`, `Llama 4 Scout 17B`, `GPT-OSS 20B`

### 2. Classification & Extraction (`classification`)
- **Frontier:** `GPT-5`, `Claude Opus 5.5`, `Gemini 2.5 Pro`, `Mistral Large 4`, `DeepSeek V4 Pro`
- **Mid:** `GPT-4o`, `GPT-5 mini`, `Claude Sonnet 5.5`, `Gemini 2.5 Flash`, `Mistral Small 4`, `DeepSeek Flash`, `Llama 4 Maverick 17B`
- **Small:** `GPT-5 nano`, `Claude Haiku 5.5`, `Gemini 2.5 Flash-Lite`, `Ministral 3 3B`, `Llama 4 Scout 17B`, `GPT-OSS 20B`

### 3. Summarisation (`summarisation`)
- **Frontier:** `GPT-5`, `Claude Opus 5.5`, `Gemini 2.5 Pro`, `Mistral Large 4`, `DeepSeek V4 Pro`
- **Mid:** `GPT-4o`, `GPT-5 mini`, `Claude Sonnet 5.5`, `Gemini 2.5 Flash`, `Mistral Small 4`, `DeepSeek R1`, `DeepSeek Flash`, `Llama 4 Maverick 17B`
- **Small:** `GPT-5 nano`, `Claude Haiku 5.5`, `Gemini 2.5 Flash-Lite`, `Ministral 3 3B`, `Llama 4 Scout 17B`, `GPT-OSS 20B`

### 4. Code Generation (`code`)
- **Frontier:** `GPT-5`, `Claude Opus 5.5`, `Claude Sonnet 5.5`, `Gemini 2.5 Pro`, `DeepSeek V4 Pro`
- **Mid:** `GPT-4o`, `GPT-5 mini`, `Gemini 2.5 Flash`, `Mistral Large 4`, `DeepSeek R1`, `Llama 4 Maverick 17B`
- **Small:** `Claude Haiku 5.5`, `Mistral Small 4`, `DeepSeek Flash`
- *Excluded from `code`:* `GPT-5 nano`, `Gemini 2.5 Flash-Lite`, `Ministral 3 3B`, `Llama 4 Scout 17B`, `GPT-OSS 20B` (too small for reliable multi-file code synthesis).

### 5. RAG / Q&A (`rag`)
- **Frontier:** `GPT-5`, `Claude Opus 5.5`, `Gemini 2.5 Pro`, `Mistral Large 4`, `DeepSeek V4 Pro`
- **Mid:** `GPT-4o`, `GPT-5 mini`, `Claude Sonnet 5.5`, `Gemini 2.5 Flash`, `Mistral Small 4`, `DeepSeek R1`, `Llama 4 Maverick 17B`
- **Small:** `GPT-5 nano`, `Claude Haiku 5.5`, `Gemini 2.5 Flash-Lite`, `DeepSeek Flash`, `Llama 4 Scout 17B`

### 6. Agentic / Multi-step Tool Use (`agentic`)
- **Frontier:** `GPT-5`, `Claude Opus 5.5`, `Gemini 2.5 Pro`, `DeepSeek V4 Pro`
- **Mid:** `GPT-4o`, `GPT-5 mini`, `Claude Sonnet 5.5`, `Gemini 2.5 Flash`, `Mistral Large 4`, `DeepSeek R1`
- **Small:** *None* — small models are intentionally excluded from `agentic` downgrades because multi-step tool-calling errors compound across turns.

---

## Where Engineering Judgment Was Applied

1. **Separating `GPT-4o` from current `frontier`:** Even though `GPT-4o` launched as a frontier model, by late 2026 `GPT-5`, `Claude Opus 5.5`, and `Gemini 2.5 Pro` hold the frontier Intelligence Index tier—and `GPT-5` ($1.25/$10.00) is actually cheaper on input than `GPT-4o` ($2.50/$10.00). Placing `GPT-4o` in `mid` ensures teams stuck on legacy GPT-4-class endpoints get accurate upgrade/downgrade paths.
2. **Promoting `Claude Sonnet 5.5` to `frontier` for `code` only:** Across SWE-bench and developer coding evals, Anthropic's Sonnet line matches flagship coding quality at half the price of Opus ($2/$10 vs $4/$20), while keeping it in `mid` for general `agentic` planning where Opus leads.
3. **Keeping `Mistral Large 4` in `mid` for `code` and `agentic`:** Mistral Large 4's low price ($0.70/$2.10) would otherwise cause the optimizer to recommend it for frontier multi-step coding agents; capping its `code` and `agentic` tier at `mid` avoids recommending a cheaper model that underperforms on complex tool chains.
4. **Excluding tiny models from `agentic` and `code`:** Models like `Ministral 3 3B` and `GPT-5 nano` are great for classification and short summaries, but recommending them as full replacements for agentic workflows breaks user trust.
5. **Conservative DeepSeek Peak pricing:** DeepSeek bills 2x during Peak UTC hours (01:00–04:00 & 06:00–10:00 UTC weekdays) and 50% off during Off-Peak. TokenTrim uses the Peak rate as the list price so global daytime teams are never surprised by under-estimated bills.
