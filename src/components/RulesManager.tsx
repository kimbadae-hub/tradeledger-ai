"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export type RuleItem = {
  id: number;
  title: string;
  category: string;
  description: string | null;
  isActive: boolean;
};

const CATEGORIES = ["risk", "setup", "discipline", "timing", "psychology", "management"];

export default function RulesManager({
  rules,
  adherence,
}: {
  rules: RuleItem[];
  adherence: Record<number, { followed: number; total: number; pct: number }>;
}) {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("risk");
  const [description, setDescription] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const res = await fetch("/api/rules", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title, category, description }),
    });
    const json = (await res.json()) as { error?: string };
    setBusy(false);
    if (!res.ok) {
      setError(json.error ?? "Could not save rule");
      return;
    }
    setTitle("");
    setDescription("");
    router.refresh();
  };

  const toggle = async (rule: RuleItem) => {
    await fetch("/api/rules", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: rule.id, isActive: !rule.isActive }),
    });
    router.refresh();
  };

  const remove = async (rule: RuleItem) => {
    if (!window.confirm(`Delete rule "${rule.title}"?`)) return;
    await fetch(`/api/rules?id=${rule.id}`, { method: "DELETE" });
    router.refresh();
  };

  return (
    <div className="grid lg:grid-cols-[1.15fr_0.85fr] gap-3">
      <div className="space-y-2.5">
        {rules.map((rule) => {
          const stat = adherence[rule.id];
          return (
            <div key={rule.id} className="card p-3.5">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className={`chip ${rule.isActive ? "chip-up" : ""}`}>{rule.category}</span>
                    {!rule.isActive ? <span className="chip">paused</span> : null}
                  </div>
                  <div className="text-[13px] font-semibold text-white mt-1.5">{rule.title}</div>
                  {rule.description ? (
                    <p className="text-[11.5px] text-[var(--muted)] mt-1">{rule.description}</p>
                  ) : null}
                  {stat && stat.total > 0 ? (
                    <div className="mt-2 flex items-center gap-2">
                      <div className="w-28 h-1.5 rounded-full bg-white/10 overflow-hidden">
                        <div
                          className="h-full rounded-full"
                          style={{
                            width: `${Math.min(100, stat.pct)}%`,
                            background:
                              stat.pct >= 70
                                ? "linear-gradient(90deg,#059669,#34d399)"
                                : stat.pct >= 40
                                  ? "linear-gradient(90deg,#b45309,#fbbf24)"
                                  : "linear-gradient(90deg,#be123c,#fb7185)",
                          }}
                        />
                      </div>
                      <span className="mono text-[10.5px] text-[var(--muted)]">
                        {stat.followed}/{stat.total} trades · {stat.pct.toFixed(0)}%
                      </span>
                    </div>
                  ) : (
                    <div className="text-[10.5px] text-[var(--muted)] mt-2">
                      Not tagged on any trade yet.
                    </div>
                  )}
                </div>
                <div className="flex flex-col gap-1.5">
                  <button className="btn btn-sm" onClick={() => toggle(rule)}>
                    {rule.isActive ? "Pause" : "Activate"}
                  </button>
                  <button className="btn btn-sm btn-danger" onClick={() => remove(rule)}>
                    Delete
                  </button>
                </div>
              </div>
            </div>
          );
        })}
        {!rules.length ? (
          <div className="card p-6 text-center text-[12px] text-[var(--muted)]">
            No rules yet. Add your first non-negotiable rule on the right →
          </div>
        ) : null}
      </div>

      <div className="card p-4 h-fit">
        <div className="text-[13px] font-semibold text-white">Add a rule</div>
        <p className="text-[11.5px] text-[var(--muted)] mt-1">
          Rules are the checklist you tag on every trade. Adherence is tracked per rule so you can see
          which discipline leaks cost you money.
        </p>
        <form onSubmit={add} className="mt-3 space-y-2.5">
          <div>
            <label className="label">Rule</label>
            <input
              className="input"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. No trades in the first 15 minutes"
              required
            />
          </div>
          <div>
            <label className="label">Category</label>
            <select className="select" value={category} onChange={(e) => setCategory(e.target.value)}>
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="label">Why it matters</label>
            <textarea
              className="textarea"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="The reasoning behind the rule…"
            />
          </div>
          {error ? <div className="text-[11.5px] text-[var(--down)]">{error}</div> : null}
          <button className="btn btn-primary w-full" disabled={busy}>
            {busy ? "Saving…" : "Add rule"}
          </button>
        </form>
      </div>
    </div>
  );
}
