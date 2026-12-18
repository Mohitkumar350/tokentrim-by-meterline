import { Link } from 'react-router-dom';

export function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-white">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-10 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div>
          <p className="text-sm font-semibold text-slate-900">
            TokenTrim by Meterline
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Deterministic LLM cost optimization engine. No login required.
            Meterline is a fictional company created for the 2026 assignment.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-5 text-sm text-slate-600">
          <Link to="/calculator" className="hover:text-teal-700">
            Cost Calculator
          </Link>
          <Link to="/results" className="hover:text-teal-700">
            Results
          </Link>
          <Link to="/privacy" className="hover:text-teal-700">
            Privacy Policy
          </Link>
          <Link to="/terms" className="hover:text-teal-700">
            Terms of Service
          </Link>
        </div>
      </div>
    </footer>
  );
}
