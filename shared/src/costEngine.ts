import { MODEL_CATALOG, getModelById } from './models.js';
import type {
  CalculationOptions,
  CalculationResult,
  LineCostBreakdown,
  ModelComparisonOption,
  ModelSpec,
  QualityRequirement,
  QualityTier,
  SavingsExperienceTier,
  TaskType,
  WorkloadLineInput,
} from './types.js';

export const DEFAULT_ROUTING_EASY_PCT = 40;
export const COMMITTED_CAPACITY_DISCOUNT = 0.2;

export class ModelPricingUnavailableError extends Error {
  constructor(modelId: string) {
    super(`Pricing is unavailable or unknown for model "${modelId}".`);
    this.name = 'ModelPricingUnavailableError';
  }
}

const ALLOWED_TIERS_FOR_REQUIREMENT: Record<QualityRequirement, QualityTier[]> = {
  must_stay_frontier: ['frontier'],
  good_enough: ['frontier', 'mid'],
  cheapest_that_works: ['frontier', 'mid', 'small'],
};

const TIER_ORDER: Record<QualityTier, number> = {
  frontier: 3,
  mid: 2,
  small: 1,
};

function roundCurrency(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

function roundPct(value: number): number {
  return Math.round((value + Number.EPSILON) * 10) / 10;
}

function hasValidBasePricing(
  model: ModelSpec,
): model is ModelSpec & { inputPricePer1M: number; outputPricePer1M: number } {
  return model.inputPricePer1M !== null && model.outputPricePer1M !== null;
}

/**
 * Step 0: Deterministic token-to-dollar monthly baseline calculation.
 */
export function computeBaseMonthlyCost(
  model: ModelSpec,
  monthlyRequests: number,
  avgInputTokens: number,
  avgOutputTokens: number,
): number {
  if (!hasValidBasePricing(model)) {
    throw new ModelPricingUnavailableError(model.id);
  }
  if (monthlyRequests <= 0) return 0;
  const monthlyInputTokens = monthlyRequests * avgInputTokens;
  const monthlyOutputTokens = monthlyRequests * avgOutputTokens;
  const inputCost = (monthlyInputTokens * model.inputPricePer1M) / 1_000_000;
  const outputCost = (monthlyOutputTokens * model.outputPricePer1M) / 1_000_000;
  return inputCost + outputCost;
}

/**
 * Compute caching + batch adjusted cost for a candidate model without double-counting.
 * Caching applies strictly to the repeated prefix share of input tokens.
 * Batch applies strictly to the uncached input + output cost of batch-eligible requests.
 */
function computePostCacheAndBatchBreakdown(
  model: ModelSpec,
  monthlyRequests: number,
  avgInputTokens: number,
  avgOutputTokens: number,
  repeatedPrefixPct: number,
  batchEligiblePct: number,
): {
  baseCost: number;
  costAfterCaching: number;
  cachingSavings: number;
  costAfterBatch: number;
  batchSavings: number;
} {
  if (!hasValidBasePricing(model)) {
    throw new ModelPricingUnavailableError(model.id);
  }
  if (monthlyRequests <= 0) {
    return {
      baseCost: 0,
      costAfterCaching: 0,
      cachingSavings: 0,
      costAfterBatch: 0,
      batchSavings: 0,
    };
  }

  const monthlyInputTokens = monthlyRequests * avgInputTokens;
  const monthlyOutputTokens = monthlyRequests * avgOutputTokens;
  const baseInputCost = (monthlyInputTokens * model.inputPricePer1M) / 1_000_000;
  const baseOutputCost = (monthlyOutputTokens * model.outputPricePer1M) / 1_000_000;
  const baseCost = baseInputCost + baseOutputCost;

  // Step 2: Prompt caching
  const prefixShare = Math.min(Math.max(repeatedPrefixPct, 0), 100) / 100;
  let cachedPrefixCost = 0;
  let uncachedInputCost = baseInputCost;
  let cachingSavings = 0;

  if (
    prefixShare > 0 &&
    monthlyRequests > 1 &&
    model.cacheReadPricePer1M !== null &&
    avgInputTokens * prefixShare > 0
  ) {
    const prefixTokens = monthlyInputTokens * prefixShare;
    const variableTokens = monthlyInputTokens * (1 - prefixShare);

    // Conservative production cache model: 95% cache hits, 5% cache writes/refreshes.
    const hitShare = 0.95;
    const writeShare = 0.05;
    const writeRate = model.cacheWritePricePer1M ?? model.inputPricePer1M;

    const candidateCachedPrefixCost =
      (prefixTokens * hitShare * model.cacheReadPricePer1M +
        prefixTokens * writeShare * writeRate) /
      1_000_000;
    const uncachedPrefixCost = (prefixTokens * model.inputPricePer1M) / 1_000_000;

    if (candidateCachedPrefixCost < uncachedPrefixCost) {
      cachedPrefixCost = candidateCachedPrefixCost;
      uncachedInputCost = (variableTokens * model.inputPricePer1M) / 1_000_000;
      cachingSavings = uncachedPrefixCost - candidateCachedPrefixCost;
    }
  }

  const costAfterCaching = cachedPrefixCost + uncachedInputCost + baseOutputCost;

  // Step 3: Batch pricing (applied strictly to uncached input + output so caching savings are never discounted twice)
  const batchShare = Math.min(Math.max(batchEligiblePct, 0), 100) / 100;
  let batchSavings = 0;
  if (batchShare > 0 && model.batchDiscount !== null && model.batchDiscount > 0) {
    const batchEligibleBase = uncachedInputCost + baseOutputCost;
    batchSavings = batchEligibleBase * batchShare * model.batchDiscount;
  }

  const costAfterBatch = Math.max(0, costAfterCaching - batchSavings);

  return {
    baseCost,
    costAfterCaching,
    cachingSavings,
    costAfterBatch,
    batchSavings,
  };
}

function getEligibleModelsForLine(
  taskType: TaskType,
  qualityRequirement: QualityRequirement,
): ModelSpec[] {
  const allowedTiers = ALLOWED_TIERS_FOR_REQUIREMENT[qualityRequirement];
  return MODEL_CATALOG.filter((model) => {
    if (!hasValidBasePricing(model)) return false;
    if (!model.supportedTaskTypes.includes(taskType)) return false;
    const tier = model.qualityTierByTask[taskType];
    if (!tier) return false;
    return allowedTiers.includes(tier);
  });
}

function getCheapestSmallModelForTask(taskType: TaskType, line: WorkloadLineInput): ModelSpec | null {
  const smallCandidates = MODEL_CATALOG.filter((model) => {
    if (!hasValidBasePricing(model)) return false;
    if (!model.supportedTaskTypes.includes(taskType)) return false;
    return model.qualityTierByTask[taskType] === 'small';
  });

  if (smallCandidates.length === 0) return null;

  return smallCandidates.reduce((best, candidate) => {
    const bestCost = computePostCacheAndBatchBreakdown(
      best,
      line.monthlyRequests,
      line.avgInputTokens,
      line.avgOutputTokens,
      line.repeatedPrefixPct,
      line.batchEligiblePct,
    ).costAfterBatch;
    const candidateCost = computePostCacheAndBatchBreakdown(
      candidate,
      line.monthlyRequests,
      line.avgInputTokens,
      line.avgOutputTokens,
      line.repeatedPrefixPct,
      line.batchEligiblePct,
    ).costAfterBatch;
    return candidateCost < bestCost ? candidate : best;
  });
}

function buildTradeOffText(
  candidate: ModelSpec,
  current: ModelSpec,
  taskType: TaskType,
): string {
  if (candidate.id === current.id) {
    return 'Current baseline model — zero migration effort.';
  }
  const tier = candidate.qualityTierByTask[taskType] ?? 'mid';
  if (tier === 'frontier') {
    return `Frontier ${taskType} quality on ${candidate.provider}; ${candidate.benchmarkNote}`;
  }
  if (tier === 'mid') {
    return `Mid-tier quality (${candidate.provider}); strong cost/quality balance with slight reasoning trade-off vs flagship.`;
  }
  return `Small high-throughput tier (${candidate.provider}); best for straightforward ${taskType} workloads.`;
}

function buildRecommendationReason(
  current: ModelSpec,
  recommended: ModelSpec,
  downgradeSavings: number,
  cachingSavings: number,
  batchSavings: number,
  routingSavings: number,
  line: WorkloadLineInput,
): string {
  if (recommended.id !== current.id && downgradeSavings > 0.01) {
    return `Switching from ${current.modelName} to ${recommended.modelName} preserves your "${line.qualityRequirement.replaceAll('_', ' ')}" quality requirement for ${line.taskType} while lowering token rates.`;
  }

  const parts: string[] = [];
  if (cachingSavings > 0.5) parts.push('prompt caching');
  if (batchSavings > 0.5) parts.push('batch processing');
  if (routingSavings > 0.5) parts.push('intelligent routing');

  if (parts.length > 0) {
    return `${current.modelName} is already cost-competitive for your quality tier; savings come from ${parts.join(', ')}.`;
  }

  return `${current.modelName} is already near the cost floor for your selected quality tier and traffic profile.`;
}

export function calculateWorkloadLine(
  line: WorkloadLineInput,
  options: CalculationOptions = {},
): LineCostBreakdown {
  const currentModel = getModelById(line.modelId);
  if (!currentModel || !hasValidBasePricing(currentModel)) {
    throw new ModelPricingUnavailableError(line.modelId);
  }

  const routingEasyPct = options.routingEasyPct ?? DEFAULT_ROUTING_EASY_PCT;
  const includeCommittedCapacity = options.includeCommittedCapacity ?? true;

  const monthlyInputTokens = line.monthlyRequests * line.avgInputTokens;
  const monthlyOutputTokens = line.monthlyRequests * line.avgOutputTokens;

  // Step 0: Baseline cost
  const currentMonthlyCost = computeBaseMonthlyCost(
    currentModel,
    line.monthlyRequests,
    line.avgInputTokens,
    line.avgOutputTokens,
  );

  // Step 1: Model downgrade (strictly select cheapest eligible model only if cheaper than current)
  const eligibleModels = getEligibleModelsForLine(line.taskType, line.qualityRequirement);
  const scoredEligible = eligibleModels
    .map((model) => ({
      model,
      baseCost: computeBaseMonthlyCost(
        model,
        line.monthlyRequests,
        line.avgInputTokens,
        line.avgOutputTokens,
      ),
      tier: model.qualityTierByTask[line.taskType] ?? 'mid',
    }))
    .sort((a, b) => a.baseCost - b.baseCost || TIER_ORDER[b.tier] - TIER_ORDER[a.tier]);

  let recommendedModel: ModelSpec = currentModel;
  let costAfterDowngrade = currentMonthlyCost;

  if (scoredEligible.length > 0 && scoredEligible[0].baseCost < currentMonthlyCost - 1e-9) {
    recommendedModel = scoredEligible[0].model;
    costAfterDowngrade = scoredEligible[0].baseCost;
  }

  const downgradeSavings = Math.max(0, currentMonthlyCost - costAfterDowngrade);

  // Steps 2 & 3: Prompt caching & Batch pricing applied strictly to the recommended model
  const recBreakdown = computePostCacheAndBatchBreakdown(
    recommendedModel,
    line.monthlyRequests,
    line.avgInputTokens,
    line.avgOutputTokens,
    line.repeatedPrefixPct,
    line.batchEligiblePct,
  );

  const costAfterCaching = recBreakdown.costAfterCaching;
  const cachingSavings = recBreakdown.cachingSavings;
  const costAfterBatch = recBreakdown.costAfterBatch;
  const batchSavings = recBreakdown.batchSavings;

  // Step 4: Intelligent routing (only if recommended model is NOT already 'small' tier)
  const recommendedTier = recommendedModel.qualityTierByTask[line.taskType] ?? 'mid';
  const routingShare = Math.min(Math.max(routingEasyPct, 0), 70) / 100;
  let routingSavings = 0;
  let routingTargetModelName: string | null = null;

  if (line.monthlyRequests > 0 && routingShare > 0 && recommendedTier !== 'small') {
    const smallModel = getCheapestSmallModelForTask(line.taskType, line);
    if (smallModel && smallModel.id !== recommendedModel.id) {
      const smallPostBatch = computePostCacheAndBatchBreakdown(
        smallModel,
        line.monthlyRequests,
        line.avgInputTokens,
        line.avgOutputTokens,
        line.repeatedPrefixPct,
        line.batchEligiblePct,
      ).costAfterBatch;

      if (smallPostBatch < costAfterBatch) {
        routingSavings = (costAfterBatch - smallPostBatch) * routingShare;
        routingTargetModelName = smallModel.modelName;
      }
    }
  }

  const costAfterRouting = Math.max(0, costAfterBatch - routingSavings);

  // Step 5: Meterline committed capacity (flat 20% off remaining spend after Steps 1-4)
  const committedCapacitySavings = includeCommittedCapacity
    ? costAfterRouting * COMMITTED_CAPACITY_DISCOUNT
    : 0;
  const costAfterCommitted = Math.max(0, costAfterRouting - committedCapacitySavings);

  // Top 3 eligible comparison options (ensure current model is represented if not in top 3? Keep top 3 eligible sorted by projected monthly cost)
  const topCandidateMap = new Map<string, ModelSpec>();
  for (const item of scoredEligible) {
    topCandidateMap.set(item.model.id, item.model);
    if (topCandidateMap.size >= 3) break;
  }
  if (!topCandidateMap.has(recommendedModel.id)) {
    topCandidateMap.set(recommendedModel.id, recommendedModel);
  }

  const topOptions: ModelComparisonOption[] = Array.from(topCandidateMap.values())
    .map((model) => {
      const b = computePostCacheAndBatchBreakdown(
        model,
        line.monthlyRequests,
        line.avgInputTokens,
        line.avgOutputTokens,
        line.repeatedPrefixPct,
        line.batchEligiblePct,
      );
      return {
        modelId: model.id,
        provider: model.provider,
        modelName: model.modelName,
        qualityTier: model.qualityTierByTask[line.taskType] ?? 'mid',
        projectedMonthlyCost: roundCurrency(b.costAfterBatch),
        baseMonthlyCost: roundCurrency(b.baseCost),
        monthlySavingsVsCurrent: roundCurrency(Math.max(0, currentMonthlyCost - b.costAfterBatch)),
        tradeOff: buildTradeOffText(model, currentModel, line.taskType),
        isCurrent: model.id === currentModel.id,
        isRecommended: model.id === recommendedModel.id,
      };
    })
    .sort((a, b) => a.projectedMonthlyCost - b.projectedMonthlyCost)
    .slice(0, 3);

  const directMonthlySavings = Math.max(0, currentMonthlyCost - costAfterRouting);
  const totalMonthlySavings = Math.max(0, currentMonthlyCost - costAfterCommitted);
  const savingsPct =
    currentMonthlyCost > 0 ? roundPct((directMonthlySavings / currentMonthlyCost) * 100) : 0;

  return {
    lineId: line.id,
    label: line.label?.trim() || `${currentModel.modelName} (${line.taskType})`,
    provider: currentModel.provider,
    currentModelId: currentModel.id,
    currentModelName: currentModel.modelName,
    recommendedModelId: recommendedModel.id,
    recommendedModelName: recommendedModel.modelName,
    recommendedProvider: recommendedModel.provider,
    taskType: line.taskType,
    qualityRequirement: line.qualityRequirement,
    monthlyRequests: line.monthlyRequests,
    monthlyInputTokens,
    monthlyOutputTokens,
    currentMonthlyCost: roundCurrency(currentMonthlyCost),
    costAfterDowngrade: roundCurrency(costAfterDowngrade),
    costAfterCaching: roundCurrency(costAfterCaching),
    costAfterBatch: roundCurrency(costAfterBatch),
    costAfterRouting: roundCurrency(costAfterRouting),
    costAfterCommitted: roundCurrency(costAfterCommitted),
    downgradeSavings: roundCurrency(downgradeSavings),
    cachingSavings: roundCurrency(cachingSavings),
    batchSavings: roundCurrency(batchSavings),
    routingSavings: roundCurrency(routingSavings),
    committedCapacitySavings: roundCurrency(committedCapacitySavings),
    directMonthlySavings: roundCurrency(directMonthlySavings),
    totalMonthlySavings: roundCurrency(totalMonthlySavings),
    savingsPct,
    reason: buildRecommendationReason(
      currentModel,
      recommendedModel,
      downgradeSavings,
      cachingSavings,
      batchSavings,
      routingSavings,
      line,
    ),
    routingAssumedPct: routingTargetModelName ? routingEasyPct : 0,
    routingTargetModelName,
    topOptions,
  };
}

export function determineExperienceTier(directMonthlySavings: number): SavingsExperienceTier {
  if (directMonthlySavings >= 1000) return 'high';
  if (directMonthlySavings < 50) return 'low';
  return 'moderate';
}

export function calculatePortfolioCost(
  lines: WorkloadLineInput[],
  options: CalculationOptions = {},
): CalculationResult {
  const routingAssumedPct = options.routingEasyPct ?? DEFAULT_ROUTING_EASY_PCT;
  const lineResults = lines.map((line) => calculateWorkloadLine(line, options));

  const currentMonthlyCost = roundCurrency(
    lineResults.reduce((sum, l) => sum + l.currentMonthlyCost, 0),
  );
  const optimizedMonthlyCost = roundCurrency(
    lineResults.reduce((sum, l) => sum + l.costAfterRouting, 0),
  );
  const optimizedWithCommittedMonthlyCost = roundCurrency(
    lineResults.reduce((sum, l) => sum + l.costAfterCommitted, 0),
  );

  const downgrade = roundCurrency(lineResults.reduce((sum, l) => sum + l.downgradeSavings, 0));
  const caching = roundCurrency(lineResults.reduce((sum, l) => sum + l.cachingSavings, 0));
  const batch = roundCurrency(lineResults.reduce((sum, l) => sum + l.batchSavings, 0));
  const routing = roundCurrency(lineResults.reduce((sum, l) => sum + l.routingSavings, 0));
  const committedCapacity = roundCurrency(
    lineResults.reduce((sum, l) => sum + l.committedCapacitySavings, 0),
  );

  const directMonthlySavings = roundCurrency(Math.max(0, currentMonthlyCost - optimizedMonthlyCost));
  const totalMonthlySavings = roundCurrency(
    Math.max(0, currentMonthlyCost - optimizedWithCommittedMonthlyCost),
  );
  const directAnnualSavings = roundCurrency(directMonthlySavings * 12);
  const totalAnnualSavings = roundCurrency(totalMonthlySavings * 12);

  const directSavingsPct =
    currentMonthlyCost > 0 ? roundPct((directMonthlySavings / currentMonthlyCost) * 100) : 0;
  const totalSavingsPct =
    currentMonthlyCost > 0 ? roundPct((totalMonthlySavings / currentMonthlyCost) * 100) : 0;

  return {
    lines: lineResults,
    summary: {
      currentMonthlyCost,
      optimizedMonthlyCost,
      optimizedWithCommittedMonthlyCost,
      directMonthlySavings,
      committedCapacityMonthlySavings: committedCapacity,
      totalMonthlySavings,
      directAnnualSavings,
      totalAnnualSavings,
      directSavingsPct,
      totalSavingsPct,
      experienceTier: determineExperienceTier(directMonthlySavings),
      leverTotals: {
        downgrade,
        caching,
        batch,
        routing,
        committedCapacity,
      },
      routingAssumedPct,
      routingRationale: `Assumes ${routingAssumedPct}% of routine/easy requests on frontier or mid-tier workloads can be classified and routed to a small model, while ${100 - routingAssumedPct}% remain on the primary model.`,
      committedCapacityDisclosure:
        'Assignment assumption: Meterline committed capacity applies a flat 20% discount on remaining post-routing API spend.',
    },
    calculatedAt: new Date().toISOString(),
  };
}
