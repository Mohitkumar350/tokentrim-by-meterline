import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Loader2,
  Plus,
  RotateCcw,
  SlidersHorizontal,
} from 'lucide-react';
import {
  getModelById,
  workloadLineSchema,
  type CalculationOptions,
  type WorkloadLineInput,
} from '@tokentrim/shared';
import { calculateCosts } from '../lib/api';
import {
  DEFAULT_CALCULATION_OPTIONS,
  DEFAULT_WORKLOAD_LINES,
  loadWorkloadState,
  saveLastResult,
  saveWorkloadState,
} from '../lib/storage';
import { PlainEnglishIntake } from '../components/PlainEnglishIntake';
import { WorkloadLineCard } from '../components/WorkloadLineCard';

export function CalculatorPage() {
  const navigate = useNavigate();
  const initialState = loadWorkloadState();

  const [lines, setLines] = useState<WorkloadLineInput[]>(initialState.lines);
  const [options, setOptions] = useState<CalculationOptions>(initialState.options);
  const [lineErrors, setLineErrors] = useState<Record<string, Record<string, string>>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [calculating, setCalculating] = useState(false);

  useEffect(() => {
    saveWorkloadState({ lines, options });
  }, [lines, options]);

  const handleAddLine = () => {
    const newLine: WorkloadLineInput = {
      id: `line-${Date.now()}`,
      label: `Workload #${lines.length + 1}`,
      provider: 'OpenAI',
      modelId: 'openai:gpt-5',
      monthlyRequests: 25_000,
      avgInputTokens: 1_000,
      avgOutputTokens: 300,
      taskType: 'chat',
      qualityRequirement: 'good_enough',
      repeatedPrefixPct: 40,
      batchEligiblePct: 0,
    };
    setLines((prev) => [...prev, newLine]);
  };

  const handleUpdateLine = (id: string, updated: WorkloadLineInput) => {
    setLines((prev) => prev.map((l) => (l.id === id ? updated : l)));
    if (lineErrors[id]) {
      setLineErrors((prev) => {
        const next = { ...prev };
        delete next[id];
        return next;
      });
    }
  };

  const handleDuplicateLine = (line: WorkloadLineInput) => {
    const copy: WorkloadLineInput = {
      ...line,
      id: `line-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      label: `${line.label || 'Workload'} (Copy)`,
    };
    setLines((prev) => [...prev, copy]);
  };

  const handleRemoveLine = (id: string) => {
    if (lines.length <= 1) return;
    setLines((prev) => prev.filter((l) => l.id !== id));
  };

  const handleReset = () => {
    setLines(DEFAULT_WORKLOAD_LINES);
    setOptions(DEFAULT_CALCULATION_OPTIONS);
    setLineErrors({});
    setSubmitError(null);
  };

  const validateAllLines = (): boolean => {
    const errors: Record<string, Record<string, string>> = {};
    let valid = true;

    for (const line of lines) {
      const parsed = workloadLineSchema.safeParse(line);
      const errMap: Record<string, string> = {};
      if (!parsed.success) {
        valid = false;
        for (const issue of parsed.error.issues) {
          const field = String(issue.path[0] ?? 'form');
          errMap[field] = issue.message;
        }
      }
      const spec = getModelById(line.modelId);
      if (!spec || spec.inputPricePer1M === null) {
        valid = false;
        errMap.modelId =
          'This model has unavailable public pricing. Choose a priced model to calculate costs.';
      }
      if (Object.keys(errMap).length > 0) {
        errors[line.id] = errMap;
      }
    }

    setLineErrors(errors);
    return valid;
  };

  const handleCalculate = async () => {
    setSubmitError(null);
    if (!validateAllLines()) {
      setSubmitError('Please resolve the highlighted validation issues before calculating.');
      return;
    }

    setCalculating(true);
    try {
      const result = await calculateCosts(lines, options);
      saveLastResult(result);
      navigate('/results');
    } catch (err: unknown) {
      const apiErr = err as { response?: { data?: { message?: string } } };
      setSubmitError(
        apiErr?.response?.data?.message ||
          'Failed to run calculation on the backend API. Please verify the backend server is running.',
      );
    } finally {
      setCalculating(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 sm:py-12">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">
            LLM Workload Cost Calculator
          </h1>
          <p className="mt-1.5 text-sm text-slate-600">
            Use plain-English intake or configure each workload line manually. Your inputs save automatically in your browser.
          </p>
        </div>
        <button
          type="button"
          onClick={handleReset}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 hover:text-slate-900"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          Reset Sample
        </button>
      </div>

      {/* Section 1: AI Plain-English Intake */}
      <div className="mt-8">
        <PlainEnglishIntake
          onApplyLines={(extractedLines) => {
            setLines(extractedLines);
            setLineErrors({});
            setSubmitError(null);
          }}
        />
      </div>

      {/* Section 2: Dynamic Multi-Line Workload Form */}
      <div className="mt-8 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-bold text-slate-900">
            Workload Lines ({lines.length})
          </h2>
          <button
            type="button"
            onClick={handleAddLine}
            className="inline-flex items-center gap-1.5 rounded-xl border border-teal-200 bg-teal-50 px-3.5 py-2 text-sm font-semibold text-teal-800 transition hover:bg-teal-100"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add Workload Line
          </button>
        </div>

        {lines.map((line, index) => (
          <WorkloadLineCard
            key={line.id}
            index={index}
            line={line}
            canRemove={lines.length > 1}
            errors={lineErrors[line.id]}
            onChange={(updated) => handleUpdateLine(line.id, updated)}
            onDuplicate={() => handleDuplicateLine(line)}
            onRemove={() => handleRemoveLine(line.id)}
          />
        ))}
      </div>

      {/* Section 3: Routing & Committed Capacity Assumptions */}
      <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="flex items-center gap-2">
          <SlidersHorizontal className="h-4 w-4 text-teal-700" aria-hidden="true" />
          <h2 className="text-base font-bold text-slate-900">
            Routing &amp; Capacity Assumptions
          </h2>
        </div>

        <div className="mt-4 grid gap-6 sm:grid-cols-2">
          <div>
            <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
              <label htmlFor="routing-pct">
                Easy Queries Routable to a Small Model
              </label>
              <span className="font-mono text-teal-700">
                {options.routingEasyPct ?? 40}%
              </span>
            </div>
            <input
              id="routing-pct"
              type="range"
              min={0}
              max={70}
              step={5}
              value={options.routingEasyPct ?? 40}
              onChange={(e) =>
                setOptions((prev) => ({
                  ...prev,
                  routingEasyPct: Number(e.target.value),
                }))
              }
              className="mt-2 h-2 w-full cursor-pointer accent-teal-600"
            />
            <p className="mt-1 text-xs text-slate-500">
              Default 40%: assumes routine turns (greetings, simple lookups, formatting) on frontier/mid workloads can route to a small model.
            </p>
          </div>

          <div className="flex items-start gap-3 rounded-xl bg-slate-50 p-4">
            <input
              id="include-committed"
              type="checkbox"
              checked={options.includeCommittedCapacity ?? true}
              onChange={(e) =>
                setOptions((prev) => ({
                  ...prev,
                  includeCommittedCapacity: e.target.checked,
                }))
              }
              className="mt-1 h-4 w-4 rounded border-slate-300 accent-teal-600"
            />
            <div>
              <label
                htmlFor="include-committed"
                className="text-sm font-semibold text-slate-900 cursor-pointer"
              >
                Include Meterline Committed Capacity (20% off)
              </label>
              <p className="mt-0.5 text-xs text-slate-500">
                Assignment assumption: models an additional 20% discount applied after model downgrade, caching, batch, and routing.
              </p>
            </div>
          </div>
        </div>
      </div>

      {submitError && (
        <div
          role="alert"
          className="mt-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700"
        >
          {submitError}
        </div>
      )}

      {/* Primary Action */}
      <div className="mt-8 flex flex-col items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-slate-900 p-6 text-white sm:flex-row">
        <div>
          <p className="text-base font-bold">Deterministic Cost Breakdown</p>
          <p className="text-xs text-slate-300">
            Zero AI in the math • Sequential non-overlapping levers • Top 3 model comparisons
          </p>
        </div>
        <button
          type="button"
          onClick={handleCalculate}
          disabled={calculating}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-teal-500 px-6 py-3.5 text-sm font-bold text-slate-950 shadow-sm transition hover:bg-teal-400 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
        >
          {calculating ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          )}
          {calculating ? 'Calculating...' : 'Calculate Savings'}
        </button>
      </div>
    </div>
  );
}
