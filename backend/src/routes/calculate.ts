import { Router } from 'express';
import {
  ModelPricingUnavailableError,
  calculatePortfolioCost,
  calculateRequestSchema,
} from '@tokentrim/shared';

export const calculateRouter = Router();

calculateRouter.post('/calculate', (req, res, next) => {
  const parsed = calculateRequestSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: 'VALIDATION_ERROR',
      message: parsed.error.issues[0]?.message ?? 'Invalid workload input.',
      issues: parsed.error.issues,
    });
    return;
  }

  try {
    const result = calculatePortfolioCost(parsed.data.lines, parsed.data.options);
    res.json(result);
  } catch (err) {
    if (err instanceof ModelPricingUnavailableError) {
      res.status(400).json({
        error: 'MODEL_PRICING_UNAVAILABLE',
        message: err.message,
      });
      return;
    }
    next(err);
  }
});
