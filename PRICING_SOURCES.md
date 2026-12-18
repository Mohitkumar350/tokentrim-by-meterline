# Pricing Sources

All prices in TokenTrim (`shared/src/models.ts`) are denominated in USD per 1 million tokens and were verified against official provider documentation on **2026-12-18**. Models without published public self-serve rates are explicitly marked `unavailable` (`null`) rather than estimated.

## OpenAI
- GPT-5 (`gpt-5`): input $1.25 / output $10.00 per 1M tokens — https://platform.openai.com/docs/pricing — checked 2026-12-18
- Prompt caching (GPT-5): write $1.25 / read $0.13 per 1M tokens — https://platform.openai.com/docs/pricing — checked 2026-12-18
- Batch API (GPT-5): 50% discount on input and output — https://platform.openai.com/docs/pricing — checked 2026-12-18
- GPT-4o (`gpt-4o`): input $2.50 / output $10.00 per 1M tokens — https://platform.openai.com/docs/pricing — checked 2026-12-18
- Prompt caching (GPT-4o): write $2.50 / read $1.25 per 1M tokens — https://platform.openai.com/docs/pricing — checked 2026-12-18
- Batch API (GPT-4o): 50% discount on input and output — https://platform.openai.com/docs/pricing — checked 2026-12-18
- GPT-5 mini (`gpt-5-mini`): input $0.25 / output $2.00 per 1M tokens — https://platform.openai.com/docs/pricing — checked 2026-12-18
- Prompt caching (GPT-5 mini): write $0.25 / read $0.03 per 1M tokens — https://platform.openai.com/docs/pricing — checked 2026-12-18
- Batch API (GPT-5 mini): 50% discount — https://platform.openai.com/docs/pricing — checked 2026-12-18
- GPT-5 nano (`gpt-5-nano`): input $0.05 / output $0.40 per 1M tokens — https://platform.openai.com/docs/pricing — checked 2026-12-18
- Prompt caching (GPT-5 nano): write $0.05 / read $0.01 per 1M tokens — https://platform.openai.com/docs/pricing — checked 2026-12-18
- Batch API (GPT-5 nano): 50% discount — https://platform.openai.com/docs/pricing — checked 2026-12-18

## Anthropic
- Claude Opus 5.5 (`claude-opus-5-5`): input $4.00 / output $20.00 per 1M tokens — https://www.anthropic.com/pricing — checked 2026-12-18
- Prompt caching (Opus 5.5, 5-min TTL): write $5.00 / read $0.20 per 1M tokens — https://www.anthropic.com/pricing — checked 2026-12-18
- Message Batch API (Opus 5.5): 50% discount — https://www.anthropic.com/pricing — checked 2026-12-18
- Claude Sonnet 5.5 (`claude-sonnet-5-5`): input $2.00 / output $10.00 per 1M tokens — https://www.anthropic.com/pricing — checked 2026-12-18
- Prompt caching (Sonnet 5.5, 5-min TTL): write $2.50 / read $0.10 per 1M tokens — https://www.anthropic.com/pricing — checked 2026-12-18
- Message Batch API (Sonnet 5.5): 50% discount — https://www.anthropic.com/pricing — checked 2026-12-18
- Claude Haiku 5.5 (`claude-haiku-5-5`, <=100K prompt tier): input $0.10 / output $0.50 per 1M tokens — https://www.anthropic.com/pricing — checked 2026-12-18
- Prompt caching (Haiku 5.5, <=100K, 5-min TTL): write $0.125 / read $0.01 per 1M tokens — https://www.anthropic.com/pricing — checked 2026-12-18
- Message Batch API (Haiku 5.5): 50% discount — https://www.anthropic.com/pricing — checked 2026-12-18

## Google Gemini
- Gemini 2.5 Pro (`gemini-2.5-pro`, <=200K context tier): input $1.25 / output $10.00 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-18
- Context caching (Gemini 2.5 Pro): write $1.25 / read $0.125 per 1M tokens (hourly storage billed separately) — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-18
- Batch API (Gemini 2.5 Pro): 50% discount — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-18
- Gemini 2.5 Flash (`gemini-2.5-flash`): input $0.30 / output $2.50 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-18
- Context caching (Gemini 2.5 Flash): write $0.30 / read $0.03 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-18
- Batch API (Gemini 2.5 Flash): 50% discount — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-18
- Gemini 2.5 Flash-Lite (`gemini-2.5-flash-lite`): input $0.10 / output $0.40 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-18
- Context caching (Gemini 2.5 Flash-Lite): write $0.10 / read $0.01 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-18
- Batch API (Gemini 2.5 Flash-Lite): 50% discount — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-18

