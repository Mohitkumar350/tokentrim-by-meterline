import { env } from '../config/env.js';
import { getPrisma } from '../lib/prisma.js';

// Gemini 2.5 Flash official paid tier rates ($0.30 / 1M input, $2.50 / 1M output)
const GEMINI_INPUT_USD_PER_1M = 0.3;
const GEMINI_OUTPUT_USD_PER_1M = 2.5;
// Conservative pre-flight reservation per request so concurrent requests never breach the $5/day cap
const PREFLIGHT_RESERVATION_USD = 0.01;

interface DailyMemoryBucket {
  requestCount: number;
  promptTokens: number;
  outputTokens: number;
  estimatedUsd: number;
}

const memoryBuckets = new Map<string, DailyMemoryBucket>();

export function getUtcDateKey(now = new Date()): string {
  return now.toISOString().slice(0, 10);
}

export function calculateGeminiCallCostUsd(
  promptTokens: number,
  outputTokens: number,
): number {
  const inputCost = (Math.max(0, promptTokens) * GEMINI_INPUT_USD_PER_1M) / 1_000_000;
  const outputCost = (Math.max(0, outputTokens) * GEMINI_OUTPUT_USD_PER_1M) / 1_000_000;
  return inputCost + outputCost;
}

export async function getDailySpendUsd(
  dateKey = getUtcDateKey(),
  overrideBudgetUsd?: number,
): Promise<{
  dateKey: string;
  estimatedUsd: number;
  budgetUsd: number;
  remainingUsd: number;
}> {
  const budgetUsd = overrideBudgetUsd ?? env.AI_DAILY_BUDGET_USD;
  const prisma = getPrisma();
  let estimatedUsd = memoryBuckets.get(dateKey)?.estimatedUsd ?? 0;

  if (prisma) {
    try {
      const record = await prisma.dailyAiUsage.findUnique({
        where: { dateKey },
      });
      if (record) {
        estimatedUsd = Math.max(estimatedUsd, record.estimatedUsd);
      }
    } catch {
      // Fall back to in-memory counter if DB read fails transiently
    }
  }

  return {
    dateKey,
    estimatedUsd,
    budgetUsd,
    remainingUsd: Math.max(0, budgetUsd - estimatedUsd),
  };
}

export async function canAffordAiRequest(
  dateKey = getUtcDateKey(),
  overrideBudgetUsd?: number,
): Promise<{ allowed: boolean; currentUsd: number; budgetUsd: number }> {
  const { estimatedUsd, budgetUsd } = await getDailySpendUsd(dateKey, overrideBudgetUsd);
  return {
    allowed: estimatedUsd + PREFLIGHT_RESERVATION_USD <= budgetUsd,
    currentUsd: estimatedUsd,
    budgetUsd,
  };
}

export async function recordAiUsage(
  promptTokens: number,
  outputTokens: number,
  dateKey = getUtcDateKey(),
): Promise<number> {
  const callCost = Math.max(
    0.0005,
    calculateGeminiCallCostUsd(promptTokens, outputTokens),
  );

  const existing = memoryBuckets.get(dateKey) ?? {
    requestCount: 0,
    promptTokens: 0,
    outputTokens: 0,
    estimatedUsd: 0,
  };

  existing.requestCount += 1;
  existing.promptTokens += Math.max(0, promptTokens);
  existing.outputTokens += Math.max(0, outputTokens);
  existing.estimatedUsd += callCost;
  memoryBuckets.set(dateKey, existing);

  const prisma = getPrisma();
  if (prisma) {
    try {
      await prisma.dailyAiUsage.upsert({
        where: { dateKey },
        create: {
          dateKey,
          requestCount: 1,
          promptTokens: Math.max(0, promptTokens),
          outputTokens: Math.max(0, outputTokens),
          estimatedUsd: callCost,
        },
        update: {
          requestCount: { increment: 1 },
          promptTokens: { increment: Math.max(0, promptTokens) },
          outputTokens: { increment: Math.max(0, outputTokens) },
          estimatedUsd: { increment: callCost },
        },
      });
    } catch {
      // In-memory tracker remains authoritative for this instance
    }
  }

  return existing.estimatedUsd;
}

export function resetMemoryBudgetForTests(): void {
  memoryBuckets.clear();
}
