import Link from "next/link";

export const metadata = {
  title: "Privacy Policy — Traderledger",
  description: "Privacy policy for the Traderledger trading journal application.",
};

export default function PrivacyPolicyPage() {
  const updated = "December 2025";
  return (
    <div className="max-w-3xl mx-auto px-5 py-10">
      <div className="flex items-center justify-between mb-6">
        <Link href="/" className="flex items-center gap-2 text-sm font-semibold text-white">
          <span className="grid place-items-center w-8 h-8 rounded-lg bg-gradient-to-br from-[#6366f1] to-[#22d3ee] text-[#04070f] font-black text-xs">
            TL
          </span>
          Traderledger
        </Link>
        <Link href="/" className="btn btn-sm">
          Back to home
        </Link>
      </div>

      <div className="card p-6 sm:p-8 space-y-5 text-[13.5px] leading-relaxed text-[var(--text)]">
        <div>
          <h1 className="text-2xl font-bold text-white">Privacy Policy</h1>
          <p className="text-xs text-[var(--muted)] mt-1">Last updated: {updated}</p>
        </div>

        <p className="text-[var(--muted)]">
          Traderledger is a trading journal, analytics and educational tool. This policy explains what
          information Traderledger collects, how it is used and how you can delete it.
        </p>

        <section>
          <h2 className="text-base font-semibold text-white mb-1.5">1. Information we collect</h2>
          <ul className="list-disc pl-5 space-y-1 text-[var(--muted)]">
            <li>
              <strong className="text-white">Account information:</strong> the name, email address and
              password you provide when creating an account. Passwords are never stored in plain text —
              they are hashed with a salted scrypt hash.
            </li>
            <li>
              <strong className="text-white">Journal data you enter:</strong> trades (instrument, lot size,
              prices, P&amp;L), notes, tags, strategies, emotions, confidence scores, trading rules and
              price alerts you create.
            </li>
            <li>
              <strong className="text-white">Optional MetaTrader 5 connection details:</strong> if you
              choose to link MT5, your MT5 login number, broker server and investor (read-only) password so
              your history bridge can read positions. We recommend only investor/read-only passwords.
            </li>
            <li>
              <strong className="text-white">AI coach conversations:</strong> messages you send to the AI
              coach and responses it generates are stored with your account so you can review them.
            </li>
          </ul>
        </section>

        <section>
          <h2 className="text-base font-semibold text-white mb-1.5">2. How we use your information</h2>
          <ul className="list-disc pl-5 space-y-1 text-[var(--muted)]">
            <li>To operate your account, sync trades, compute P&amp;L and draw your charts and statistics.</li>
            <li>To monitor price alerts against market price feeds and record when they trigger.</li>
            <li>
              To power the AI coach. By default your trade summaries are processed by Traderledger&apos;s
              built-in server-side analysis engine. If the site operator enables an external AI provider
              (such as OpenAI), relevant journal summaries and chat messages are sent to that provider to
              generate responses.
            </li>
            <li>
              Market price data is requested from public market data providers (such as Yahoo Finance)
              from our servers; your personal information is not shared in those requests.
            </li>
          </ul>
        </section>

        <section>
          <h2 className="text-base font-semibold text-white mb-1.5">3. Cookies and sessions</h2>
          <p className="text-[var(--muted)]">
            We use one secure, HTTP-only session cookie to keep you signed in. It is not used for
            advertising or cross-site tracking. Logging out removes your session.
          </p>
        </section>

        <section>
          <h2 className="text-base font-semibold text-white mb-1.5">4. What we never do</h2>
          <p className="text-[var(--muted)]">
            We do not sell your personal data. Traderledger is not a broker, never places or executes
            trades on your behalf, and is not investment advice. MetaTrader 5 access is intended strictly
            for read-only history import using an investor password.
          </p>
        </section>

        <section>
          <h2 className="text-base font-semibold text-white mb-1.5">5. Data retention &amp; deleting your account</h2>
          <p className="text-[var(--muted)]">
            Your data is kept in our hosted database for as long as your account exists. You can delete
            your account and <strong>all</strong> associated journal entries, rules, alerts, notes and AI
            messages at any time directly inside the app by going to <strong>MT5 &amp; Settings → Delete my
            account</strong>. Deletion is immediate and permanent.
          </p>
        </section>

        <section>
          <h2 className="text-base font-semibold text-white mb-1.5">6. Financial disclaimer</h2>
          <p className="text-[var(--muted)]">
            Traderledger provides record-keeping, analytics and educational insights only. Trading foreign
            exchange, cryptocurrencies, indices, commodities and other instruments carries substantial
            risk and is not suitable for every investor.
          </p>
        </section>
      </div>
    </div>
  );
}
