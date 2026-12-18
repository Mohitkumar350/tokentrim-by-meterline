import type { CalculationOptions, CalculationResult, WorkloadLineInput } from '@tokentrim/shared';

const WORKLOAD_STORAGE_KEY = 'tokentrim_workload_state_v1';
const RESULT_STORAGE_KEY = 'tokentrim_last_result_v1';
const INTAKE_TEXT_KEY = 'tokentrim_intake_text_v1';

export interface StoredWorkloadState {
  lines: WorkloadLineInput[];
  options: CalculationOptions;
}

export const DEFAULT_WORKLOAD_LINES: WorkloadLineInput[] = [
  {
    id: 'line-support',
    label: 'Customer Support Assistant',
    provider: 'OpenAI',
    modelId: 'openai:gpt-4o',
    monthlyRequests: 40_000,
    avgInputTokens: 1_500,
    avgOutputTokens: 350,
    taskType: 'chat',
    qualityRequirement: 'good_enough',
    repeatedPrefixPct: 60,
    batchEligiblePct: 0,
  },
  {
    id: 'line-tagging',
    label: 'Nightly Ticket Classification',
    provider: 'Anthropic',
    modelId: 'anthropic:claude-sonnet-5-5',
    monthlyRequests: 200_000,
    avgInputTokens: 450,
    avgOutputTokens: 40,
    taskType: 'classification',
    qualityRequirement: 'cheapest_that_works',
    repeatedPrefixPct: 35,
    batchEligiblePct: 100,
  },
];

export const DEFAULT_CALCULATION_OPTIONS: CalculationOptions = {
  routingEasyPct: 40,
  includeCommittedCapacity: true,
};

export function loadWorkloadState(): StoredWorkloadState {
  try {
    const raw = localStorage.getItem(WORKLOAD_STORAGE_KEY);
    if (!raw) {
      return { lines: DEFAULT_WORKLOAD_LINES, options: DEFAULT_CALCULATION_OPTIONS };
    }
    const parsed = JSON.parse(raw) as Partial<StoredWorkloadState>;
    if (!Array.isArray(parsed.lines) || parsed.lines.length === 0) {
      return { lines: DEFAULT_WORKLOAD_LINES, options: DEFAULT_CALCULATION_OPTIONS };
    }
    return {
      lines: parsed.lines,
      options: {
        routingEasyPct: parsed.options?.routingEasyPct ?? 40,
        includeCommittedCapacity: parsed.options?.includeCommittedCapacity ?? true,
      },
    };
  } catch {
    return { lines: DEFAULT_WORKLOAD_LINES, options: DEFAULT_CALCULATION_OPTIONS };
  }
}

export function saveWorkloadState(state: StoredWorkloadState): void {
  try {
    localStorage.setItem(WORKLOAD_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadLastResult(): CalculationResult | null {
  try {
    const raw = localStorage.getItem(RESULT_STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as CalculationResult;
  } catch {
    return null;
  }
}

export function saveLastResult(result: CalculationResult): void {
  try {
    localStorage.setItem(RESULT_STORAGE_KEY, JSON.stringify(result));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadIntakeDraft(): string {
  try {
    return localStorage.getItem(INTAKE_TEXT_KEY) ?? '';
  } catch {
    return '';
  }
}

export function saveIntakeDraft(text: string): void {
  try {
    localStorage.setItem(INTAKE_TEXT_KEY, text);
  } catch {
    // Ignore
  }
}
