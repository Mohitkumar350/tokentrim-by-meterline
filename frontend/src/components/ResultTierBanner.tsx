import { ArrowUpRight, Bell, CheckCircle2, ShieldCheck, Zap } from 'lucide-react';
import type { CalculationResult } from '@tokentrim/shared';
import { formatUsd } from '../lib/format';

interface ResultTierBannerProps {
  summary: CalculationResult['summary'];
  onFocusLeadForm?: () => void;
}

export function ResultTierBanner({ summary, onFocusLeadForm }: ResultTierBannerProps) {
  if (summary.experienceTier === 'high') {
    return (
      <div className="rounded-2xl border border-teal-500/30 bg-gradient-to-br from-slate-900 via-slate-900 to-teal-950 p-6 text-white shadow-lg sm:p-7">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-teal-500/20 px-3 py-1 text-xs font-semibold text-teal-300">
              <Zap className="h-3.5 w-3.5" aria-hidden="true" />
              High-Savings Opportunity (&gt; $1,000/mo)
            </div>
            <h2 className="mt-3 text-2xl font-bold tracking-tight">
              Unlock an extra{' '}
              <span className="text-teal-300">
                {formatUsd(summary.committedCapacityMonthlySavings)}/mo
              </span>{' '}
              with Meterline Committed Capacity
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-300">
              On top of your {formatUsd(summary.directMonthlySavings)}/mo in direct engineering optimizations, Meterline&apos;s committed-use API capacity and smart routing gateway can cut your remaining {formatUsd(summary.optimizedMonthlyCost)}/mo bill by an assumed 20% ({formatUsd(summary.totalAnnualSavings)}/yr total).
            </p>
            <p className="mt-2 text-xs text-slate-400">
              {summary.committedCapacityDisclosure}
            </p>
          </div>
          {onFocusLeadForm && (
            <div className="shrink-0">
              <button
                type="button"
                onClick={onFocusLeadForm}
                className="inline-flex items-center gap-2 rounded-xl bg-teal-500 px-5 py-3 text-sm font-bold text-slate-950 shadow-sm transition hover:bg-teal-400"
              >
                Save Report &amp; Book Meterline Call
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }

  if (summary.experienceTier === 'low') {
    return (
      <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-6 shadow-sm">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3.5">
            <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
              <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Your current setup is already efficient
              </h2>
              <p className="mt-1 text-sm text-slate-700">
                At {formatUsd(summary.directMonthlySavings)}/mo in estimated direct savings, there is no big hidden waste to chase today. We don&apos;t fabricate savings—instead, you can sign up below and we&apos;ll notify you when providers cut prices for your stack.
              </p>
            </div>
          </div>
          {onFocusLeadForm && (
            <button
              type="button"
              onClick={onFocusLeadForm}
              className="inline-flex shrink-0 items-center gap-2 rounded-xl border border-emerald-300 bg-white px-4 py-2.5 text-sm font-semibold text-emerald-800 shadow-sm transition hover:bg-emerald-100/50"
            >
              <Bell className="h-4 w-4" aria-hidden="true" />
              Notify me on price drops
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-start gap-3">
        <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
          <ShieldCheck className="h-5 w-5" aria-hidden="true" />
        </div>
        <div>
          <h2 className="text-base font-bold text-slate-900">
            Practical savings without compromising quality
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Your workloads have {formatUsd(summary.directMonthlySavings)}/mo ({summary.directSavingsPct}%) in concrete savings via model tiering, caching, batching, and routing—plus an optional {formatUsd(summary.committedCapacityMonthlySavings)}/mo under Meterline&apos;s assumed 20% committed capacity discount.
          </p>
        </div>
      </div>
    </div>
  );
}
