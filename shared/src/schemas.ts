import { z } from 'zod';

export const providerNameSchema = z.enum([
  'OpenAI',
  'Anthropic',
  'Google Gemini',
  'Mistral',
  'DeepSeek',
  'Groq',
]);

export const taskTypeSchema = z.enum([
  'chat',
  'classification',
  'summarisation',
  'code',
  'rag',
  'agentic',
]);

export const qualityRequirementSchema = z.enum([
  'must_stay_frontier',
  'good_enough',
  'cheapest_that_works',
]);

export const workloadLineSchema = z.object({
  id: z.string().min(1).max(64),
  label: z.string().trim().max(120).optional(),
  provider: providerNameSchema,
  modelId: z.string().min(1).max(100),
  monthlyRequests: z.number().finite().min(0).max(1_000_000_000),
  avgInputTokens: z.number().finite().min(0).max(2_000_000),
  avgOutputTokens: z.number().finite().min(0).max(500_000),
  taskType: taskTypeSchema,
  qualityRequirement: qualityRequirementSchema,
  repeatedPrefixPct: z.number().finite().min(0).max(100),
  batchEligiblePct: z.number().finite().min(0).max(100),
});

export const calculateRequestSchema = z.object({
  lines: z.array(workloadLineSchema).min(1).max(25),
  options: z
    .object({
      routingEasyPct: z.number().finite().min(0).max(70).optional(),
      includeCommittedCapacity: z.boolean().optional(),
    })
    .optional(),
});

export const intakeRequestSchema = z.object({
  description: z
    .string()
    .trim()
    .min(10, 'Please enter at least 10 characters describing your LLM workload.')
    .max(2000, 'Description must be 2,000 characters or fewer.'),
});

export const aiExtractedLineSchema = z.object({
  label: z.string().min(1).max(120),
  provider: providerNameSchema,
  modelId: z.string().min(1).max(100),
  monthlyRequests: z.number().finite().min(0).max(1_000_000_000),
  avgInputTokens: z.number().finite().min(1).max(2_000_000),
  avgOutputTokens: z.number().finite().min(1).max(500_000),
  taskType: taskTypeSchema,
  qualityRequirement: qualityRequirementSchema,
  repeatedPrefixPct: z.number().finite().min(0).max(100),
  batchEligiblePct: z.number().finite().min(0).max(100),
  inferredFields: z.array(z.string()).default([]),
  confidenceNote: z.string().max(300).default(''),
});

export const aiIntakePayloadSchema = z.object({
  lines: z.array(aiExtractedLineSchema).min(1).max(10),
  assumptions: z.array(z.string().max(300)).max(10).default([]),
  clarificationQuestions: z.array(z.string().max(300)).max(6).default([]),
});

export const spendBandSchema = z.enum([
  '< $500/mo',
  '$500 – $2,000/mo',
  '$2,000 – $10,000/mo',
  '$10,000 – $50,000/mo',
  '$50,000+/mo',
]);

export const createReportRequestSchema = z.object({
  email: z.string().trim().email('Please enter a valid work or personal email address.').max(254),
  companyName: z.string().trim().max(120).optional().or(z.literal('')),
  jobRole: z.string().trim().max(100).optional().or(z.literal('')),
  monthlySpendBand: spendBandSchema.optional().or(z.literal('')),
  wantsMeterlineCall: z.boolean().optional().default(false),
  wantsPriceAlerts: z.boolean().optional().default(false),
  lines: z.array(workloadLineSchema).min(1).max(25),
  options: z
    .object({
      routingEasyPct: z.number().finite().min(0).max(70).optional(),
      includeCommittedCapacity: z.boolean().optional(),
    })
    .optional(),
});
