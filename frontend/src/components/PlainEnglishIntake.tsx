import { useState } from 'react';
import {
  AlertTriangle,
  Check,
  Loader2,
  Sparkles,
  Wand2,
  X,
  Info,
} from 'lucide-react';
import {
  MODEL_CATALOG,
  PROVIDERS,
  QUALITY_REQUIREMENT_LABELS,
  TASK_TYPE_LABELS,
  getModelsByProvider,
  type ExtractedWorkloadLine,
  type IntakeExtractionResponse,
  type ProviderName,
  type QualityRequirement,
  type TaskType,
  type WorkloadLineInput,
} from '@tokentrim/shared';
import { extractIntake } from '../lib/api';
import { loadIntakeDraft, saveIntakeDraft } from '../lib/storage';

interface PlainEnglishIntakeProps {
  onApplyLines: (lines: WorkloadLineInput[]) => void;
}

const EXAMPLE_PROMPTS = [
  'We run a support bot on GPT-4-class models, about 40k chats a month, long system prompt, and a nightly job that tags 200k tickets.',
  'Our engineering org sends 25k coding prompts/mo to Claude Opus 5.5 (~3,000 input tokens with repo context, 900 output tokens) plus 120k RAG Q&A calls on GPT-5.',
  'We summarize 80k legal PDFs overnight using Gemini 2.5 Pro with a shared rubric prompt (~4,000 tokens repeated) and want to keep quality high.',
];

