import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BarChart3,
  CheckCircle2,
  ChevronDown,
  Cpu,
  Database,
  Layers,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';

const FAQS = [
  {
    question: 'Is my data stored?',
    answer:
      'Your workload inputs stay in your browser localStorage while you calculate. We only store a report in PostgreSQL when you explicitly enter your email to save or share it—and public report URLs strip your email, company name, and job role.',
  },
  {
    question: 'How accurate is this?',
    answer:
      'Every dollar figure is computed deterministically from verified provider rate cards (OpenAI, Anthropic, Google Gemini, Mistral, DeepSeek, and Groq) as of December 2026. Levers are applied sequentially so savings are never double-counted, and we never fabricate savings on already-efficient setups.',
  },
  {
    question: 'Do I need to create an account or connect my API keys?',
    answer:
      'No. No login and no API keys are required. You see your full cost breakdown, model comparisons, and lever chart before we ever ask for an email.',
  },
  {
    question: 'Where do you use AI vs. deterministic math?',
    answer:
      'Gemini 2.5 Flash is used strictly for the optional Plain-English Intake to translate natural-language descriptions into editable workload fields (with inferred values clearly badged). Every cost, cache hit, batch discount, and routing projection is 100% deterministic TypeScript.',
  },
  {
    question: 'What is Meterline committed capacity?',
    answer:
      'Meterline is the fictional company behind this tool that offers discounted committed-use API capacity and a smart routing gateway. In our calculator, Meterline committed capacity is modeled as a transparent, clearly disclosed 20% flat discount assumption on remaining post-routing spend.',
  },
];

const MOCK_PROOF = [
  {
    quote:
      'We were sending 180k classification tickets a month to a frontier chat model just because it was our launch default.',
    author: 'VP Engineering, Series B DevTools (Illustrative / Mocked)',
    savings: 'Saved $4,200/mo',
  },
  {
    quote:
      'Enabling prompt caching on our 4k-token RAG system prompt plus batching nightly evals cut our bill before changing a single prompt.',
    author: 'Staff ML Engineer, Fintech (Illustrative / Mocked)',
    savings: 'Saved $1,850/mo',
  },
  {
    quote:
      'Honest math matters. It told us our Flash-Lite pipeline was already near the floor instead of pitching fake numbers.',
    author: 'Founder, Seed SaaS (Illustrative / Mocked)',
    savings: 'Verified Efficient',
  },
];

