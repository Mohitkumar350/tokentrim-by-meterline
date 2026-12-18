import { beforeEach, describe, expect, it } from 'vitest';
import {
  extractWorkloadFromPlainEnglish,
  validateAiIntakeJson,
} from '../services/aiIntake.js';
import {
  recordAiUsage,
  resetMemoryBudgetForTests,
} from '../services/aiBudget.js';

describe('AI Intake Validation & Safety Controls', () => {
  beforeEach(() => {
    resetMemoryBudgetForTests();
  });

  it('validates well-formed AI structured JSON output and preserves inferred field markers', () => {
    const validJson = JSON.stringify({
      lines: [
        {
          label: 'Customer Support Bot',
          provider: 'OpenAI',
          modelId: 'openai:gpt-4o',
          monthlyRequests: 40000,
          avgInputTokens: 1200,
          avgOutputTokens: 350,
          taskType: 'chat',
          qualityRequirement: 'good_enough',
          repeatedPrefixPct: 60,
          batchEligiblePct: 0,
          inferredFields: ['avgInputTokens', 'avgOutputTokens', 'repeatedPrefixPct'],
          confidenceNote: 'Token counts and system prompt share were inferred from standard support chat baselines.',
        },
        {
          label: 'Nightly Ticket Tagging',
          provider: 'OpenAI',
          modelId: 'openai:gpt-4o',
          monthlyRequests: 200000,
          avgInputTokens: 450,
          avgOutputTokens: 40,
          taskType: 'classification',
          qualityRequirement: 'cheapest_that_works',
          repeatedPrefixPct: 20,
          batchEligiblePct: 100,
          inferredFields: ['modelId', 'avgInputTokens', 'avgOutputTokens'],
          confidenceNote: 'Nightly job assumed 100% batch-eligible.',
        },
      ],
      assumptions: ['Assumed 1,200 input tokens for support conversations including system prompt.'],
      clarificationQuestions: ['Roughly how many tokens is your support system prompt?'],
    });

    const parsed = validateAiIntakeJson(validJson);
    expect(parsed.lines).toHaveLength(2);
    expect(parsed.lines[0].inferredFields).toContain('avgInputTokens');
    expect(parsed.lines[1].batchEligiblePct).toBe(100);
    expect(parsed.clarificationQuestions).toHaveLength(1);
  });

  it('rejects malformed JSON and schema-violating AI responses', () => {
    expect(() => validateAiIntakeJson('{not-valid-json')).toThrow('malformed JSON');

    const invalidSchemaJson = JSON.stringify({
      lines: [
        {
          label: 'Broken Line',
          provider: 'UnknownVendor',
          modelId: 'foo',
          monthlyRequests: -50,
          avgInputTokens: 0,
          avgOutputTokens: 100,
          taskType: 'chat',
          qualityRequirement: 'good_enough',
          repeatedPrefixPct: 150,
          batchEligiblePct: 0,
        },
      ],
      assumptions: [],
      clarificationQuestions: [],
    });

    expect(() => validateAiIntakeJson(invalidSchemaJson)).toThrow('failed schema validation');
  });

  it('falls back gracefully to manual mode when AI call times out', async () => {
    const result = await extractWorkloadFromPlainEnglish(
      'We run 40k support chats on GPT-4o every month with a long system prompt.',
      {
        timeoutMs: 30,
        callGemini: () =>
          new Promise((resolve) => {
            setTimeout(
              () => resolve({ text: '{}', promptTokens: 100, outputTokens: 50 }),
              200,
            );
          }),
      },
    );

    expect(result.source).toBe('fallback');
    expect(result.lines).toHaveLength(0);
    expect(result.fallbackReason).toMatch(/timed out/i);
  });

  it('enforces the hard $5/day AI spending limit and falls back cleanly when exhausted', async () => {
    // Record usage that pushes daily spend over $5.00
    // At Gemini Flash $2.50/1M output, 2,000,000 output tokens = $5.00
    await recordAiUsage(100_000, 2_000_000);

    let called = false;
    const result = await extractWorkloadFromPlainEnglish(
      'We process 50k code reviews per month on Claude Sonnet.',
      {
        dailyBudgetUsd: 5.0,
        callGemini: async () => {
          called = true;
          return { text: '{}', promptTokens: 100, outputTokens: 50 };
        },
      },
    );

    expect(called).toBe(false);
    expect(result.source).toBe('fallback');
    expect(result.fallbackReason).toMatch(/budget/i);
  });
});
