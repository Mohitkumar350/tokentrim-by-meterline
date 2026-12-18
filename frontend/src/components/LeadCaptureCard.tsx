import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  Check,
  Copy,
  ExternalLink,
  Loader2,
  Mail,
  Share2,
} from 'lucide-react';
import type {
  CalculationOptions,
  SavingsExperienceTier,
  WorkloadLineInput,
} from '@tokentrim/shared';
import { saveAndShareReport, type CreateReportResponse } from '../lib/api';

const SPEND_BANDS = [
  '< $500/mo',
  '$500 – $2,000/mo',
  '$2,000 – $10,000/mo',
  '$10,000 – $50,000/mo',
  '$50,000+/mo',
];

interface LeadCaptureCardProps {
  lines: WorkloadLineInput[];
  options: CalculationOptions;
  experienceTier: SavingsExperienceTier;
}

export function LeadCaptureCard({
  lines,
  options,
  experienceTier,
}: LeadCaptureCardProps) {
  const [email, setEmail] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [jobRole, setJobRole] = useState('');
  const [monthlySpendBand, setMonthlySpendBand] = useState('');
  const [wantsMeterlineCall, setWantsMeterlineCall] = useState(
    experienceTier === 'high',
  );
  const [wantsPriceAlerts, setWantsPriceAlerts] = useState(
    experienceTier === 'low',
  );
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [savedReport, setSavedReport] = useState<CreateReportResponse | null>(null);
  const [copied, setCopied] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSubmitting(true);

    try {
      const response = await saveAndShareReport({
        email: email.trim(),
        companyName: companyName.trim() || undefined,
        jobRole: jobRole.trim() || undefined,
        monthlySpendBand: monthlySpendBand || undefined,
        wantsMeterlineCall,
        wantsPriceAlerts,
        lines,
        options,
      });
      setSavedReport(response);
    } catch (err: unknown) {
      const apiErr = err as { response?: { data?: { message?: string } } };
      setErrorMsg(
        apiErr?.response?.data?.message ||
          'Could not save report. Ensure the backend database (DATABASE_URL) is connected.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopy = async () => {
    if (!savedReport) return;
    const shareUrl = `${window.location.origin}/report/${savedReport.publicId}`;
    await navigator.clipboard.writeText(shareUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (savedReport) {
    const localPublicPath = `/report/${savedReport.publicId}`;
    const fullShareUrl = `${window.location.origin}${localPublicPath}`;

    return (
      <section
        id="save-report"
        className="rounded-2xl border border-teal-300 bg-gradient-to-br from-teal-50 via-white to-emerald-50 p-6 shadow-sm"
      >
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-600 text-white">
            <Share2 className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="flex-1">
            <h3 className="text-lg font-bold text-slate-900">
              Report saved &amp; ready to share
            </h3>
            <p className="mt-1 text-sm text-slate-600">
              {savedReport.emailDelivery.status === 'sent'
                ? 'We emailed a copy of this link to your inbox.'
                : 'Your report is saved with a public URL. (Email delivery was skipped because RESEND_API_KEY is not configured.)'}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Privacy note: Your email, company name, and job role are stripped from the public report page.
            </p>

            <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-center">
              <input
                type="text"
                readOnly
                value={fullShareUrl}
                aria-label="Shareable report URL"
                className="flex-1 rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 font-mono text-xs text-slate-800"
              />
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 transition hover:bg-slate-50"
              >
                {copied ? (
                  <>
                    <Check className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4" aria-hidden="true" />
                    Copy Link
                  </>
                )}
              </button>
              <Link
                to={localPublicPath}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-teal-800"
              >
                Open Public Report
                <ExternalLink className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section
      id="save-report"
      className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-7"
    >
      <div className="max-w-2xl">
        <div className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
          <Mail className="h-3.5 w-3.5 text-teal-600" aria-hidden="true" />
          Save &amp; Share Report
        </div>
        <h3 className="mt-2 text-xl font-bold text-slate-900">
          {experienceTier === 'low'
            ? 'Save this audit or get price-drop alerts for your stack'
            : 'Email yourself this report & generate a shareable public URL'}
        </h3>
        <p className="mt-1 text-sm text-slate-600">
          We&apos;ll email you a permanent link and generate a clean public report URL (with your email and company name stripped) you can share in Slack or with your CTO.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="mt-5 space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="lead-email"
              className="block text-xs font-semibold uppercase tracking-wide text-slate-600"
            >
              Email Address <span className="text-rose-600">*</span>
            </label>
            <input
              id="lead-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="alex@company.com"
              className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-500/20"
            />
          </div>
          <div>
            <label
              htmlFor="lead-company"
              className="block text-xs font-semibold uppercase tracking-wide text-slate-600"
            >
              Company Name (Optional)
            </label>
            <input
              id="lead-company"
              type="text"
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              placeholder="Acme AI"
              className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-500/20"
            />
          </div>
          <div>
            <label
              htmlFor="lead-role"
              className="block text-xs font-semibold uppercase tracking-wide text-slate-600"
            >
              Job Role (Optional)
            </label>
            <input
              id="lead-role"
              type="text"
              value={jobRole}
              onChange={(e) => setJobRole(e.target.value)}
              placeholder="VP Engineering / Staff Engineer"
              className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-500/20"
            />
          </div>
          <div>
            <label
              htmlFor="lead-band"
              className="block text-xs font-semibold uppercase tracking-wide text-slate-600"
            >
              Monthly LLM Spend Band (Optional)
            </label>
            <select
              id="lead-band"
              value={monthlySpendBand}
              onChange={(e) => setMonthlySpendBand(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-500/20"
            >
              <option value="">Select spend band...</option>
              {SPEND_BANDS.map((band) => (
                <option key={band} value={band}>
                  {band}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex flex-col gap-2 pt-1 text-sm text-slate-700">
          {experienceTier !== 'low' && (
            <label className="flex items-center gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={wantsMeterlineCall}
                onChange={(e) => setWantsMeterlineCall(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 accent-teal-600"
              />
              <span>
                Interested in a 15-minute Meterline call to evaluate committed-capacity discounts (20% off list)
              </span>
            </label>
          )}
          <label className="flex items-center gap-2.5 cursor-pointer">
            <input
              type="checkbox"
              checked={wantsPriceAlerts}
              onChange={(e) => setWantsPriceAlerts(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 accent-teal-600"
            />
            <span>
              Tell me when providers drop prices or release cheaper models for my stack
            </span>
          </label>
        </div>

        {errorMsg && (
          <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700">
            {errorMsg}
          </p>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
          <p className="text-xs text-slate-500">
            No spam. Public reports never expose your email or company name.
          </p>
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
            {submitting ? 'Saving Report...' : 'Save & Email Report'}
          </button>
        </div>
      </form>
    </section>
  );
}
