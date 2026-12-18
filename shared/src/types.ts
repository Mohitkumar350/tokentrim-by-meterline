export type ProviderName =
  | 'OpenAI'
  | 'Anthropic'
  | 'Google Gemini'
  | 'Mistral'
  | 'DeepSeek'
  | 'Groq';

export type TaskType =
  | 'chat'
  | 'classification'
  | 'summarisation'
  | 'code'
  | 'rag'
  | 'agentic';

export type QualityRequirement =
  | 'must_stay_frontier'
  | 'good_enough'
  | 'cheapest_that_works';

export type QualityTier = 'frontier' | 'mid' | 'small';

export type CatalogTier = 'flagship' | 'mid' | 'small';

export interface ModelSpec {
  id: string;
  provider: ProviderName;
  modelName: string;
  apiModelId: string;
  catalogTier: CatalogTier;
  /** USD per 1M input tokens; null when provider marks pricing unavailable/enterprise-only */
  inputPricePer1M: number | null;
  /** USD per 1M output tokens; null when unavailable */
  outputPricePer1M: number | null;
  /** USD per 1M cached input write tokens; null if caching unsupported or unpublished */
  cacheWritePricePer1M: number | null;
  /** USD per 1M cached input read tokens; null if caching unsupported or unpublished */
  cacheReadPricePer1M: number | null;
  /** Fractional batch discount (e.g. 0.5 for 50% off); null if batch API unsupported */
  batchDiscount: number | null;
  supportedTaskTypes: TaskType[];
  qualityTierByTask: Partial<Record<TaskType, QualityTier>>;
  contextWindow: number;
  officialPricingUrl: string;
  lastVerifiedDate: string;
  pricingNotes: string;
  benchmarkNote: string;
}

export interface WorkloadLineInput {
  id: string;
  label?: string;
  provider: ProviderName;
  modelId: string;
  monthlyRequests: number;
  avgInputTokens: number;
  avgOutputTokens: number;
  taskType: TaskType;
  qualityRequirement: QualityRequirement;
  /** 0 to 100 percentage of input tokens that form a repeated prefix */
  repeatedPrefixPct: number;
  /** 0 to 100 percentage of requests that can wait up to 24h for batch processing */
  batchEligiblePct: number;
}

export interface CalculationOptions {
  /** Percentage (0-70, default 40) of easy requests routed to a small model */
  routingEasyPct?: number;
  /** Whether to include Meterline's assumed 20% committed capacity discount */
  includeCommittedCapacity?: boolean;
}

export interface ModelComparisonOption {
  modelId: string;
  provider: ProviderName;
  modelName: string;
  qualityTier: QualityTier;
  /** Monthly cost on this model after applying caching & batch (before routing/committed) */
  projectedMonthlyCost: number;
  baseMonthlyCost: number;
  monthlySavingsVsCurrent: number;
  tradeOff: string;
  isCurrent: boolean;
  isRecommended: boolean;
}

export interface LineCostBreakdown {
  lineId: string;
  label: string;
  provider: ProviderName;
  currentModelId: string;
  currentModelName: string;
  recommendedModelId: string;
  recommendedModelName: string;
  recommendedProvider: ProviderName;
  taskType: TaskType;
  qualityRequirement: QualityRequirement;
  monthlyRequests: number;
  monthlyInputTokens: number;
  monthlyOutputTokens: number;
  currentMonthlyCost: number;
  costAfterDowngrade: number;
  costAfterCaching: number;
  costAfterBatch: number;
  costAfterRouting: number;
  costAfterCommitted: number;
  downgradeSavings: number;
  cachingSavings: number;
  batchSavings: number;
  routingSavings: number;
  committedCapacitySavings: number;
  /** Direct engineering optimization savings (downgrade + caching + batch + routing) */
  directMonthlySavings: number;
  /** Total monthly savings including Meterline committed capacity */
  totalMonthlySavings: number;
  savingsPct: number;
  reason: string;
  routingAssumedPct: number;
  routingTargetModelName: string | null;
  topOptions: ModelComparisonOption[];
}

export type SavingsExperienceTier = 'high' | 'moderate' | 'low';

export interface CalculationResult {
  lines: LineCostBreakdown[];
  summary: {
    currentMonthlyCost: number;
    optimizedMonthlyCost: number;
    optimizedWithCommittedMonthlyCost: number;
    directMonthlySavings: number;
    committedCapacityMonthlySavings: number;
    totalMonthlySavings: number;
    directAnnualSavings: number;
    totalAnnualSavings: number;
    directSavingsPct: number;
    totalSavingsPct: number;
    experienceTier: SavingsExperienceTier;
    leverTotals: {
      downgrade: number;
      caching: number;
      batch: number;
      routing: number;
      committedCapacity: number;
    };
    routingAssumedPct: number;
    routingRationale: string;
    committedCapacityDisclosure: string;
  };
  calculatedAt: string;
}

export interface ExtractedWorkloadLine {
  label: string;
  provider: ProviderName;
  modelId: string;
  monthlyRequests: number;
  avgInputTokens: number;
  avgOutputTokens: number;
  taskType: TaskType;
  qualityRequirement: QualityRequirement;
  repeatedPrefixPct: number;
  batchEligiblePct: number;
  inferredFields: string[];
  confidenceNote: string;
}

export interface IntakeExtractionResponse {
  lines: ExtractedWorkloadLine[];
  assumptions: string[];
  clarificationQuestions: string[];
  source: 'gemini' | 'fallback';
  fallbackReason?: string;
}
