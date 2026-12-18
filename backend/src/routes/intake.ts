import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { intakeRequestSchema } from '@tokentrim/shared';
import { extractWorkloadFromPlainEnglish } from '../services/aiIntake.js';

export const intakeRouter = Router();

export const intakeRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: 'RATE_LIMIT_EXCEEDED',
    fallbackToManual: true,
    message:
      'Too many AI intake requests from this IP. Please wait a few minutes or enter your workload manually below.',
  },
});

intakeRouter.post('/intake', intakeRateLimiter, async (req, res) => {
  const parsed = intakeRequestSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: 'VALIDATION_ERROR',
      message: parsed.error.issues[0]?.message ?? 'Invalid intake description.',
      issues: parsed.error.issues,
    });
    return;
  }

  const extraction = await extractWorkloadFromPlainEnglish(parsed.data.description);
  res.json(extraction);
});
