import { describe, expect, it } from 'vitest';
import {
  ModelPricingUnavailableError,
  calculatePortfolioCost,
  calculateWorkloadLine,
  computeBaseMonthlyCost,
  determineExperienceTier,
  getModelById,
  type WorkloadLineInput,
} from '@tokentrim/shared';

describe('Cost Calculation Engine', () => {
  it('computes exact deterministic baseline cost from published per-1M token prices', () => {
    const gpt4o = getModelById('openai:gpt-4o')!;
    // 100,000 req * 1,000 in = 100M input tokens * $2.50 = $250
    // 100,000 req * 500 out = 50M output tokens * $10.00 = $500
    // Total = $750.00
    const cost = computeBaseMonthlyCost(gpt4o, 100_000, 1_000, 500);
    expect(cost).toBeCloseTo(750, 6);
  });

  it('proves optimization levers are NEVER double-counted (sequential pipeline)', () => {
    // High-cost baseline: Claude Opus 5.5 ($4/1M in, $20/1M out) on classification with "cheapest_that_works"
    // Downgrade selects cheapest small model -> GPT-5 nano ($0.05/1M in, $0.40/1M out) or Ministral 3 3B ($0.10/$0.10)
    // Caching & batch MUST be computed on the recommended model's remaining cost, NEVER on Opus's $4/$20 rates!
    const line: WorkloadLineInput = {
      id: 'line-1',
      label: 'Ticket Tagging',
      provider: 'Anthropic',
      modelId: 'anthropic:claude-opus-5-5',
      monthlyRequests: 1_000_000,
      avgInputTokens: 1_000,
      avgOutputTokens: 200,
      taskType: 'classification',
      qualityRequirement: 'cheapest_that_works',
      repeatedPrefixPct: 60,
      batchEligiblePct: 80,
    };

    const result = calculateWorkloadLine(line, { routingEasyPct: 40, includeCommittedCapacity: true });

    // Baseline: 1000M in * $4 + 200M out * $20 = $4,000 + $4,000 = $8,000
    expect(result.currentMonthlyCost).toBe(8000);

    // Levers must strictly cascade: C0 >= C1 >= C2 >= C3 >= C4 >= C5
    expect(result.costAfterDowngrade).toBeLessThan(result.currentMonthlyCost);
    expect(result.costAfterCaching).toBeLessThanOrEqual(result.costAfterDowngrade);
    expect(result.costAfterBatch).toBeLessThanOrEqual(result.costAfterCaching);
    expect(result.costAfterRouting).toBeLessThanOrEqual(result.costAfterBatch);
    expect(result.costAfterCommitted).toBeLessThanOrEqual(result.costAfterRouting);

    // Sum of sequential lever savings must NEVER exceed baseline cost and must match total savings
    const sumOfLevers =
      result.downgradeSavings +
      result.cachingSavings +
      result.batchSavings +
      result.routingSavings +
      result.committedCapacitySavings;

    expect(sumOfLevers).toBeLessThanOrEqual(result.currentMonthlyCost);
    expect(Math.abs(sumOfLevers - result.totalMonthlySavings)).toBeLessThanOrEqual(0.05);

    // Caching savings on recommended small model cannot exceed the post-downgrade cost!
    expect(result.cachingSavings).toBeLessThan(result.costAfterDowngrade);
    // Because recommended model is already 'small' tier, routing savings must be $0 (no double-counting)
    expect(result.routingSavings).toBe(0);
  });

  it('respects "must_stay_frontier" by never recommending mid or small models for downgrade', () => {
    const line: WorkloadLineInput = {
      id: 'line-frontier',
      provider: 'Anthropic',
      modelId: 'anthropic:claude-opus-5-5',
      monthlyRequests: 50_000,
      avgInputTokens: 2_000,
      avgOutputTokens: 800,
      taskType: 'rag',
      qualityRequirement: 'must_stay_frontier',
      repeatedPrefixPct: 50,
      batchEligiblePct: 0,
    };

    const result = calculateWorkloadLine(line);
    // Top options must all be 'frontier' tier
    expect(result.topOptions.every((o) => o.qualityTier === 'frontier')).toBe(true);
    // Should recommend a cheaper frontier model (e.g. Mistral Large 4 / GPT-5 / Gemini 2.5 Pro vs Opus $4/$20)
    expect(result.recommendedModelId).not.toBe('anthropic:claude-opus-5-5');
    expect(result.downgradeSavings).toBeGreaterThan(0);
    // Routing models easy-query offload to a small model since recommended model is frontier
    expect(result.routingSavings).toBeGreaterThan(0);
  });

  it('handles zero requests edge case cleanly with zero costs and zero savings', () => {
    const result = calculatePortfolioCost([
      {
        id: 'zero-line',
        provider: 'OpenAI',
        modelId: 'openai:gpt-5',
        monthlyRequests: 0,
        avgInputTokens: 1000,
        avgOutputTokens: 500,
        taskType: 'chat',
        qualityRequirement: 'good_enough',
        repeatedPrefixPct: 50,
        batchEligiblePct: 50,
      },
    ]);

    expect(result.summary.currentMonthlyCost).toBe(0);
    expect(result.summary.directMonthlySavings).toBe(0);
    expect(result.summary.directSavingsPct).toBe(0);
    expect(result.summary.experienceTier).toBe('low');
  });

  it('throws ModelPricingUnavailableError when model has unavailable/enterprise pricing', () => {
    expect(() =>
      calculateWorkloadLine({
        id: 'unpriced',
        provider: 'Groq',
        modelId: 'groq:llama-3-3-70b-enterprise',
        monthlyRequests: 10_000,
        avgInputTokens: 500,
        avgOutputTokens: 200,
        taskType: 'chat',
        qualityRequirement: 'good_enough',
        repeatedPrefixPct: 0,
        batchEligiblePct: 0,
      }),
    ).toThrow(ModelPricingUnavailableError);
  });

  it('produces zero caching savings when repeatedPrefixPct is 0 and zero batch savings when batchEligiblePct is 0', () => {
    const result = calculateWorkloadLine({
      id: 'no-cache-no-batch',
      provider: 'OpenAI',
      modelId: 'openai:gpt-5-mini',
      monthlyRequests: 20_000,
      avgInputTokens: 1_000,
      avgOutputTokens: 400,
      taskType: 'chat',
      qualityRequirement: 'good_enough',
      repeatedPrefixPct: 0,
      batchEligiblePct: 0,
    });

    expect(result.cachingSavings).toBe(0);
    expect(result.batchSavings).toBe(0);
  });

  it('handles very large enterprise workloads without overflow or precision breakdown', () => {
    const result = calculatePortfolioCost([
      {
        id: 'mega-scale',
        provider: 'Anthropic',
        modelId: 'anthropic:claude-opus-5-5',
        monthlyRequests: 50_000_000,
        avgInputTokens: 4_000,
        avgOutputTokens: 1_000,
        taskType: 'rag',
        qualityRequirement: 'good_enough',
        repeatedPrefixPct: 70,
        batchEligiblePct: 25,
      },
    ]);

    expect(Number.isFinite(result.summary.currentMonthlyCost)).toBe(true);
    expect(result.summary.currentMonthlyCost).toBeGreaterThan(1_000_000);
    expect(result.summary.experienceTier).toBe('high');
    expect(result.summary.directAnnualSavings).toBeCloseTo(
      result.summary.directMonthlySavings * 12,
      1,
    );
  });

  it('classifies high (>= $1,000), moderate ($50-$999.99), and low (< $50) experience tiers accurately', () => {
    expect(determineExperienceTier(1250)).toBe('high');
    expect(determineExperienceTier(1000)).toBe('high');
    expect(determineExperienceTier(250)).toBe('moderate');
    expect(determineExperienceTier(49.99)).toBe('low');
    expect(determineExperienceTier(0)).toBe('low');
  });
});
