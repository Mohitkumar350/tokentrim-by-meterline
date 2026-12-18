import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { nanoid } from 'nanoid';
import { Prisma } from '@prisma/client';
import {
  ModelPricingUnavailableError,
  calculatePortfolioCost,
  createReportRequestSchema,
} from '@tokentrim/shared';
import { env } from '../config/env.js';
import { getPrisma } from '../lib/prisma.js';
import { sendReportEmail } from '../lib/resend.js';
import { renderOgImagePng } from '../services/ogImage.js';

export const reportsRouter = Router();

export const reportCreateRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 15,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: 'RATE_LIMIT_EXCEEDED',
    message: 'Too many report save requests from this IP. Please try again in 15 minutes.',
  },
});

function formatUsd(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: amount >= 100 ? 0 : 2,
  }).format(amount);
}

function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

reportsRouter.post('/reports', reportCreateRateLimiter, async (req, res, next) => {
  const parsed = createReportRequestSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: 'VALIDATION_ERROR',
      message: parsed.error.issues[0]?.message ?? 'Invalid report submission.',
      issues: parsed.error.issues,
    });
    return;
  }

  const prisma = getPrisma();
  if (!prisma) {
    res.status(503).json({
      error: 'DATABASE_NOT_CONFIGURED',
      message:
        'Database storage is not configured yet (DATABASE_URL missing). Configure PostgreSQL/Neon to save and share reports.',
    });
    return;
  }

  try {
    const result = calculatePortfolioCost(parsed.data.lines, parsed.data.options);
    const normalizedEmail = parsed.data.email.trim().toLowerCase();
    const publicId = `rpt_${nanoid(10)}`;

    const lead = await prisma.lead.upsert({
      where: { email: normalizedEmail },
      create: {
        email: normalizedEmail,
        companyName: parsed.data.companyName || null,
        jobRole: parsed.data.jobRole || null,
        monthlySpendBand: parsed.data.monthlySpendBand || null,
        wantsMeterlineCall: parsed.data.wantsMeterlineCall,
        wantsPriceAlerts: parsed.data.wantsPriceAlerts,
      },
      update: {
        ...(parsed.data.companyName ? { companyName: parsed.data.companyName } : {}),
        ...(parsed.data.jobRole ? { jobRole: parsed.data.jobRole } : {}),
        ...(parsed.data.monthlySpendBand ? { monthlySpendBand: parsed.data.monthlySpendBand } : {}),
        wantsMeterlineCall: parsed.data.wantsMeterlineCall,
        wantsPriceAlerts: parsed.data.wantsPriceAlerts,
      },
    });

    await prisma.report.create({
      data: {
        publicId,
        leadId: lead.id,
        inputJson: {
          lines: parsed.data.lines,
          options: parsed.data.options ?? {},
        } as unknown as Prisma.InputJsonValue,
        resultJson: result as unknown as Prisma.InputJsonValue,
        currentMonthlyCost: result.summary.currentMonthlyCost,
        optimizedMonthlyCost: result.summary.optimizedMonthlyCost,
        optimizedWithCommittedMonthlyCost: result.summary.optimizedWithCommittedMonthlyCost,
        directMonthlySavings: result.summary.directMonthlySavings,
        totalMonthlySavings: result.summary.totalMonthlySavings,
        directAnnualSavings: result.summary.directAnnualSavings,
        directSavingsPct: result.summary.directSavingsPct,
        experienceTier: result.summary.experienceTier,
      },
    });

    const reportUrl = `${env.FRONTEND_URL.replace(/\/$/, '')}/report/${publicId}`;
    const shareMetaUrl = `${env.PUBLIC_API_URL.replace(/\/$/, '')}/api/reports/${publicId}/share`;

    const emailDelivery = await sendReportEmail({
      to: normalizedEmail,
      reportUrl,
      currentMonthlyCost: result.summary.currentMonthlyCost,
      optimizedMonthlyCost: result.summary.optimizedMonthlyCost,
      directMonthlySavings: result.summary.directMonthlySavings,
      directAnnualSavings: result.summary.directAnnualSavings,
      directSavingsPct: result.summary.directSavingsPct,
      experienceTier: result.summary.experienceTier,
    });

    res.status(201).json({
      publicId,
      reportUrl,
      shareMetaUrl,
      ogImageUrl: `${env.PUBLIC_API_URL.replace(/\/$/, '')}/api/reports/${publicId}/og-image.png`,
      emailDelivery,
      result,
    });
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

/**
 * Public read endpoint. Explicitly selects ONLY non-PII columns so email,
 * companyName, jobRole, and internal DB IDs are never exposed publicly.
 */
reportsRouter.get('/reports/:publicId', async (req, res, next) => {
  const { publicId } = req.params;
  if (!publicId || publicId.length > 40) {
    res.status(400).json({ error: 'INVALID_REPORT_ID', message: 'Invalid report ID.' });
    return;
  }

  const prisma = getPrisma();
  if (!prisma) {
    res.status(503).json({
      error: 'DATABASE_NOT_CONFIGURED',
      message: 'Database storage is not configured on the server.',
    });
    return;
  }

  try {
    const report = await prisma.report.findUnique({
      where: { publicId },
      select: {
        publicId: true,
        resultJson: true,
        createdAt: true,
      },
    });

    if (!report) {
      res.status(404).json({ error: 'REPORT_NOT_FOUND', message: 'Report not found.' });
      return;
    }

    res.json({
      publicId: report.publicId,
      createdAt: report.createdAt,
      result: report.resultJson,
      ogImageUrl: `${env.PUBLIC_API_URL.replace(/\/$/, '')}/api/reports/${report.publicId}/og-image.png`,
      shareMetaUrl: `${env.PUBLIC_API_URL.replace(/\/$/, '')}/api/reports/${report.publicId}/share`,
    });
  } catch (err) {
    next(err);
  }
});

reportsRouter.get('/reports/:publicId/og-image.png', async (req, res, next) => {
  const { publicId } = req.params;
  const prisma = getPrisma();
  if (!prisma) {
    res.status(503).send('Database not configured');
    return;
  }

  try {
    const report = await prisma.report.findUnique({
      where: { publicId },
      select: {
        publicId: true,
        currentMonthlyCost: true,
        optimizedMonthlyCost: true,
        directMonthlySavings: true,
        directAnnualSavings: true,
        directSavingsPct: true,
        experienceTier: true,
        resultJson: true,
      },
    });

    if (!report) {
      res.status(404).send('Report not found');
      return;
    }

    const parsedResult = report.resultJson as { lines?: unknown[] } | null;
    const lineCount = Array.isArray(parsedResult?.lines) ? parsedResult.lines.length : 1;

    const pngBuffer = renderOgImagePng({
      publicId: report.publicId,
      currentMonthlyCost: report.currentMonthlyCost,
      optimizedMonthlyCost: report.optimizedMonthlyCost,
      directMonthlySavings: report.directMonthlySavings,
      directAnnualSavings: report.directAnnualSavings,
      directSavingsPct: report.directSavingsPct,
      experienceTier: report.experienceTier,
      lineCount,
    });

    res.setHeader('Content-Type', 'image/png');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.send(pngBuffer);
  } catch (err) {
    next(err);
  }
});

reportsRouter.get('/reports/:publicId/share', async (req, res, next) => {
  const { publicId } = req.params;
  const prisma = getPrisma();
  if (!prisma) {
    res.status(503).send('Database not configured');
    return;
  }

  try {
    const report = await prisma.report.findUnique({
      where: { publicId },
      select: {
        publicId: true,
        currentMonthlyCost: true,
        optimizedMonthlyCost: true,
        directMonthlySavings: true,
        directAnnualSavings: true,
        directSavingsPct: true,
        experienceTier: true,
      },
    });

    if (!report) {
      res.status(404).send('Report not found');
      return;
    }

    const frontendReportUrl = `${env.FRONTEND_URL.replace(/\/$/, '')}/report/${report.publicId}`;
    const ogImageUrl = `${env.PUBLIC_API_URL.replace(/\/$/, '')}/api/reports/${report.publicId}/og-image.png`;
    const shareUrl = `${env.PUBLIC_API_URL.replace(/\/$/, '')}/api/reports/${report.publicId}/share`;

    const title =
      report.experienceTier === 'low'
        ? `TokenTrim Audit: LLM Stack Already Optimized (${formatUsd(report.currentMonthlyCost)}/mo)`
        : `Save ${formatUsd(report.directMonthlySavings)}/mo (${report.directSavingsPct}% off) — TokenTrim LLM Audit`;
    const description =
      report.experienceTier === 'low'
        ? `Deterministic audit across model tiering, caching, batch, and routing shows this workload is near the cost floor.`
        : `Projected ${formatUsd(report.directAnnualSavings)}/yr savings: ${formatUsd(report.currentMonthlyCost)}/mo -> ${formatUsd(report.optimizedMonthlyCost)}/mo via deterministic optimization.`;

    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.send(`<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${escapeHtml(title)}</title>
  <meta name="description" content="${escapeHtml(description)}" />
  <meta property="og:type" content="website" />
  <meta property="og:title" content="${escapeHtml(title)}" />
  <meta property="og:description" content="${escapeHtml(description)}" />
  <meta property="og:url" content="${escapeHtml(shareUrl)}" />
  <meta property="og:image" content="${escapeHtml(ogImageUrl)}" />
  <meta property="og:image:width" content="1200" />
  <meta property="og:image:height" content="630" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${escapeHtml(title)}" />
  <meta name="twitter:description" content="${escapeHtml(description)}" />
  <meta name="twitter:image" content="${escapeHtml(ogImageUrl)}" />
  <meta http-equiv="refresh" content="0; url=${escapeHtml(frontendReportUrl)}" />
</head>
<body style="font-family: sans-serif; padding: 40px; color: #0f172a;">
  <p>Redirecting to report <a href="${escapeHtml(frontendReportUrl)}">${escapeHtml(report.publicId)}</a>...</p>
</body>
</html>`);
  } catch (err) {
    next(err);
  }
});
