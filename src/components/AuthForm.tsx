"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

export default function AuthForm({ mode }: { mode: "login" | "signup" }) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/auth/${mode}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(mode === "signup" ? { name, email, password } : { email, password }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(json.error ?? "Something went wrong");
        setBusy(false);
        return;
      }
      router.push("/dashboard");
      router.refresh();
    } catch {
      setError("Network error — please try again");
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen grid lg:grid-cols-2">
      <div className="hidden lg:flex flex-col justify-between p-10 border-r border-[var(--border)] bg-white/[0.015]">
        <Link href="/" className="flex items-center gap-2.5">
          <span className="grid place-items-center w-9 h-9 rounded-xl bg-gradient-to-br from-[#6366f1] to-[#22d3ee] text-[#04070f] font-black text-sm">
            TL
          </span>
          <span className="text-[14px] font-bold">TradeLedger AI</span>
        </Link>
        <div>
          <h2 className="text-[26px] font-black leading-tight max-w-sm">
            The journal that tells you the truth about your trading.
          </h2>
          <ul className="mt-5 space-y-2.5 text-[12.5px] text-[var(--muted)]">
            {[
              "Contract-aware P&L for FX, metals, indices and crypto",
              "AI coach that documents trades from plain English",
              "MT5 bridge sync with ticket-level history",
              "Live charts and daily price alerts",
              "Beginner → Advanced → Pro progression",
            ].map((t) => (
              <li key={t} className="flex items-start gap-2">
                <span className="text-[var(--up)] mt-0.5">✓</span>
                {t}
              </li>
            ))}
          </ul>
        </div>
        <p className="text-[11px] text-[var(--muted)]">
          Free plan · no credit card · your data stays in your own workspace.
        </p>
      </div>

      <div className="flex items-center justify-center p-6">
        <div className="w-full max-w-sm">
          <Link href="/" className="lg:hidden flex items-center gap-2 mb-6">
            <span className="grid place-items-center w-8 h-8 rounded-lg bg-gradient-to-br from-[#6366f1] to-[#22d3ee] text-[#04070f] font-black text-xs">
              TL
            </span>
            <span className="text-[13px] font-bold">TradeLedger AI</span>
          </Link>
          <h1 className="text-[22px] font-bold tracking-tight">
            {mode === "signup" ? "Create your free account" : "Welcome back"}
          </h1>
          <p className="text-[12.5px] text-[var(--muted)] mt-1">
            {mode === "signup"
              ? "Email login only. Your journal is ready in seconds."
              : "Sign in to your trading journal."}
          </p>

          <form onSubmit={submit} className="mt-6 space-y-3.5">
            {mode === "signup" ? (
              <div>
                <label className="label" htmlFor="name">
                  Full name
                </label>
                <input
                  id="name"
                  className="input"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Alex Morgan"
                  autoComplete="name"
                  required
                />
              </div>
            ) : null}
            <div>
              <label className="label" htmlFor="email">
                Email
              </label>
              <input
                id="email"
                type="email"
                className="input"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                autoComplete="email"
                required
              />
            </div>
            <div>
              <label className="label" htmlFor="password">
                Password
              </label>
              <input
                id="password"
                type="password"
                className="input"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={mode === "signup" ? "At least 8 characters" : "••••••••"}
                autoComplete={mode === "signup" ? "new-password" : "current-password"}
                required
              />
            </div>

            {error ? (
              <div className="text-[12px] text-[var(--down)] bg-[rgba(251,113,133,0.1)] border border-[rgba(251,113,133,0.3)] rounded-lg px-3 py-2">
                {error}
              </div>
            ) : null}

            <button type="submit" className="btn btn-primary w-full" disabled={busy}>
              {busy ? "Please wait…" : mode === "signup" ? "Create account" : "Sign in"}
            </button>
          </form>

          <p className="text-[12px] text-[var(--muted)] mt-5 text-center">
            {mode === "signup" ? (
              <>
                Already have an account?{" "}
                <Link href="/login" className="text-[#a5b4fc] hover:underline">
                  Sign in
                </Link>
              </>
            ) : (
              <>
                New here?{" "}
                <Link href="/signup" className="text-[#a5b4fc] hover:underline">
                  Create a free account
                </Link>
              </>
            )}
          </p>
        </div>
      </div>
    </div>
  );
}
