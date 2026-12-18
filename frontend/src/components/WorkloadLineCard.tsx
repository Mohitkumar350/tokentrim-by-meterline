import { Copy, Trash2 } from 'lucide-react';
import {
  MODEL_CATALOG,
  PROVIDERS,
  QUALITY_REQUIREMENT_LABELS,
  TASK_TYPE_LABELS,
  getModelById,
  type ProviderName,
  type QualityRequirement,
  type TaskType,
  type WorkloadLineInput,
} from '@tokentrim/shared';

interface WorkloadLineCardProps {
  index: number;
  line: WorkloadLineInput;
  canRemove: boolean;
  errors?: Record<string, string>;
  onChange: (updated: WorkloadLineInput) => void;
  onDuplicate: () => void;
  onRemove: () => void;
}

export function WorkloadLineCard({
  index,
  line,
  canRemove,
  errors = {},
  onChange,
  onDuplicate,
  onRemove,
}: WorkloadLineCardProps) {
  const providerModels = MODEL_CATALOG.filter((m) => m.provider === line.provider);
  const selectedModel = getModelById(line.modelId);

  const handleProviderChange = (provider: ProviderName) => {
    const models = MODEL_CATALOG.filter((m) => m.provider === provider);
    const defaultModel = models.find((m) => m.inputPricePer1M !== null) ?? models[0];
    onChange({
      ...line,
      provider,
      modelId: defaultModel?.id ?? line.modelId,
    });
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-shadow hover:shadow-md sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
        <div className="flex flex-1 items-center gap-3">
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-slate-900 text-xs font-bold text-white">
            {index + 1}
          </span>
          <input
            type="text"
            aria-label={`Workload ${index + 1} name`}
            value={line.label ?? ''}
            onChange={(e) => onChange({ ...line, label: e.target.value })}
            placeholder={`Workload #${index + 1} (e.g. Support Chat)`}
            className="w-full max-w-sm rounded-lg border border-transparent bg-slate-50 px-3 py-1.5 text-sm font-semibold text-slate-900 placeholder:font-normal placeholder:text-slate-400 focus:border-teal-500 focus:bg-white focus:outline-none"
          />
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onDuplicate}
            title="Duplicate workload line"
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-slate-50 hover:text-slate-900"
          >
            <Copy className="h-3.5 w-3.5" aria-hidden="true" />
            Duplicate
          </button>
          {canRemove && (
            <button
              type="button"
              onClick={onRemove}
              title="Remove workload line"
              className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-2.5 py-1.5 text-xs font-medium text-rose-600 transition hover:bg-rose-50"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              Remove
            </button>
          )}
        </div>
      </div>

      <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <label
            htmlFor={`provider-${line.id}`}
            className="block text-xs font-semibold uppercase tracking-wide text-slate-500"
          >
            AI Provider
          </label>
          <select
            id={`provider-${line.id}`}
            value={line.provider}
            onChange={(e) => handleProviderChange(e.target.value as ProviderName)}
            className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-500/20"
          >
            {PROVIDERS.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
        </div>

        <div className="sm:col-span-1 lg:col-span-1">
          <label
            htmlFor={`model-${line.id}`}
            className="block text-xs font-semibold uppercase tracking-wide text-slate-500"
          >
            Current Model
          </label>
          <select
            id={`model-${line.id}`}
            value={line.modelId}
            onChange={(e) => onChange({ ...line, modelId: e.target.value })}
            className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-500/20"
          >
            {providerModels.map((m) => (
              <option key={m.id} value={m.id}>
                {m.modelName} ({m.catalogTier})
                {m.inputPricePer1M !== null
                  ? ` — $${m.inputPricePer1M}/$${m.outputPricePer1M}`
                  : ' — Price unavailable'}
              </option>
            ))}
          </select>
          {errors.modelId && (
            <p className="mt-1 text-xs font-medium text-rose-600">{errors.modelId}</p>
          )}
          {selectedModel?.inputPricePer1M === null && (
            <p className="mt-1 text-xs font-medium text-amber-700">
              This enterprise tier has no public self-serve rate card. Select a priced model to compute costs.
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor={`task-${line.id}`}
            className="block text-xs font-semibold uppercase tracking-wide text-slate-500"
          >
            Task Type
          </label>
          <select
            id={`task-${line.id}`}
            value={line.taskType}
            onChange={(e) => onChange({ ...line, taskType: e.target.value as TaskType })}
            className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-500/20"
          >
            {Object.entries(TASK_TYPE_LABELS).map(([k, label]) => (
              <option key={k} value={k}>
                {label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor={`quality-${line.id}`}
            className="block text-xs font-semibold uppercase tracking-wide text-slate-500"
          >
            Quality Requirement
          </label>
          <select
            id={`quality-${line.id}`}
            value={line.qualityRequirement}
            onChange={(e) =>
              onChange({
                ...line,
                qualityRequirement: e.target.value as QualityRequirement,
              })
            }
            className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-500/20"
          >
            {Object.entries(QUALITY_REQUIREMENT_LABELS).map(([k, label]) => (
              <option key={k} value={k}>
                {label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-3">
        <div>
          <label
            htmlFor={`requests-${line.id}`}
            className="block text-xs font-semibold uppercase tracking-wide text-slate-500"
          >
            Monthly Requests
          </label>
          <input
            id={`requests-${line.id}`}
            type="number"
            min={0}
            step={100}
            value={line.monthlyRequests}
            onChange={(e) =>
              onChange({
                ...line,
                monthlyRequests: Math.max(0, Number(e.target.value) || 0),
              })
            }
            className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 font-mono text-sm text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-500/20"
          />
          {errors.monthlyRequests && (
            <p className="mt-1 text-xs font-medium text-rose-600">{errors.monthlyRequests}</p>
          )}
        </div>

        <div>
          <label
            htmlFor={`input-tokens-${line.id}`}
            className="block text-xs font-semibold uppercase tracking-wide text-slate-500"
          >
            Avg Input Tokens / Req
          </label>
          <input
            id={`input-tokens-${line.id}`}
            type="number"
            min={0}
            step={50}
            value={line.avgInputTokens}
            onChange={(e) =>
              onChange({
                ...line,
                avgInputTokens: Math.max(0, Number(e.target.value) || 0),
              })
            }
            className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 font-mono text-sm text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-500/20"
          />
          {errors.avgInputTokens && (
            <p className="mt-1 text-xs font-medium text-rose-600">{errors.avgInputTokens}</p>
          )}
        </div>

        <div>
          <label
            htmlFor={`output-tokens-${line.id}`}
            className="block text-xs font-semibold uppercase tracking-wide text-slate-500"
          >
            Avg Output Tokens / Req
          </label>
          <input
            id={`output-tokens-${line.id}`}
            type="number"
            min={0}
            step={25}
            value={line.avgOutputTokens}
            onChange={(e) =>
              onChange({
                ...line,
                avgOutputTokens: Math.max(0, Number(e.target.value) || 0),
              })
            }
            className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 font-mono text-sm text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-500/20"
          />
          {errors.avgOutputTokens && (
            <p className="mt-1 text-xs font-medium text-rose-600">{errors.avgOutputTokens}</p>
          )}
        </div>
      </div>

      <div className="mt-5 grid gap-5 rounded-xl bg-slate-50 p-4 sm:grid-cols-2">
        <div>
          <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
            <label htmlFor={`prefix-${line.id}`}>
              Repeated Input Prefix (Prompt Caching)
            </label>
            <span className="font-mono text-teal-700">{line.repeatedPrefixPct}%</span>
          </div>
          <input
            id={`prefix-${line.id}`}
            type="range"
            min={0}
            max={100}
            step={5}
            value={line.repeatedPrefixPct}
            onChange={(e) =>
              onChange({ ...line, repeatedPrefixPct: Number(e.target.value) })
            }
            className="mt-2 h-2 w-full cursor-pointer accent-teal-600"
          />
          <p className="mt-1 text-[11px] text-slate-500">
            Share of input tokens that stay identical across requests (system prompt, few-shot examples, shared docs).
          </p>
        </div>

        <div>
          <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
            <label htmlFor={`batch-${line.id}`}>
              Batch-Eligible Requests (Up to 24h)
            </label>
            <span className="font-mono text-teal-700">{line.batchEligiblePct}%</span>
          </div>
          <input
            id={`batch-${line.id}`}
            type="range"
            min={0}
            max={100}
            step={5}
            value={line.batchEligiblePct}
            onChange={(e) =>
              onChange({ ...line, batchEligiblePct: Number(e.target.value) })
            }
            className="mt-2 h-2 w-full cursor-pointer accent-teal-600"
          />
          <p className="mt-1 text-[11px] text-slate-500">
            Traffic that can run asynchronously via Batch APIs (nightly jobs, backfills, offline evals).
          </p>
        </div>
      </div>

      {selectedModel && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
          <span>{selectedModel.pricingNotes}</span>
          <a
            href={selectedModel.officialPricingUrl}
            target="_blank"
            rel="noreferrer"
            className="font-medium text-teal-700 hover:underline"
          >
            Official rate card &rarr;
          </a>
        </div>
      )}
    </div>
  );
}