export function PlainEnglishIntake({ onApplyLines }: PlainEnglishIntakeProps) {
  const [description, setDescription] = useState<string>(() => loadIntakeDraft());
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [extraction, setExtraction] = useState<IntakeExtractionResponse | null>(null);
  const [draftLines, setDraftLines] = useState<ExtractedWorkloadLine[]>([]);

  const handleTextChange = (value: string) => {
    setDescription(value);
    saveIntakeDraft(value);
    if (errorMsg) setErrorMsg(null);
  };

  const handleExtract = async () => {
    const trimmed = description.trim();
    if (trimmed.length < 10) {
      setErrorMsg('Please write at least 10 characters describing your workload.');
      return;
    }
    if (trimmed.length > 2000) {
      setErrorMsg('Description must be 2,000 characters or fewer.');
      return;
    }

    setLoading(true);
    setErrorMsg(null);
    setExtraction(null);

    try {
      const response = await extractIntake(trimmed);
      setExtraction(response);
      if (response.source === 'gemini' && response.lines.length > 0) {
        setDraftLines(response.lines);
      } else {
        setDraftLines([]);
      }
    } catch {
      setExtraction({
        lines: [],
        assumptions: [],
        clarificationQuestions: [],
        source: 'fallback',
        fallbackReason:
          'Could not reach the AI intake service. You can continue configuring your workloads manually below.',
      });
      setDraftLines([]);
    } finally {
      setLoading(false);
    }
  };

  const updateDraftLine = (
    idx: number,
    patch: Partial<ExtractedWorkloadLine>,
  ) => {
    setDraftLines((prev) =>
      prev.map((line, i) => {
        if (i !== idx) return line;
        const updated = { ...line, ...patch };
        if (patch.provider) {
          const firstValid = getModelsByProvider(patch.provider).find(
            (m) => m.inputPricePer1M !== null,
          );
          if (firstValid) updated.modelId = firstValid.id;
        }
        return updated;
      }),
    );
  };

  const handleApply = () => {
    const converted: WorkloadLineInput[] = draftLines.map((d, index) => ({
      id: `ai-${Date.now()}-${index}`,
      label: d.label,
      provider: d.provider,
      modelId: d.modelId,
      monthlyRequests: d.monthlyRequests,
      avgInputTokens: d.avgInputTokens,
      avgOutputTokens: d.avgOutputTokens,
      taskType: d.taskType,
      qualityRequirement: d.qualityRequirement,
      repeatedPrefixPct: d.repeatedPrefixPct,
      batchEligiblePct: d.batchEligiblePct,
    }));
    onApplyLines(converted);
    setExtraction(null);
    setDraftLines([]);
  };

  const isInferred = (line: ExtractedWorkloadLine, field: string) =>
    line.inferredFields.includes(field);

  return (
    <section
      aria-labelledby="intake-heading"
      className="rounded-2xl border border-teal-200/80 bg-gradient-to-br from-teal-50/70 via-white to-emerald-50/50 p-5 shadow-sm sm:p-6"
    >
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-teal-100 px-2.5 py-0.5 text-xs font-semibold text-teal-800">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            Optional AI Intake
          </div>
          <h2 id="intake-heading" className="mt-2 text-lg font-bold text-slate-900">
            Describe your LLM workload in plain English
          </h2>
          <p className="mt-0.5 text-sm text-slate-600">
            Skip manual token guesswork. Gemini extracts structured lines and flags any inferred numbers for you to review before calculating.
          </p>
        </div>
      </div>

      <div className="mt-4">
        <label htmlFor="plain-english-input" className="sr-only">
          Describe your LLM workload in plain English
        </label>
        <textarea
          id="plain-english-input"
          rows={3}
          maxLength={2000}
          value={description}
          onChange={(e) => handleTextChange(e.target.value)}
          placeholder='e.g. "We run a support bot on GPT-4-class models, about 40k chats a month, long system prompt, and a nightly job that tags 200k tickets."'
          className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-500/20"
        />

        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-slate-500">Examples:</span>
            {EXAMPLE_PROMPTS.map((sample, i) => (
              <button
                key={i}
                type="button"
                onClick={() => handleTextChange(sample)}
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-600 transition hover:border-teal-300 hover:text-teal-800"
              >
                Sample #{i + 1}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-3">
            <span className="text-xs text-slate-400">
              {description.length}/2000
            </span>
            <button
              type="button"
              onClick={handleExtract}
              disabled={loading}
              className="inline-flex items-center gap-2 rounded-xl bg-teal-700 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <Wand2 className="h-4 w-4" aria-hidden="true" />
              )}
              {loading ? 'Extracting...' : 'Parse Workload'}
            </button>
          </div>
        </div>

        {errorMsg && (
          <p role="alert" className="mt-2 text-sm font-medium text-rose-600">
            {errorMsg}
          </p>
        )}
      </div>

      {extraction?.source === 'fallback' && (
        <div
          role="status"
          className="mt-4 flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" aria-hidden="true" />
          <div>
            <p className="font-semibold">Using manual workload form</p>
            <p className="mt-0.5 text-amber-800">
              {extraction.fallbackReason ||
                'AI intake could not extract lines. Configure or edit your workloads manually below.'}
            </p>
          </div>
        </div>
      )}

      {extraction?.source === 'gemini' && draftLines.length > 0 && (
        <div className="mt-5 rounded-xl border border-teal-300 bg-white p-4 shadow-sm sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                Review &amp; edit extracted workloads ({draftLines.length})
              </h3>
              <p className="text-xs text-slate-500">
                Fields marked <span className="rounded bg-amber-100 px-1.5 py-0.5 font-semibold text-amber-800">Inferred</span> were estimated from task baselines—verify before calculating.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setExtraction(null);
                setDraftLines([]);
              }}
              aria-label="Dismiss extracted draft"
              className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {extraction.assumptions.length > 0 && (
            <div className="mt-3 rounded-lg bg-slate-50 p-3 text-xs text-slate-700">
              <p className="flex items-center gap-1.5 font-semibold text-slate-800">
                <Info className="h-3.5 w-3.5 text-teal-600" aria-hidden="true" />
                Documented AI assumptions
              </p>
              <ul className="mt-1 list-disc space-y-0.5 pl-5">
                {extraction.assumptions.map((a, idx) => (
                  <li key={idx}>{a}</li>
                ))}
              </ul>
            </div>
          )}

          <div className="mt-4 space-y-4">
            {draftLines.map((line, idx) => {
              const modelsForProvider = MODEL_CATALOG.filter(
                (m) => m.provider === line.provider && m.inputPricePer1M !== null,
              );
              return (
                <div
                  key={idx}
                  className="rounded-xl border border-slate-200 bg-slate-50/60 p-4"
                >
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700">
                        Workload Name
                      </label>
                      <input
                        type="text"
                        value={line.label}
                        onChange={(e) => updateDraftLine(idx, { label: e.target.value })}
                        className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm"
                      />
                    </div>
                    <div>
                      <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                        Provider
                        {isInferred(line, 'provider') && (
                          <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800">
                            Inferred
                          </span>
                        )}
                      </label>
                      <select
                        value={line.provider}
                        onChange={(e) =>
                          updateDraftLine(idx, { provider: e.target.value as ProviderName })
                        }
                        className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm"
                      >
                        {PROVIDERS.map((p) => (
                          <option key={p} value={p}>
                            {p}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                        Model
                        {isInferred(line, 'modelId') && (
                          <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800">
                            Inferred
                          </span>
                        )}
                      </label>
                      <select
                        value={line.modelId}
                        onChange={(e) => updateDraftLine(idx, { modelId: e.target.value })}
                        className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm"
                      >
                        {modelsForProvider.map((m) => (
                          <option key={m.id} value={m.id}>
                            {m.modelName}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                        Monthly Requests
                        {isInferred(line, 'monthlyRequests') && (
                          <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800">
                            Inferred
                          </span>
                        )}
                      </label>
                      <input
                        type="number"
                        min={0}
                        value={line.monthlyRequests}
                        onChange={(e) =>
                          updateDraftLine(idx, {
                            monthlyRequests: Math.max(0, Number(e.target.value) || 0),
                          })
                        }
                        className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm"
                      />
                    </div>
                    <div>
                      <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                        Avg Input Tokens
                        {isInferred(line, 'avgInputTokens') && (
                          <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800">
                            Inferred
                          </span>
                        )}
                      </label>
                      <input
                        type="number"
                        min={1}
                        value={line.avgInputTokens}
                        onChange={(e) =>
                          updateDraftLine(idx, {
                            avgInputTokens: Math.max(1, Number(e.target.value) || 1),
                          })
                        }
                        className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm"
                      />
                    </div>
                    <div>
                      <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                        Avg Output Tokens
                        {isInferred(line, 'avgOutputTokens') && (
                          <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800">
                            Inferred
                          </span>
                        )}
                      </label>
                      <input
                        type="number"
                        min={1}
                        value={line.avgOutputTokens}
                        onChange={(e) =>
                          updateDraftLine(idx, {
                            avgOutputTokens: Math.max(1, Number(e.target.value) || 1),
                          })
                        }
                        className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700">
                        Task Type
                      </label>
                      <select
                        value={line.taskType}
                        onChange={(e) =>
                          updateDraftLine(idx, { taskType: e.target.value as TaskType })
                        }
                        className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm"
                      >
                        {Object.entries(TASK_TYPE_LABELS).map(([k, v]) => (
                          <option key={k} value={k}>
                            {v}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                        Quality Bar
                        {isInferred(line, 'qualityRequirement') && (
                          <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800">
                            Inferred
                          </span>
                        )}
                      </label>
                      <select
                        value={line.qualityRequirement}
                        onChange={(e) =>
                          updateDraftLine(idx, {
                            qualityRequirement: e.target.value as QualityRequirement,
                          })
                        }
                        className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm"
                      >
                        {Object.entries(QUALITY_REQUIREMENT_LABELS).map(([k, v]) => (
                          <option key={k} value={k}>
                            {v}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                  {line.confidenceNote && (
                    <p className="mt-2 text-xs text-slate-500">{line.confidenceNote}</p>
                  )}
                </div>
              );
            })}
          </div>

          {extraction.clarificationQuestions.length > 0 && (
            <div className="mt-3 rounded-lg border border-amber-200 bg-amber-50/70 p-3 text-xs text-amber-900">
              <p className="font-semibold">Quick questions to tighten accuracy:</p>
              <ul className="mt-1 list-disc space-y-0.5 pl-5">
                {extraction.clarificationQuestions.map((q, idx) => (
                  <li key={idx}>{q}</li>
                ))}
              </ul>
            </div>
          )}

          <div className="mt-4 flex flex-wrap justify-end gap-2">
            <button
              type="button"
              onClick={() => {
                setExtraction(null);
                setDraftLines([]);
              }}
              className="rounded-lg border border-slate-200 px-3.5 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50"
            >
              Discard
            </button>
            <button
              type="button"
              onClick={handleApply}
              className="inline-flex items-center gap-1.5 rounded-lg bg-teal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800"
            >
              <Check className="h-4 w-4" aria-hidden="true" />
              Apply {draftLines.length} Line{draftLines.length === 1 ? '' : 's'} to Calculator
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
