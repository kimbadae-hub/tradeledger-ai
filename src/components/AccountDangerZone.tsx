"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export default function AccountDangerZone() {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const runDelete = async () => {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/account/delete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ confirm: "DELETE" }),
      });
      if (!res.ok) {
        const json = (await res.json()) as { error?: string };
        setError(json.error ?? "Could not delete account.");
        setBusy(false);
        return;
      }
      router.push("/");
      router.refresh();
    } catch {
      setError("Network error — please try again.");
      setBusy(false);
    }
  };

  return (
    <div className="card p-4 mt-3 border-[rgba(251,113,133,0.28)]">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="text-[13px] font-semibold text-[#fda4af]">Delete my account</div>
          <p className="text-[11.5px] text-[var(--muted)] mt-1 max-w-xl">
            Permanently deletes your login, all journaled trades, notes, rules, price alerts and AI
            messages from Traderledger&apos;s database. This cannot be undone.
          </p>
        </div>

        {step === 0 ? (
          <button type="button" className="btn btn-danger" onClick={() => setStep(1)}>
            Delete my account
          </button>
        ) : (
          <div className="flex items-center gap-2">
            <button type="button" className="btn btn-danger" onClick={runDelete} disabled={busy}>
              {busy ? "Deleting…" : "Yes, permanently delete"}
            </button>
            <button
              type="button"
              className="btn"
              onClick={() => setStep(0)}
              disabled={busy}
            >
              Cancel
            </button>
          </div>
        )}
      </div>
      {error ? <div className="text-[11.5px] text-[var(--down)] mt-2">{error}</div> : null}
    </div>
  );
}