## Mistral
- Mistral Large 4 (`mistral-large-latest`): input $0.70 / output $2.10 per 1M tokens — https://mistral.ai/pricing — checked 2026-12-18
- Prompt caching (Mistral Large 4): write $0.70 / read $0.07 per 1M tokens — https://mistral.ai/pricing — checked 2026-12-18
- Batch API (Mistral Large 4): 50% discount — https://mistral.ai/pricing — checked 2026-12-18
- Mistral Small 4 (`mistral-small-latest`): input $0.15 / output $0.60 per 1M tokens — https://mistral.ai/pricing — checked 2026-12-18
- Prompt caching (Mistral Small 4): unavailable (not separately published) — https://mistral.ai/pricing — checked 2026-12-18
- Batch API (Mistral Small 4): 50% discount — https://mistral.ai/pricing — checked 2026-12-18
- Ministral 3 3B (`ministral-3b-latest`): input $0.10 / output $0.10 per 1M tokens — https://mistral.ai/pricing — checked 2026-12-18
- Prompt caching (Ministral 3 3B): unavailable — https://mistral.ai/pricing — checked 2026-12-18
- Batch API (Ministral 3 3B): 50% discount — https://mistral.ai/pricing — checked 2026-12-18

## DeepSeek
- DeepSeek V4 Pro (`deepseek-v4-pro`, Peak list rate): input $1.32 / output $3.96 per 1M tokens (Off-Peak UTC is 50% lower at $0.66 / $1.98) — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-18
- Prompt caching (DeepSeek V4 Pro, Peak): write $1.32 / read $0.044 per 1M tokens — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-18
- Batch API (DeepSeek V4 Pro): unavailable (DeepSeek uses time-of-day Off-Peak discounts instead of a Batch API) — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-18
- DeepSeek R1 (`deepseek-reasoner`): input $0.55 / output $2.19 per 1M tokens — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-18
- Prompt caching / Batch API (DeepSeek R1): unavailable — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-18
- DeepSeek Flash (`deepseek-flash`, Peak list rate): input $0.30 / output $1.20 per 1M tokens (Off-Peak UTC is $0.15 / $0.60) — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-18
- Prompt caching (DeepSeek Flash, Peak): write $0.30 / read $0.006 per 1M tokens — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-18

## Groq (Hosted Open-Weight Models)
- Llama 4 Maverick 17B (`meta-llama/llama-4-maverick-17b-128e-instruct`): input $0.20 / output $0.60 per 1M tokens — https://groq.com/pricing — checked 2026-12-18
- Prompt caching (Llama 4 Maverick): unavailable — https://groq.com/pricing — checked 2026-12-18
- Batch API (Llama 4 Maverick): 50% discount — https://groq.com/pricing — checked 2026-12-18
- Llama 4 Scout 17B (`meta-llama/llama-4-scout-17b-16e-instruct`): input $0.11 / output $0.34 per 1M tokens — https://groq.com/pricing — checked 2026-12-18
- Prompt caching (Llama 4 Scout): unavailable — https://groq.com/pricing — checked 2026-12-18
- Batch API (Llama 4 Scout): 50% discount — https://groq.com/pricing — checked 2026-12-18
- GPT-OSS 20B (`openai/gpt-oss-20b`): input $0.075 / output $0.30 per 1M tokens — https://groq.com/pricing — checked 2026-12-18
- Prompt caching (GPT-OSS 20B): write $0.075 / read $0.0375 per 1M tokens — https://groq.com/pricing — checked 2026-12-18
- Batch API (GPT-OSS 20B): 50% discount (does not stack with prompt caching) — https://groq.com/pricing — checked 2026-12-18
- Llama 3.3 70B Versatile (`llama-3.3-70b-versatile`): input unavailable / output unavailable (Enterprise / Contact Sales tier on Groq self-serve as of Dec 2026) — https://groq.com/pricing — checked 2026-12-18
