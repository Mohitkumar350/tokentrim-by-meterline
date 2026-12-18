import { Resend } from 'resend';
import { env } from '../config/env.js';

export interface SendReportEmailParams {
  to: string;
  reportUrl: string;
  currentMonthlyCost: number;
  optimizedMonthlyCost: number;
  directMonthlySavings: number;
  directAnnualSavings: number;
  directSavingsPct: number;
  experienceTier: string;
}

export interface EmailDeliveryResult {
  status: 'sent' | 'skipped_no_api_key' | 'failed';
  messageId?: string;
  error?: string;
}

function formatUsd(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: amount >= 100 ? 0 : 2,
  }).format(amount);
}

export async function sendReportEmail(
  params: SendReportEmailParams,
): Promise<EmailDeliveryResult> {
  if (!env.RESEND_API_KEY || env.RESEND_API_KEY.trim().length === 0) {
    return {
      status: 'skipped_no_api_key',
      error: 'RESEND_API_KEY is not configured; email delivery was skipped.',
    };
  }

  const resend = new Resend(env.RESEND_API_KEY);
  const savingsText = formatUsd(params.directMonthlySavings);
  const annualText = formatUsd(params.directAnnualSavings);
  const currentText = formatUsd(params.currentMonthlyCost);
  const optimizedText = formatUsd(params.optimizedMonthlyCost);

  const subject =
    params.experienceTier === 'low'
      ? `Your TokenTrim LLM Cost Audit (${currentText}/mo)`
      : `Your TokenTrim Audit: Save ${savingsText}/mo (${annualText}/yr)`;

  const html = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 600px; margin: 0 auto; padding: 32px 24px; color: #0f172a; background: #ffffff;">
      <div style="border-bottom: 2px solid #0d9488; padding-bottom: 16px; margin-bottom: 24px;">
        <span style="font-weight: 700; font-size: 18px; color: #0f172a;">TokenTrim</span>
        <span style="color: #64748b; font-size: 14px; margin-left: 8px;">by Meterline</span>
      </div>
      <h1 style="font-size: 22px; margin: 0 0 12px 0; color: #0f172a;">Your LLM Cost Optimization Report is ready</h1>
      <p style="font-size: 15px; line-height: 1.6; color: #334155; margin: 0 0 24px 0;">
        Here is your saved deterministic breakdown across model tiering, prompt caching, batch pricing, and intelligent routing:
      </p>
      <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 20px; margin-bottom: 24px;">
        <table style="width: 100%; border-collapse: collapse;">
          <tr>
            <td style="padding: 6px 0; color: #64748b; font-size: 14px;">Current monthly spend</td>
            <td style="padding: 6px 0; text-align: right; font-weight: 600; font-size: 15px;">${currentText}/mo</td>
          </tr>
          <tr>
            <td style="padding: 6px 0; color: #64748b; font-size: 14px;">Optimized monthly spend</td>
            <td style="padding: 6px 0; text-align: right; font-weight: 600; font-size: 15px;">${optimizedText}/mo</td>
          </tr>
          <tr>
            <td style="padding: 10px 0 0 0; border-top: 1px solid #e2e8f0; color: #0f766e; font-weight: 700; font-size: 15px;">Estimated direct savings</td>
            <td style="padding: 10px 0 0 0; border-top: 1px solid #e2e8f0; text-align: right; color: #0f766e; font-weight: 700; font-size: 18px;">${savingsText}/mo (${params.directSavingsPct}%)</td>
          </tr>
        </table>
      </div>
      <a href="${params.reportUrl}" style="display: inline-block; background: #0d9488; color: #ffffff; text-decoration: none; font-weight: 600; font-size: 15px; padding: 12px 24px; border-radius: 8px;">
        View Full Public Report &rarr;
      </a>
      <p style="font-size: 13px; color: #64748b; margin-top: 24px; line-height: 1.5;">
        Shareable link (no email or company details are shown publicly):<br />
        <a href="${params.reportUrl}" style="color: #0d9488;">${params.reportUrl}</a>
      </p>
    </div>
  `;

  const text = [
    'TokenTrim by Meterline — Your LLM Cost Optimization Report',
    '',
    `Current monthly spend: ${currentText}/mo`,
    `Optimized monthly spend: ${optimizedText}/mo`,
    `Estimated direct savings: ${savingsText}/mo (${annualText}/yr, ${params.directSavingsPct}%)`,
    '',
    `View your shareable report: ${params.reportUrl}`,
  ].join('\n');

  try {
    const response = await resend.emails.send({
      from: env.RESEND_FROM_EMAIL,
      to: params.to,
      subject,
      html,
      text,
    });

    if (response.error) {
      return {
        status: 'failed',
        error: response.error.message,
      };
    }

    return {
      status: 'sent',
      messageId: response.data?.id,
    };
  } catch (err) {
    return {
      status: 'failed',
      error: err instanceof Error ? err.message : 'Unknown Resend error',
    };
  }
}
