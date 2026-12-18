import { CheckCircle2 } from 'lucide-react';
import type { ModelComparisonOption } from '@tokentrim/shared';
import { formatUsd } from '../lib/format';

interface ModelComparisonTableProps {
  options: ModelComparisonOption[];
}

export function ModelComparisonTable({ options }: ModelComparisonTableProps) {
  return (
    <div className="overflow-x-auto rounded-xl border border-slate-200">
      <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
        <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
          <tr>
            <th className="px-4 py-3">Eligible Model</th>
            <th className="px-4 py-3">Quality Tier</th>
            <th className="px-4 py-3 text-right">Projected Monthly</th>
            <th className="px-4 py-3 text-right">Savings vs Current</th>
            <th className="px-4 py-3">Trade-off</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 bg-white">
          {options.map((opt) => (
            <tr
              key={opt.modelId}
              className={opt.isRecommended ? 'bg-teal-50/40' : undefined}
            >
              <td className="px-4 py-3 font-medium text-slate-900">
                <div className="flex flex-wrap items-center gap-2">
                  <span>{opt.modelName}</span>
                  {opt.isRecommended && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-teal-100 px-2 py-0.5 text-[11px] font-semibold text-teal-800">
                      <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                      Recommended
                    </span>
                  )}
                  {opt.isCurrent && (
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700">
                      Current
                    </span>
                  )}
                </div>
                <div className="text-xs text-slate-500">{opt.provider}</div>
              </td>
              <td className="px-4 py-3">
                <span
                  className={`inline-flex rounded-md px-2 py-0.5 text-xs font-semibold capitalize ${
                    opt.qualityTier === 'frontier'
                      ? 'bg-indigo-50 text-indigo-700'
                      : opt.qualityTier === 'mid'
                        ? 'bg-sky-50 text-sky-700'
                        : 'bg-emerald-50 text-emerald-700'
                  }`}
                >
                  {opt.qualityTier}
                </span>
              </td>
              <td className="px-4 py-3 text-right font-mono font-semibold text-slate-900">
                {formatUsd(opt.projectedMonthlyCost)}/mo
              </td>
              <td className="px-4 py-3 text-right font-mono font-semibold text-emerald-700">
                {opt.monthlySavingsVsCurrent > 0
                  ? `-${formatUsd(opt.monthlySavingsVsCurrent)}`
                  : '—'}
              </td>
              <td className="px-4 py-3 text-xs text-slate-600">{opt.tradeOff}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
