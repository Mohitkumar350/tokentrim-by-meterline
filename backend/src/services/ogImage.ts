import { Resvg } from '@resvg/resvg-js';

export interface OgImageData {
  publicId: string;
  currentMonthlyCost: number;
  optimizedMonthlyCost: number;
  directMonthlySavings: number;
  directAnnualSavings: number;
  directSavingsPct: number;
  experienceTier: string;
  lineCount: number;
}

function formatUsd(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: amount >= 100 ? 0 : 2,
  }).format(amount);
}

function escapeXml(text: string): string {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');
}

export function buildOgSvg(data: OgImageData): string {
  const isLow = data.experienceTier === 'low';
  const headlineValue = isLow
    ? `${formatUsd(data.currentMonthlyCost)}/mo`
    : `${formatUsd(data.directMonthlySavings)}/mo`;
  const headlineLabel = isLow
    ? 'Already Efficient LLM Stack'
    : `Estimated LLM Savings (${data.directSavingsPct}% reduction)`;
  const subMetric = isLow
    ? `${data.lineCount} workload${data.lineCount === 1 ? '' : 's'} audited — near cost floor`
    : `${formatUsd(data.directAnnualSavings)}/yr annual savings • ${formatUsd(data.currentMonthlyCost)} -> ${formatUsd(data.optimizedMonthlyCost)}/mo`;

  return `
<svg width="1200" height="630" viewBox="0 0 1200 630" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="bgGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#0F172A" />
      <stop offset="100%" stop-color="#112A3E" />
    </linearGradient>
    <linearGradient id="accentGrad" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#14B8A6" />
      <stop offset="100%" stop-color="#10B981" />
    </linearGradient>
  </defs>
  <rect width="1200" height="630" fill="url(#bgGrad)" />
  <rect x="0" y="0" width="1200" height="10" fill="url(#accentGrad)" />
  <circle cx="1060" cy="110" r="220" fill="#14B8A6" fill-opacity="0.08" />
  <circle cx="160" cy="540" r="180" fill="#10B981" fill-opacity="0.06" />

  <rect x="72" y="64" width="290" height="44" rx="22" fill="#1E293B" stroke="#334155" stroke-width="1.5" />
  <circle cx="100" cy="86" r="7" fill="#14B8A6" />
  <text x="120" y="92" font-family="DejaVu Sans, Arial, sans-serif" font-size="18" font-weight="700" fill="#F8FAFC">
    TokenTrim by Meterline
  </text>

  <text x="72" y="185" font-family="DejaVu Sans, Arial, sans-serif" font-size="28" font-weight="600" fill="#5EEAD4">
    ${escapeXml(headlineLabel)}
  </text>

  <text x="72" y="310" font-family="DejaVu Sans, Arial, sans-serif" font-size="108" font-weight="700" fill="#FFFFFF">
    ${escapeXml(headlineValue)}
  </text>

  <text x="72" y="382" font-family="DejaVu Sans, Arial, sans-serif" font-size="28" font-weight="400" fill="#CBD5E1">
    ${escapeXml(subMetric)}
  </text>

  <rect x="72" y="450" width="1056" height="108" rx="16" fill="#1E293B" stroke="#334155" stroke-width="1.5" />
  <text x="108" y="495" font-family="DejaVu Sans, Arial, sans-serif" font-size="20" font-weight="600" fill="#94A3B8">
    Deterministic Audit • Model Tiering • Prompt Caching • Batch API • Smart Routing
  </text>
  <text x="108" y="532" font-family="DejaVu Sans, Arial, sans-serif" font-size="22" font-weight="700" fill="#5EEAD4">
    Report ID: ${escapeXml(data.publicId)}
  </text>
  <text x="1092" y="532" text-anchor="end" font-family="DejaVu Sans, Arial, sans-serif" font-size="20" font-weight="600" fill="#E2E8F0">
    ${data.lineCount} Workload${data.lineCount === 1 ? '' : 's'} Analyzed
  </text>
</svg>`.trim();
}

export function renderOgImagePng(data: OgImageData): Buffer {
  const svg = buildOgSvg(data);
  const resvg = new Resvg(svg, {
    fitTo: {
      mode: 'width',
      value: 1200,
    },
  });
  const rendered = resvg.render();
  return Buffer.from(rendered.asPng());
}
