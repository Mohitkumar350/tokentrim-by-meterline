export function TermsPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 sm:py-16">
      <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">
        Terms of Service
      </h1>
      <p className="mt-2 text-sm text-slate-500">
        Last updated: December 18, 2026 • TokenTrim by Meterline
      </p>

      <div className="mt-8 space-y-6 text-sm leading-relaxed text-slate-700">
        <section>
          <h2 className="text-lg font-bold text-slate-900">1. Informational Estimates Only</h2>
          <p className="mt-2">
            TokenTrim provides deterministic cost estimates based on publicly documented model provider rate cards verified as of December 2026. Actual monthly invoices depend on real prompt lengths, cache TTL hit rates, regional data-residency surcharges, and provider pricing updates.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-bold text-slate-900">2. Meterline Committed Capacity Assumption</h2>
          <p className="mt-2">
            Meterline is a fictional company created for the 2026 engineering assignment. The 20% committed capacity discount shown in the calculator is an explicit assignment modeling assumption and not a binding commercial quote.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-bold text-slate-900">3. Acceptable Use &amp; Rate Limits</h2>
          <p className="mt-2">
            To protect availability and keep AI intake free for everyone, requests to the Plain-English Intake and report-creation endpoints are rate-limited per IP and governed by a hard daily AI API budget cap. Automated scraping or abuse is prohibited.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-bold text-slate-900">4. No Warranty</h2>
          <p className="mt-2">
            The service is provided &ldquo;as is&rdquo; without warranties of any kind. Always validate model quality on your own production evaluation suite before switching production traffic.
          </p>
        </section>
      </div>
    </div>
  );
}
