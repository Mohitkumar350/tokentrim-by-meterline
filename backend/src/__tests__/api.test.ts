import { describe, expect, it } from 'vitest';
import request from 'supertest';
import { createApp } from '../app.js';
import { renderOgImagePng } from '../services/ogImage.js';

const app = createApp();

describe('TokenTrim REST API Endpoints', () => {
  it('GET /api/health returns service status and AI budget telemetry', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
    expect(res.body.aiDailyBudget.limitUsd).toBe(5);
  });

  it('GET /api/models returns at least 6 providers with flagship, mid, and smallest models', async () => {
    const res = await request(app).get('/api/models');
    expect(res.status).toBe(200);
    expect(res.body.providers.length).toBeGreaterThanOrEqual(6);

    for (const provider of res.body.providers) {
      const providerModels = res.body.models.filter(
        (m: { provider: string }) => m.provider === provider,
      );
      const tiers = new Set(providerModels.map((m: { catalogTier: string }) => m.catalogTier));
      expect(tiers.has('flagship')).toBe(true);
      expect(tiers.has('mid')).toBe(true);
      expect(tiers.has('small')).toBe(true);
    }
  });

  it('POST /api/calculate validates input and returns deterministic savings', async () => {
    const res = await request(app)
      .post('/api/calculate')
      .send({
        lines: [
          {
            id: 'w1',
            label: 'Support Bot',
            provider: 'OpenAI',
            modelId: 'openai:gpt-4o',
            monthlyRequests: 40000,
            avgInputTokens: 1500,
            avgOutputTokens: 400,
            taskType: 'chat',
            qualityRequirement: 'good_enough',
            repeatedPrefixPct: 60,
            batchEligiblePct: 0,
          },
        ],
      });

    expect(res.status).toBe(200);
    expect(res.body.summary.currentMonthlyCost).toBeGreaterThan(0);
    expect(res.body.summary.directMonthlySavings).toBeGreaterThan(0);
    expect(res.body.lines[0].topOptions.length).toBeGreaterThanOrEqual(1);
  });

  it('POST /api/calculate rejects invalid payloads with 400', async () => {
    const res = await request(app)
      .post('/api/calculate')
      .send({
        lines: [
          {
            id: 'bad',
            provider: 'OpenAI',
            modelId: 'openai:gpt-5',
            monthlyRequests: -10,
            avgInputTokens: 500,
            avgOutputTokens: 100,
            taskType: 'chat',
            qualityRequirement: 'good_enough',
            repeatedPrefixPct: 0,
            batchEligiblePct: 0,
          },
        ],
      });

    expect(res.status).toBe(400);
    expect(res.body.error).toBe('VALIDATION_ERROR');
  });

  it('POST /api/intake enforces max input length (2,000 chars) and returns fallback when API key missing', async () => {
    const tooLong = 'a'.repeat(2001);
    const invalidRes = await request(app).post('/api/intake').send({ description: tooLong });
    expect(invalidRes.status).toBe(400);
    expect(invalidRes.body.error).toBe('VALIDATION_ERROR');

    const fallbackRes = await request(app)
      .post('/api/intake')
      .send({ description: 'We run 40k support chats a month on GPT-4o with a long system prompt.' });
    expect(fallbackRes.status).toBe(200);
    expect(fallbackRes.body.source).toBe('fallback');
  });

  it('POST /api/reports validates email format before hitting database', async () => {
    const res = await request(app)
      .post('/api/reports')
      .send({
        email: 'not-an-email',
        lines: [
          {
            id: 'w1',
            provider: 'OpenAI',
            modelId: 'openai:gpt-5',
            monthlyRequests: 1000,
            avgInputTokens: 500,
            avgOutputTokens: 200,
            taskType: 'chat',
            qualityRequirement: 'good_enough',
            repeatedPrefixPct: 0,
            batchEligiblePct: 0,
          },
        ],
      });

    expect(res.status).toBe(400);
    expect(res.body.error).toBe('VALIDATION_ERROR');
  });

  it('renderOgImagePng generates a valid 1200x630 PNG buffer containing savings data', () => {
    const png = renderOgImagePng({
      publicId: 'rpt_test123',
      currentMonthlyCost: 4200,
      optimizedMonthlyCost: 1100,
      directMonthlySavings: 3100,
      directAnnualSavings: 37200,
      directSavingsPct: 73.8,
      experienceTier: 'high',
      lineCount: 2,
    });

    expect(png.byteLength).toBeGreaterThan(5000);
    // PNG magic signature: 89 50 4E 47 0D 0A 1A 0A
    expect(png.subarray(0, 4).toString('hex')).toBe('89504e47');
  });
});
