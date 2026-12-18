import { GoogleGenAI, Type } from '@google/genai';
import {
  MODEL_CATALOG,
  aiIntakePayloadSchema,
  getModelById,
  type ExtractedWorkloadLine,
  type IntakeExtractionResponse,
  type ProviderName,
} from '@tokentrim/shared';
import { env } from '../config/env.js';
import { canAffordAiRequest, recordAiUsage } from './aiBudget.js';

export const INTAKE_SYSTEM_PROMPT = `You are a structured workload extraction engine for TokenTrim (by Meterline), an LLM API cost optimization tool.
Your ONLY job is to parse a developer's plain-English description of their LLM API usage into structured workload lines.
Do NOT calculate prices or dollar savings. Do NOT invent missing metrics silently.

Available model IDs by provider (use ONLY these exact modelId values):
${MODEL_CATALOG.filter((m) => m.inputPricePer1M !== null)
  .map((m) => `- ${m.provider}: "${m.id}" (${m.modelName}, ${m.catalogTier})`)
  .join('\n')}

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
8. Return strictly valid JSON matching the schema.`;

const GEMINI_RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    lines: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          label: { type: Type.STRING },
          provider: {
            type: Type.STRING,
            enum: ['OpenAI', 'Anthropic', 'Google Gemini', 'Mistral', 'DeepSeek', 'Groq'],
          },
          modelId: { type: Type.STRING },
          monthlyRequests: { type: Type.NUMBER },
          avgInputTokens: { type: Type.NUMBER },
          avgOutputTokens: { type: Type.NUMBER },
          taskType: {
            type: Type.STRING,
            enum: ['chat', 'classification', 'summarisation', 'code', 'rag', 'agentic'],
          },
          qualityRequirement: {
            type: Type.STRING,
            enum: ['must_stay_frontier', 'good_enough', 'cheapest_that_works'],
          },
          repeatedPrefixPct: { type: Type.NUMBER },
          batchEligiblePct: { type: Type.NUMBER },
          inferredFields: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          confidenceNote: { type: Type.STRING },
        },
        required: [
          'label',
          'provider',
          'modelId',
          'monthlyRequests',
          'avgInputTokens',
          'avgOutputTokens',
          'taskType',
          'qualityRequirement',
          'repeatedPrefixPct',
          'batchEligiblePct',
          'inferredFields',
          'confidenceNote',
        ],
      },
    },
    assumptions: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
    clarificationQuestions: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
  },
  required: ['lines', 'assumptions', 'clarificationQuestions'],
};

const FALLBACK_DEFAULT_MODEL_BY_PROVIDER: Record<ProviderName, string> = {
  OpenAI: 'openai:gpt-5',
  Anthropic: 'anthropic:claude-sonnet-5-5',
  'Google Gemini': 'google:gemini-2.5-pro',
  Mistral: 'mistral:mistral-large-4',
  DeepSeek: 'deepseek:deepseek-v4-pro',
  Groq: 'groq:llama-4-maverick-17b',
};

export function validateAiIntakeJson(rawJsonText: string): {
  lines: ExtractedWorkloadLine[];
  assumptions: string[];
  clarificationQuestions: string[];
} {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJsonText);
  } catch {
    throw new Error('AI returned malformed JSON.');
  }

  const result = aiIntakePayloadSchema.safeParse(parsed);
  if (!result.success) {
    throw new Error(`AI output failed schema validation: ${result.error.issues[0]?.message ?? 'invalid payload'}`);
  }

  const normalizedLines: ExtractedWorkloadLine[] = result.data.lines.map((line) => {
    const spec = getModelById(line.modelId);
    const inferred = new Set(line.inferredFields);
    let modelId = line.modelId;
    let provider = line.provider;

    if (!spec || spec.inputPricePer1M === null) {
      modelId = FALLBACK_DEFAULT_MODEL_BY_PROVIDER[line.provider];
      inferred.add('modelId');
    } else {
      provider = spec.provider;
    }

    return {
      ...line,
      provider,
      modelId,
      inferredFields: Array.from(inferred),
    };
  });

  return {
    lines: normalizedLines,
    assumptions: result.data.assumptions,
    clarificationQuestions: result.data.clarificationQuestions,
  };
}

export interface ExtractWorkloadDeps {
  callGemini?: (description: string) => Promise<{
    text: string;
    promptTokens: number;
    outputTokens: number;
  }>;
  apiKey?: string;
  timeoutMs?: number;
  dailyBudgetUsd?: number;
}

async function defaultCallGemini(
  description: string,
  apiKey: string,
): Promise<{ text: string; promptTokens: number; outputTokens: number }> {
  const ai = new GoogleGenAI({ apiKey });
  const response = await ai.models.generateContent({
    model: env.GEMINI_MODEL,
    contents: `${INTAKE_SYSTEM_PROMPT}\n\nUser workload description:\n"""\n${description}\n"""`,
    config: {
      temperature: 0.1,
      responseMimeType: 'application/json',
      responseSchema: GEMINI_RESPONSE_SCHEMA,
    },
  });

  const text = response.text ?? '';
  const promptTokens = response.usageMetadata?.promptTokenCount ?? Math.ceil(description.length / 3) + 600;
  const outputTokens = response.usageMetadata?.candidatesTokenCount ?? Math.ceil(text.length / 4);
  return { text, promptTokens, outputTokens };
}

export async function extractWorkloadFromPlainEnglish(
  description: string,
  deps: ExtractWorkloadDeps = {},
): Promise<IntakeExtractionResponse> {
  const apiKey = deps.apiKey ?? env.GEMINI_API_KEY;
  const timeoutMs = deps.timeoutMs ?? env.AI_REQUEST_TIMEOUT_MS;

  if (!deps.callGemini && (!apiKey || apiKey.trim().length === 0)) {
    return {
      lines: [],
      assumptions: [],
      clarificationQuestions: [],
      source: 'fallback',
      fallbackReason:
        'AI intake is not configured (missing GEMINI_API_KEY). Please enter your workload lines manually below.',
    };
  }

  const budgetCheck = await canAffordAiRequest(undefined, deps.dailyBudgetUsd);
  if (!budgetCheck.allowed) {
    return {
      lines: [],
      assumptions: [],
      clarificationQuestions: [],
      source: 'fallback',
      fallbackReason: `Daily AI intake safety budget ($${budgetCheck.budgetUsd.toFixed(2)}/day) has been reached. Please use the manual workload form below.`,
    };
  }

  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const callFn =
      deps.callGemini ?? ((desc: string) => defaultCallGemini(desc, apiKey));

    const timeoutPromise = new Promise<never>((_, reject) => {
      timer = setTimeout(() => {
        reject(new Error(`AI intake timed out after ${timeoutMs}ms.`));
      }, timeoutMs);
    });

    const response = await Promise.race([callFn(description), timeoutPromise]);
    await recordAiUsage(response.promptTokens, response.outputTokens);

    const validated = validateAiIntakeJson(response.text);
    return {
      ...validated,
      source: 'gemini',
    };
  } catch (err) {
    return {
      lines: [],
      assumptions: [],
      clarificationQuestions: [],
      source: 'fallback',
      fallbackReason:
        err instanceof Error
          ? `${err.message} Switched to manual workload entry.`
          : 'AI intake failed unexpectedly. Switched to manual workload entry.',
    };
  } finally {
    if (timer) clearTimeout(timer);
  }
}
