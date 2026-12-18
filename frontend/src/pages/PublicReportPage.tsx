import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  Check,
  Copy,
  Loader2,
  ShieldCheck,
  TrendingDown,
} from 'lucide-react';
import { TASK_TYPE_LABELS } from '@tokentrim/shared';
import { fetchPublicReport, type PublicReportResponse } from '../lib/api';
import { formatNumber, formatTokens, formatUsd } from '../lib/format';
import { LeverChart } from '../components/LeverChart';
import { ModelComparisonTable } from '../components/ModelComparisonTable';

export function PublicReportPage() {
  const { reportId } = useParams<{ reportId: string }>();
  const [data, setData] = useState<PublicReportResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!reportId) return;
    let active = true;
    setLoading(true);
    setError(null);

    fetchPublicReport(reportId)
      .then((res) => {
        if (!active) return;
        setData(res);

        const { summary } = res.result;
        const title =
          summary.experienceTier === 'low'
            ? `TokenTrim Audit: Efficient Stack (${formatUsd(summary.currentMonthlyCost)}/mo)`
            : `Save ${formatUsd(summary.directMonthlySavings)}/mo (${summary.directSavingsPct}% off) — TokenTrim Report`;
        document.title = title;

        const setMeta = (selector: string, attr: string, value: string) => {
          let el = document.head.querySelector(selector);
          if (!el) {
            el = document.createElement('meta');
            const [key, val] = attr.split('=');
            el.setAttribute(key, val);
            document.head.appendChild(el);
          }
          el.setAttribute('content', value);
        };

        setMeta('meta[property="og:title"]', 'property=og:title', title);
        setMeta('meta[property="og:image"]', 'property=og:image', res.ogImageUrl);
        setMeta('meta[name="twitter:title"]', 'name=twitter:title', title);
        setMeta('meta[name="twitter:image"]', 'name=twitter:image', res.ogImageUrl);
      })
      .catch((err: unknown) => {
        if (!active) return;
        const apiErr = err as { response?: { data?: { message?: string } } };
        setError(apiErr?.response?.data?.message || 'Report not found or database unavailable.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [reportId]);

  const handleCopyShareUrl = async () => {
    if (!data) return;
    await navigator.clipboard.writeText(data.shareMetaUrl || window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (loading) {
    return (
      <div className="flex min-h-[50vh] flex-col items-center justify-center gap-3 px-4">
        <Loader2 className="h-8 w-8 animate-spin text-teal-600" aria-hidden="true" />
        <p className="text-sm font-medium text-slate-600">Loading public report...</p>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-50 text-rose-600">
          <AlertCircle className="h-6 w-6" aria-hidden="true" />
        </div>
        <h1 className="mt-4 text-2xl font-bold text-slate-900">Report Unavailable</h1>
        <p className="mt-2 text-sm text-slate-600">{error}</p>
        <Link
          to="/calculator"
          className="mt-6 inline-flex items-center gap-2 rounded-xl bg-teal-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-teal-800"
        >
          Run Your Own Audit
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>
    );
  }

  const { result } = data;
  const { summary, lines } = result;

  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 py-10 sm:px-6 sm:py-12">
      {/* Public Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-800">
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            Public Anonymized Report • ID {data.publicId}
          </div>
          <h1 className="mt-2 text-2xl font-extrabold text-slate-900 sm:text-3xl">
            LLM Cost Optimization Audit
          </h1>
          <p className="mt-1 text-xs text-slate-500">
            Generated {new Date(data.createdAt).toLocaleDateString()} • Email &amp; private company metadata stripped
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleCopyShareUrl}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            {copied ? (
              <>
                <Check className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                Copied Rich Share URL
              </>
            ) : (
              <>
                <Copy className="h-4 w-4" aria-hidden="true" />
                Copy Rich Share URL
              </>
            )}
          </button>
          <Link
            to="/calculator"
            className="inline-flex items-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-800"
          >
            Audit Your Own Stack
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </div>

      {/* Headline Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-xs font-semibold uppercase text-slate-500">Current Spend</p>
          <p className="mt-2 font-mono text-3xl font-extrabold text-slate-900">
            {formatUsd(summary.currentMonthlyCost)}
          </p>
          <p className="mt-1 text-xs text-slate-500">per month</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-xs font-semibold uppercase text-slate-500">Optimized Spend</p>
          <p className="mt-2 font-mono text-3xl font-extrabold text-teal-700">
            {formatUsd(summary.optimizedMonthlyCost)}
          </p>
          <p className="mt-1 text-xs text-slate-500">per month</p>
        </div>
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-5 shadow-sm">
          <p className="text-xs font-semibold uppercase text-emerald-800">Monthly Savings</p>
          <p className="mt-2 font-mono text-3xl font-extrabold text-emerald-700">
            {formatUsd(summary.directMonthlySavings)}
          </p>
          <p className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-emerald-800">
            <TrendingDown className="h-3.5 w-3.5" aria-hidden="true" />
            {summary.directSavingsPct}% savings
          </p>
        </div>
        <div className="rounded-2xl bg-slate-900 p-5 text-white shadow-sm">
          <p className="text-xs font-semibold uppercase text-slate-400">Annual Savings</p>
          <p className="mt-2 font-mono text-3xl font-extrabold text-teal-300">
            {formatUsd(summary.directAnnualSavings)}
          </p>
          <p className="mt-1 text-xs text-slate-300">per year</p>
        </div>
      </div>

      {/* Chart + Social Card Preview */}
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-2">
          <h2 className="text-lg font-bold text-slate-900">
            Savings Contribution by Lever
          </h2>
          <div className="mt-4">
            <LeverChart
              downgrade={summary.leverTotals.downgrade}
              caching={summary.leverTotals.caching}
              batch={summary.leverTotals.batch}
              routing={summary.leverTotals.routing}
              committedCapacity={summary.leverTotals.committedCapacity}
              showCommitted={summary.committedCapacityMonthlySavings > 0}
            />
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="text-sm font-bold text-slate-900">
            Dynamic Open Graph Card Preview
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Rendered server-side as a 1200&times;630 PNG for X/Twitter, Slack, and LinkedIn previews.
          </p>
          <div className="mt-3 overflow-hidden rounded-xl border border-slate-200">
            <img
              src={data.ogImageUrl}
              alt={`Open Graph savings card showing ${formatUsd(summary.directMonthlySavings)}/mo savings`}
              className="w-full object-cover"
            />
          </div>
        </div>
      </div>

      {/* Workload Lines */}
      <div className="space-y-5">
        <h2 className="text-xl font-bold text-slate-900">Workload Recommendations</h2>
        {lines.map((line) => (
          <div
            key={line.lineId}
            className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  {line.label} ({TASK_TYPE_LABELS[line.taskType]})
                </h3>
                <p className="text-xs text-slate-500">
                  {formatNumber(line.monthlyRequests)} req/mo •{' '}
                  {formatTokens(line.monthlyInputTokens)} input •{' '}
                  {formatTokens(line.monthlyOutputTokens)} output
                </p>
              </div>
              <div className="text-right font-mono text-sm">
                <span className="text-slate-500">{line.currentModelName}</span> &rarr;{' '}
                <span className="font-bold text-teal-700">{line.recommendedModelName}</span>{' '}
                <span className="ml-2 rounded-full bg-emerald-50 px-2.5 py-0.5 font-bold text-emerald-700">
                  -{formatUsd(line.directMonthlySavings)}/mo
                </span>
              </div>
            </div>
            <p className="mt-3 text-sm text-slate-700">{line.reason}</p>
            <div className="mt-4">
              <ModelComparisonTable options={line.topOptions} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
