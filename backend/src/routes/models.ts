import { Router } from 'express';
import {
  MODEL_CATALOG,
  PROVIDERS,
  QUALITY_REQUIREMENT_LABELS,
  TASK_TYPE_LABELS,
} from '@tokentrim/shared';

export const modelsRouter = Router();

modelsRouter.get('/models', (_req, res) => {
  res.json({
    providers: PROVIDERS,
    taskTypes: TASK_TYPE_LABELS,
    qualityRequirements: QUALITY_REQUIREMENT_LABELS,
    models: MODEL_CATALOG,
  });
});
