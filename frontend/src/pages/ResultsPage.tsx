import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Calculator,
  Info,
  SlidersHorizontal,
  TrendingDown,
} from 'lucide-react';
import { TASK_TYPE_LABELS, type CalculationResult } from '@tokentrim/shared';
import { calculateCosts } from '../lib/api';
import { formatNumber, formatTokens, formatUsd } from '../lib/format';
import {
  loadLastResult,
  loadWorkloadState,
  saveLastResult,
  saveWorkloadState,
} from '../lib/storage';
import { LeverChart } from '../components/LeverChart';
import { ModelComparisonTable } from '../components/ModelComparisonTable';
import { ResultTierBanner } from '../components/ResultTierBanner';
import { LeadCaptureCard } from '../components/LeadCaptureCard';

export function ResultsPage() {
  const workloadState = loadWorkloadState();
  const [result, setResult] = useState<CalculationResult | null>(() => loadLastResult());
  const [routingPct, setRoutingPct] = useState<number>(
    result?.summary.routingAssumedPct ?? workloadState.options.routingEasyPct ?? 40,
  );
  const [recalculating, setRecalculating] = useState(false);

  const handleRoutingAdjust = async (nextPct: number) => {
    setRoutingPct(nextPct);
    const updatedOptions = { ...workloadState.options, routingEasyPct: nextPct };
    saveWorkloadState({ lines: workloadState.lines, options: updatedOptions });
    setRecalculating(true);
    try {
      const updated = await calculateCosts(workloadState.lines, updatedOptions);
      setResult(updated);
      saveLastResult(updated);
    } finally {
      setRecalculating(false);
    }
  };

  const scrollToLeadForm = () => {
    const el = document.getElementById('save-report');
    el?.scrollIntoView({ behavior: 'smooth' });
  };

  if (!result) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20 text-center sm:px-6">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-teal-50 text-teal-700">
          <Calculator className="h-7 w-7" aria-hidden="true" />
        </div>
        <h1 className="mt-4 text-2xl font-bold text-slate-900">
          No calculation results yet
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          Enter your LLM workloads in the calculator first to generate a deterministic savings audit.
        </p>
        <Link
          to="/calculator"
          className="mt-6 inline-flex items-center gap-2 rounded-xl bg-teal-700 px-5 py-3 text-sm font-semibold text-white transition hover:bg-teal-800"
        >
          Go to Cost Calculator
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>
    );
  }

  const { summary, lines } = result;

  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 py-10 sm:px-6 sm:py-12">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link
            to="/calculator"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal-700 hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Edit workloads
          </Link>
          <h1 className="mt-1.5 text-3xl font-extrabold tracking-tight text-slate-900">
            Your LLM Cost Optimization Report
          </h1>
        </div>
        <button
          type="button"
          onClick={scrollToLeadForm}
          className="rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-800"
        >
          Save &amp; Share Report
        </button>
      </div>

      {/* Headline Big Numbers */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Current Monthly Spend
          </p>
          <p className="mt-2 font-mono text-3xl font-extrabold text-slate-900">
            {formatUsd(summary.currentMonthlyCost)}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {formatUsd(summary.currentMonthlyCost * 12)}/yr baseline
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Optimized Monthly Spend
          </p>
          <p className="mt-2 font-mono text-3xl font-extrabold text-teal-700">
            {formatUsd(summary.optimizedMonthlyCost)}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {summary.committedCapacityMonthlySavings > 0
              ? `${formatUsd(summary.optimizedWithCommittedMonthlyCost)}/mo with Meterline`
              : 'After engineering optimizations'}
          </p>
        </div>

        <div className="rounded-2xl border border-emerald-200 bg-gradient-to-br from-emerald-50 to-teal-50/70 p-5 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wide text-emerald-800">
            Monthly Savings
          </p>
          <p className="mt-2 font-mono text-3xl font-extrabold text-emerald-700">
            {formatUsd(summary.directMonthlySavings)}
          </p>
          <p className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-emerald-800">
            <TrendingDown className="h-3.5 w-3.5" aria-hidden="true" />
            {summary.directSavingsPct}% direct reduction
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-slate-900 p-5 text-white shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
            Annual Savings
          </p>
          <p className="mt-2 font-mono text-3xl font-extrabold text-teal-300">
            {formatUsd(summary.directAnnualSavings)}
          </p>
          <p className="mt-1 text-xs text-slate-300">
            {summary.committedCapacityMonthlySavings > 0
              ? `Up to ${formatUsd(summary.totalAnnualSavings)}/yr with Meterline`
              : 'Direct engineering savings'}
          </p>
        </div>
      </div>

      {/* Experience Tier Banner (High >$1,000, Moderate, Low <$50) */}
      <ResultTierBanner summary={summary} onFocusLeadForm={scrollToLeadForm} />

      {/* Chart + Routing Control */}
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Monthly Savings by Optimization Lever
              </h2>
              <p className="text-xs text-slate-500">
                Applied sequentially (Downgrade &rarr; Caching &rarr; Batch &rarr; Routing &rarr; Committed Capacity) so zero dollars are double-counted.
              </p>
            </div>
          </div>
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

        <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div>
            <div className="flex items-center gap-2">
              <SlidersHorizontal className="h-4 w-4 text-teal-700" aria-hidden="true" />
              <h2 className="text-base font-bold text-slate-900">
                Routing Split Sensitivity
              </h2>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-slate-600">
              {summary.routingRationale}
            </p>
            <div className="mt-5">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
                <span>Easy requests routed</span>
                <span className="font-mono text-teal-700">
                  {routingPct}% {recalculating ? '(updating...)' : ''}
                </span>
              </div>
              <input
                type="range"
                aria-label="Adjust easy requests routed percentage"
                min={0}
                max={70}
                step={5}
                value={routingPct}
                onChange={(e) => void handleRoutingAdjust(Number(e.target.value))}
                className="mt-2 h-2 w-full cursor-pointer accent-teal-600"
              />
            </div>
          </div>

          <div className="mt-6 rounded-xl bg-slate-50 p-4 text-xs text-slate-600">
            <p className="flex items-center gap-1.5 font-semibold text-slate-800">
              <Info className="h-3.5 w-3.5 text-teal-700" aria-hidden="true" />
              Methodology note
            </p>
            <p className="mt-1 leading-relaxed">
              {summary.committedCapacityDisclosure}
            </p>
          </div>
        </div>
      </div>

      {/* Per-Line Breakdowns + Top 3 Model Comparisons */}
      <div className="space-y-6">
        <h2 className="text-xl font-bold text-slate-900">
          Per-Workload Breakdown &amp; Top 3 Eligible Models
        </h2>

        {lines.map((line) => (
          <article
            key={line.lineId}
            className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
          >
            <div className="flex flex-col justify-between gap-4 border-b border-slate-100 pb-5 sm:flex-row sm:items-center">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-lg font-bold text-slate-900">{line.label}</h3>
                  <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
                    {TASK_TYPE_LABELS[line.taskType]}
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-500">
                  {formatNumber(line.monthlyRequests)} req/mo •{' '}
                  {formatTokens(line.monthlyInputTokens)} input tokens •{' '}
                  {formatTokens(line.monthlyOutputTokens)} output tokens
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-4 text-sm">
                <div>
                  <span className="block text-[11px] uppercase text-slate-400">
                    Current
                  </span>
                  <span className="font-mono font-semibold text-slate-700">
                    {line.currentModelName} ({formatUsd(line.currentMonthlyCost)}/mo)
                  </span>
                </div>
                <ArrowRight className="h-4 w-4 text-slate-400" aria-hidden="true" />
                <div>
                  <span className="block text-[11px] uppercase text-teal-700">
                    Recommended
                  </span>
                  <span className="font-mono font-bold text-teal-800">
                    {line.recommendedModelName} ({formatUsd(line.costAfterRouting)}/mo)
                  </span>
                </div>
                <div className="rounded-xl bg-emerald-50 px-3 py-1.5 text-right">
                  <span className="block text-[11px] font-semibold uppercase text-emerald-700">
                    Direct Savings
                  </span>
                  <span className="font-mono text-sm font-extrabold text-emerald-700">
                    {formatUsd(line.directMonthlySavings)}/mo ({line.savingsPct}%)
                  </span>
                </div>
              </div>
            </div>

            <p className="mt-4 text-sm text-slate-700">
              <strong className="font-semibold text-slate-900">Why:</strong> {line.reason}
            </p>

            {/* Sequential Lever Pills */}
            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-5">
              {[
                { label: '1. Downgrade', value: line.downgradeSavings },
                { label: '2. Caching', value: line.cachingSavings },
                { label: '3. Batch API', value: line.batchSavings },
                {
                  label: `4. Routing (${line.routingAssumedPct}%)`,
                  value: line.routingSavings,
                },
                { label: '5. Meterline 20%*', value: line.committedCapacitySavings },
              ].map((step) => (
                <div
                  key={step.label}
                  className="rounded-xl border border-slate-100 bg-slate-50 px-3 py-2.5"
                >
                  <span className="block text-[11px] font-medium text-slate-500">
                    {step.label}
                  </span>
                  <span className="mt-0.5 block font-mono text-sm font-bold text-slate-900">
                    -{formatUsd(step.value)}
                  </span>
                </div>
              ))}
            </div>

            {/* Top 3 Models Comparison */}
            <div className="mt-5">
              <h4 className="mb-2.5 text-xs font-bold uppercase tracking-wide text-slate-500">
                Top {line.topOptions.length} Eligible Model Options
              </h4>
              <ModelComparisonTable options={line.topOptions} />
            </div>
          </article>
        ))}
      </div>

      {/* Lead Capture & Shareable Report */}
      <LeadCaptureCard
        lines={workloadState.lines}
        options={{ ...workloadState.options, routingEasyPct: routingPct }}
        experienceTier={summary.experienceTier}
      />
    </div>
  );
}