export function LandingPage() {
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  return (
    <div className="bg-slate-50">
      {/* Hero */}
      <section className="relative overflow-hidden border-b border-slate-200/80 bg-white">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-80 bg-gradient-to-b from-teal-50/70 via-emerald-50/20 to-transparent"
        />
        <div className="relative mx-auto max-w-6xl px-4 pb-20 pt-16 sm:px-6 sm:pt-24">
          <div className="mx-auto max-w-3xl text-center">
            <div className="inline-flex items-center gap-2 rounded-full border border-teal-200 bg-teal-50/90 px-3.5 py-1 text-xs font-semibold text-teal-800">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              Free LLM Spend Audit • 6 Providers • Zero Login
            </div>

            <h1 className="mt-6 text-4xl font-extrabold tracking-tight text-slate-900 sm:text-6xl">
              Stop overpaying for your launch-day LLM model.
            </h1>

            <p className="mx-auto mt-5 max-w-2xl text-lg leading-relaxed text-slate-600">
              Audit your monthly API spend across model downgrades, prompt caching, batch pricing, and smart routing in 60 seconds.
            </p>

            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Link
                to="/calculator"
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-teal-700 px-6 py-3.5 text-base font-semibold text-white shadow-sm transition hover:bg-teal-800 sm:w-auto"
              >
                Audit My LLM Bill
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <a
                href="#how-it-works"
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-6 py-3.5 text-base font-semibold text-slate-700 transition hover:bg-slate-50 sm:w-auto"
              >
                See how the math works
              </a>
            </div>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs font-medium text-slate-500">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-teal-600" aria-hidden="true" />
                OpenAI, Anthropic, Gemini, Mistral, DeepSeek, Groq
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-teal-600" aria-hidden="true" />
                Zero double-counted savings
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-teal-600" aria-hidden="true" />
                Official rate cards verified Dec 2026
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-3xl font-bold tracking-tight text-slate-900">
            Four compounding levers, ordered so savings are real
          </h2>
          <p className="mt-3 text-base text-slate-600">
            Most calculators multiply overlapping discounts. TokenTrim applies each lever sequentially to the remaining spend.
          </p>
        </div>

        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              step: '01',
              icon: Cpu,
              title: 'Task-Matched Downgrade',
              desc: 'Finds the cheapest verified model whose benchmark tier meets your quality bar for that specific task.',
            },
            {
              step: '02',
              icon: Database,
              title: 'Prompt Caching',
              desc: 'Prices your repeated system prompt using each provider’s actual cache write and cache read rates.',
            },
            {
              step: '03',
              icon: Layers,
              title: '24h Batch Pricing',
              desc: 'Applies 50% batch discounts strictly to uncached async traffic like nightly tagging or evals.',
            },
            {
              step: '04',
              icon: BarChart3,
              title: 'Intelligent Routing',
              desc: 'Models offloading routine queries to a small model while keeping complex requests on your primary tier.',
            },
          ].map((item) => (
            <div
              key={item.step}
              className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
            >
              <div className="flex items-center justify-between">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
                  <item.icon className="h-5 w-5" aria-hidden="true" />
                </div>
                <span className="font-mono text-xs font-bold text-slate-400">
                  STEP {item.step}
                </span>
              </div>
              <h3 className="mt-4 text-base font-bold text-slate-900">{item.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Social Proof (explicitly labeled as mocked/illustrative per assignment rules) */}
      <section className="border-y border-slate-200 bg-white py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-teal-700">
                Illustrative Scenarios (Mocked Examples)
              </p>
              <h2 className="mt-1 text-2xl font-bold text-slate-900">
                Built for engineers who read the pricing table
              </h2>
            </div>
            <Link
              to="/calculator"
              className="text-sm font-semibold text-teal-700 hover:underline"
            >
              Try with your own numbers &rarr;
            </Link>
          </div>

          <div className="mt-8 grid gap-6 md:grid-cols-3">
            {MOCK_PROOF.map((card, i) => (
              <div
                key={i}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-slate-50/70 p-6"
              >
                <p className="text-sm leading-relaxed text-slate-700">
                  &ldquo;{card.quote}&rdquo;
                </p>
                <div className="mt-5 flex items-center justify-between border-t border-slate-200/80 pt-4">
                  <span className="text-xs text-slate-500">{card.author}</span>
                  <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-bold text-emerald-800">
                    {card.savings}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="mx-auto max-w-3xl px-4 py-16 sm:px-6 sm:py-20">
        <div className="text-center">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-slate-200/70 px-3 py-1 text-xs font-semibold text-slate-700">
            <ShieldCheck className="h-3.5 w-3.5 text-teal-700" aria-hidden="true" />
            Transparency &amp; Methodology
          </div>
          <h2 className="mt-3 text-3xl font-bold tracking-tight text-slate-900">
            Frequently asked questions
          </h2>
        </div>

        <div className="mt-10 space-y-3">
          {FAQS.map((faq, idx) => {
            const isOpen = openFaq === idx;
            return (
              <div
                key={faq.question}
                className="rounded-2xl border border-slate-200 bg-white shadow-sm"
              >
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setOpenFaq(isOpen ? null : idx)}
                  className="flex w-full items-center justify-between px-5 py-4 text-left"
                >
                  <span className="text-sm font-bold text-slate-900 sm:text-base">
                    {faq.question}
                  </span>
                  <ChevronDown
                    className={`h-4 w-4 shrink-0 text-slate-500 transition-transform ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                    aria-hidden="true"
                  />
                </button>
                {isOpen && (
                  <div className="border-t border-slate-100 px-5 pb-4 pt-3 text-sm leading-relaxed text-slate-600">
                    {faq.answer}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <div className="mt-12 rounded-2xl bg-slate-900 p-8 text-center text-white shadow-md">
          <h3 className="text-2xl font-bold">Ready to check your actual API spend?</h3>
          <p className="mx-auto mt-2 max-w-xl text-sm text-slate-300">
            Paste a plain-English summary or enter your workload lines directly. Instant breakdown, no signup wall.
          </p>
          <Link
            to="/calculator"
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-teal-500 px-6 py-3 text-sm font-bold text-slate-950 transition hover:bg-teal-400"
          >
            Open Cost Calculator
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </section>
    </div>
  );
}
