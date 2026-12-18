import { Router } from 'express';
import { isDatabaseConfigured } from '../lib/prisma.js';
import { env } from '../config/env.js';
import { getDailySpendUsd } from '../services/aiBudget.js';

export const healthRouter = Router();

healthRouter.get('/health', async (_req, res) => {
  const budget = await getDailySpendUsd();
  res.json({
    status: 'ok',
    service: 'tokentrim-api',
    databaseConfigured: isDatabaseConfigured(),
    aiIntakeConfigured: Boolean(env.GEMINI_API_KEY),
    emailConfigured: Boolean(env.RESEND_API_KEY),
    aiDailyBudget: {
      usedUsd: Number(budget.estimatedUsd.toFixed(4)),
      limitUsd: budget.budgetUsd,
      remainingUsd: Number(budget.remainingUsd.toFixed(4)),
    },
    timestamp: new Date().toISOString(),
  });
});
