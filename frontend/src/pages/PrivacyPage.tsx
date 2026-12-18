export function PrivacyPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 sm:py-16">
      <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">
        Privacy Policy
      </h1>
      <p className="mt-2 text-sm text-slate-500">
        Last updated: December 18, 2026 • TokenTrim by Meterline
      </p>

      <div className="mt-8 space-y-6 text-sm leading-relaxed text-slate-700">
        <section>
          <h2 className="text-lg font-bold text-slate-900">1. What We Collect</h2>
          <p className="mt-2">
            You can use the TokenTrim Cost Calculator without creating an account or providing any personal information. Your workload inputs and calculation drafts are stored locally in your browser via <code>localStorage</code>.
          </p>
          <p className="mt-2">
            If you choose to save or email yourself a report, we collect your email address and any optional details you provide (company name, job role, monthly LLM spend band, and contact preferences).
          </p>
        </section>

        <section>
          <h2 className="text-lg font-bold text-slate-900">2. Plain-English AI Intake</h2>
          <p className="mt-2">
            When you use the optional Plain-English Intake feature, the text description you submit is sent to the Google Gemini API via our backend solely to extract structured workload parameters. Do not paste secrets, API keys, or sensitive customer PII into the intake box.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-bold text-slate-900">3. Public Shareable Reports</h2>
          <p className="mt-2">
            Every saved report receives a unique public URL (<code>/report/:id</code>). Public reports display only workload models, token volumes, costs, and optimization recommendations. Your email address, company name, job role, and internal database identifiers are never included in public API responses or rendered pages.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-bold text-slate-900">4. Data Storage &amp; Email Delivery</h2>
          <p className="mt-2">
            Saved reports and lead details are stored in PostgreSQL (Neon) and transactional report emails are dispatched via Resend. You may request deletion of your lead record at any time by contacting the project maintainer.
          </p>
        </section>
      </div>
    </div>
  );
}
