"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { TradeDraft } from "@/lib/ai";
import { computePnl } from "@/lib/instruments";
import { money, num } from "@/lib/format";

type Msg = {
  role: "user" | "assistant";
  content: string;
  draft?: TradeDraft | null;
  engine?: string;
};

function renderInline(text: string) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((p, i) =>
    p.startsWith("**") && p.endsWith("**") ? (
      <strong key={i}>{p.slice(2, -2)}</strong>
    ) : (
      <span key={i}>{p}</span>
    ),
  );
}

function RichText({ text }: { text: string }) {
  const lines = text.split("\n");
  return (
    <div className="prose-ai text-[12.5px] leading-relaxed text-white/85">
      {lines.map((line, i) => {
        if (!line.trim()) return <div key={i} className="h-1.5" />;
        if (/^[•\-*]\s/.test(line)) {
          return (
            <div key={i} className="flex gap-1.5">
              <span className="text-[#818cf8]">•</span>
              <span>{renderInline(line.replace(/^[•\-*]\s/, ""))}</span>
            </div>
          );
        }
        return <p key={i}>{renderInline(line)}</p>;
      })}
    </div>
  );
}

export default function AiChat({
  quickPrompts,
  engineAvailable,
  currency,
}: {
  quickPrompts: string[];
  engineAvailable: boolean;
  currency: string;
}) {
  const router = useRouter();
  const [messages, setMessages] = useState<Msg[]>([
    {
      role: "assistant",
      content:
        "I'm your TradeLedger AI coach. I can read your journal, document trades from plain English, size positions, audit rule adherence and explain your edge.\n\nTry: *Log a trade: long 0.5 lots XAUUSD entry 2338.40 stop 2332 closed 2352.10 breakout*",
    },
  ]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [savedId, setSavedId] = useState<number | null>(null);
  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, busy]);

  const send = async (text: string) => {
    const message = text.trim();
    if (!message || busy) return;
    setInput("");
    setSavedId(null);
    const history = messages
      .filter((m) => m.role === "user" || m.content)
      .slice(-8)
      .map((m) => ({ role: m.role, content: m.content }));
    setMessages((m) => [...m, { role: "user", content: message }]);
    setBusy(true);
    try {
      const res = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message, history }),
      });
      const json = (await res.json()) as {
        reply?: string;
        draft?: TradeDraft | null;
        engine?: string;
        error?: string;
      };
      setMessages((m) => [
        ...m,
        {
          role: "assistant",
          content: json.reply ?? json.error ?? "Something went wrong.",
          draft: json.draft ?? null,
          engine: json.engine,
        },
      ]);
    } catch {
      setMessages((m) => [
        ...m,
        { role: "assistant", content: "Network error — please try again." },
      ]);
    }
    setBusy(false);
  };

  const saveDraft = async (draft: TradeDraft) => {
    setBusy(true);
    const res = await fetch("/api/trades", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...draft, source: "ai" }),
    });
    const json = (await res.json()) as { trade?: { id: number }; error?: string };
    setBusy(false);
    if (res.ok && json.trade) {
      setSavedId(json.trade.id);
      router.refresh();
    } else {
      setMessages((m) => [
        ...m,
        { role: "assistant", content: json.error ?? "Could not save that trade." },
      ]);
    }
  };

  return (
    <div className="card flex flex-col h-[calc(100vh-190px)] min-h-[520px]">
      <div className="flex items-center justify-between px-4 py-3 border-b border-[var(--border)]">
        <div className="flex items-center gap-2">
          <span className="grid place-items-center w-7 h-7 rounded-lg bg-gradient-to-br from-[#6366f1] to-[#22d3ee] text-[#04070f] text-[11px] font-black">
            AI
          </span>
          <div>
            <div className="text-[12.5px] font-semibold text-white">Trade documentation coach</div>
            <div className="text-[10px] text-[var(--muted)]">
              {engineAvailable ? "OpenAI connected" : "On-device parsing engine"} · reads your live journal
            </div>
          </div>
        </div>
        <span className="chip chip-brand">journal-aware</span>
      </div>

      <div className="flex-1 overflow-y-auto scroll-thin px-4 py-3 space-y-3">
        {messages.map((m, i) => (
          <div key={i} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
            <div
              className={`max-w-[86%] rounded-2xl px-3.5 py-2.5 ${
                m.role === "user"
                  ? "bg-gradient-to-br from-[#4f46e5] to-[#0e7490] text-white"
                  : "bg-white/[0.05] border border-[var(--border)]"
              }`}
            >
              {m.role === "user" ? (
                <p className="text-[12.5px] leading-relaxed whitespace-pre-wrap">{m.content}</p>
              ) : (
                <>
                  <RichText text={m.content} />
                  {m.draft ? (
                    <div className="mt-2.5 rounded-xl border border-[rgba(99,102,241,0.4)] bg-[rgba(99,102,241,0.1)] p-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10px] uppercase tracking-[0.1em] text-[#a5b4fc] font-semibold">
                          Draft trade
                        </span>
                        <span className="chip">ai</span>
                      </div>
                      <div className="mt-1.5 grid grid-cols-2 gap-x-3 gap-y-1 text-[11.5px]">
                        <span className="text-[var(--muted)]">Instrument</span>
                        <span className="text-right text-white font-semibold">{m.draft.instrument}</span>
                        <span className="text-[var(--muted)]">Side</span>
                        <span className={`text-right ${m.draft.direction === "long" ? "text-[var(--up)]" : "text-[var(--down)]"}`}>
                          {m.draft.direction} {num(m.draft.lotSize, 2)} lots
                        </span>
                        <span className="text-[var(--muted)]">Entry</span>
                        <span className="text-right mono">{m.draft.entryPrice}</span>
                        <span className="text-[var(--muted)]">Exit</span>
                        <span className="text-right mono">{m.draft.exitPrice ?? "open"}</span>
                        <span className="text-[var(--muted)]">Stop / Target</span>
                        <span className="text-right mono">
                          {m.draft.stopLoss ?? "—"} / {m.draft.takeProfit ?? "—"}
                        </span>
                        {m.draft.exitPrice ? (
                          <>
                            <span className="text-[var(--muted)]">P&L</span>
                            <span
                              className={`text-right mono font-semibold ${
                                computePnl({
                                  instrument: m.draft.instrument,
                                  direction: m.draft.direction,
                                  lotSize: m.draft.lotSize,
                                  entryPrice: m.draft.entryPrice,
                                  exitPrice: m.draft.exitPrice,
                                  stopLoss: m.draft.stopLoss,
                                }).net >= 0
                                  ? "text-[var(--up)]"
                                  : "text-[var(--down)]"
                              }`}
                            >
                              {money(
                                computePnl({
                                  instrument: m.draft.instrument,
                                  direction: m.draft.direction,
                                  lotSize: m.draft.lotSize,
                                  entryPrice: m.draft.entryPrice,
                                  exitPrice: m.draft.exitPrice,
                                  stopLoss: m.draft.stopLoss,
                                }).net,
                                currency,
                              )}
                            </span>
                          </>
                        ) : null}
                      </div>
                      <button
                        className="btn btn-primary btn-sm w-full mt-2"
                        disabled={busy || savedId !== null}
                        onClick={() => saveDraft(m.draft as TradeDraft)}
                      >
                        {savedId ? "Saved to journal ✓" : busy ? "Saving…" : "Save to journal"}
                      </button>
                      {savedId ? (
                        <a href={`/trades/${savedId}`} className="block text-center text-[10.5px] text-[#a5b4fc] mt-1">
                          View trade →
                        </a>
                      ) : null}
                    </div>
                  ) : null}
                </>
              )}
            </div>
          </div>
        ))}
        {busy ? (
          <div className="flex items-center gap-2 text-[11px] text-[var(--muted)]">
            <span className="live-dot" /> analysing your journal…
          </div>
        ) : null}
        <div ref={endRef} />
      </div>

      <div className="px-3 pb-3">
        <div className="flex gap-1.5 overflow-x-auto scroll-thin pb-2">
          {quickPrompts.map((p) => (
            <button key={p} className="chip whitespace-nowrap hover:text-white" onClick={() => send(p)}>
              {p}
            </button>
          ))}
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            send(input);
          }}
          className="flex items-end gap-2"
        >
          <textarea
            className="textarea resize-none"
            rows={2}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                send(input);
              }
            }}
            placeholder="Describe a trade, ask about your stats, or request a position size…"
          />
          <button className="btn btn-primary" disabled={busy || !input.trim()}>
            Send
          </button>
        </form>
      </div>
    </div>
  );
}
