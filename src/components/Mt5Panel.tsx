"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

const BRIDGE_SCRIPT = `"""
TradeLedger AI - MetaTrader 5 bridge
pip install MetaTrader5 requests
python tl_mt5_bridge.py
"""
import time
from datetime import datetime
import requests
import MetaTrader5 as mt5

BRIDGE_TOKEN = "tl_REPLACE_WITH_YOUR_TOKEN"
API_URL = "https://your-tradeledger-app/api/mt5/sync"

MT5_LOGIN = 12345678          # your MT5 account number
MT5_PASSWORD = "investor-password"   # READ-ONLY investor password
MT5_SERVER = "Broker-Live"

if not mt5.initialize(login=MT5_LOGIN, password=MT5_PASSWORD, server=MT5_SERVER):
    raise SystemExit(f"MT5 init failed: {mt5.last_error()}")

print("Connected to MT5. Streaming closed positions to TradeLedger...")

seen = set()
while True:
    deals = mt5.history_deals_get(datetime(2000, 1, 1), datetime.now())
    batch = []
    for d in deals or []:
        if d.entry != mt5.DEAL_ENTRY_OUT or d.ticket in seen:
            continue
        seen.add(d.ticket)
        batch.append({
            "ticket": d.ticket,
            "symbol": d.symbol,
            "type": "sell" if d.type == mt5.DEAL_TYPE_SELL else "buy",
            "volume": d.volume,
            "openPrice": d.price,
            "closePrice": d.price,
            "profit": d.profit,
            "commission": d.commission,
            "swap": d.swap,
            "closeTime": datetime.fromtimestamp(d.time).isoformat(),
            "comment": d.comment,
        })
    if batch:
        res = requests.post(
            API_URL,
            json={"token": BRIDGE_TOKEN, "trades": batch},
            timeout=20,
        )
        print("synced", res.status_code, res.text[:200])
    time.sleep(60)
`;

export default function Mt5Panel({
  account,
}: {
  account: {
    name: string;
    email: string;
    accountBalance: number;
    riskPerTrade: number;
    currency: string;
    timezone: string;
    mt5Login: string | null;
    mt5Server: string | null;
    mt5Status: string;
    mt5LastSyncAt: string | null;
    bridgeToken: string;
  };
}) {
  const router = useRouter();
  const [login, setLogin] = useState(account.mt5Login ?? "");
  const [server, setServer] = useState(account.mt5Server ?? "");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState<string | null>(null);

  const [profile, setProfile] = useState({
    name: account.name,
    accountBalance: String(account.accountBalance),
    riskPerTrade: String(account.riskPerTrade),
    currency: account.currency,
    timezone: account.timezone,
  });
  const [profileMsg, setProfileMsg] = useState<string | null>(null);

  const connect = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setMessage(null);
    const res = await fetch("/api/mt5/connection", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ login, server, password }),
    });
    const json = (await res.json()) as { error?: string };
    setBusy(false);
    if (!res.ok) {
      setError(json.error ?? "Could not connect");
      return;
    }
    setMessage("MT5 credentials saved. Run the bridge script below to stream your history.");
    setPassword("");
    router.refresh();
  };

  const disconnect = async () => {
    setBusy(true);
    await fetch("/api/mt5/connection", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ disconnect: true }),
    });
    setBusy(false);
    setMessage("MT5 disconnected.");
    router.refresh();
  };

  const testSync = async () => {
    setBusy(true);
    setError(null);
    setMessage(null);
    const res = await fetch("/api/mt5/sync", {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-bridge-token": account.bridgeToken },
      body: JSON.stringify({
        trades: [
          {
            ticket: `test-${Date.now()}`,
            symbol: "XAUUSD",
            type: "buy",
            volume: 0.2,
            openPrice: 2330,
            closePrice: 2342.5,
            sl: 2324,
            tp: 2345,
            profit: 250,
            commission: -1.4,
            swap: 0,
            openTime: new Date(Date.now() - 3600_000).toISOString(),
            closeTime: new Date().toISOString(),
            comment: "Bridge connectivity test",
          },
        ],
      }),
    });
    const json = (await res.json()) as { imported?: number; error?: string };
    setBusy(false);
    if (!res.ok) {
      setError(json.error ?? "Sync failed");
      return;
    }
    setMessage(`Bridge test OK — ${json.imported ?? 0} trade imported into your journal.`);
    router.refresh();
  };

  const saveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setProfileMsg(null);
    const res = await fetch("/api/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: profile.name,
        accountBalance: Number(profile.accountBalance),
        riskPerTrade: Number(profile.riskPerTrade),
        currency: profile.currency,
        timezone: profile.timezone,
      }),
    });
    setBusy(false);
    setProfileMsg(res.ok ? "Account settings saved." : "Could not save settings.");
    router.refresh();
  };

  const copy = async (text: string, key: string) => {
    await navigator.clipboard.writeText(text);
    setCopied(key);
    setTimeout(() => setCopied(null), 1600);
  };

  return (
    <div className="grid lg:grid-cols-2 gap-3">
      <div className="card p-4">
        <div className="flex items-center justify-between">
          <div>
            <div className="text-[13px] font-semibold text-white">MetaTrader 5 connection</div>
            <div className="text-[11px] text-[var(--muted)]">
              Read-only investor access — the bridge can never place or modify orders.
            </div>
          </div>
          <span className={`chip ${account.mt5Status === "connected" ? "chip-up" : ""}`}>
            {account.mt5Status}
          </span>
        </div>

        <form onSubmit={connect} className="mt-3 space-y-2.5">
          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="label">MT5 login</label>
              <input
                className="input mono"
                value={login}
                onChange={(e) => setLogin(e.target.value)}
                placeholder="12345678"
                required
              />
            </div>
            <div>
              <label className="label">Server</label>
              <input
                className="input"
                value={server}
                onChange={(e) => setServer(e.target.value)}
                placeholder="ICMarkets-Live12"
                required
              />
            </div>
          </div>
          <div>
            <label className="label">Investor (read-only) password</label>
            <input
              className="input"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              required
            />
          </div>
          <div className="flex items-center gap-2">
            <button className="btn btn-primary" disabled={busy}>
              {busy ? "Saving…" : account.mt5Status === "connected" ? "Update connection" : "Connect MT5"}
            </button>
            {account.mt5Status === "connected" ? (
              <button type="button" className="btn btn-danger" onClick={disconnect} disabled={busy}>
                Disconnect
              </button>
            ) : null}
            <button type="button" className="btn" onClick={testSync} disabled={busy}>
              Test bridge sync
            </button>
          </div>
        </form>

        {message ? (
          <div className="text-[11.5px] text-[var(--up)] bg-[rgba(52,211,153,0.1)] border border-[rgba(52,211,153,0.3)] rounded-lg px-3 py-2 mt-2">
            {message}
          </div>
        ) : null}
        {error ? (
          <div className="text-[11.5px] text-[var(--down)] bg-[rgba(251,113,133,0.1)] border border-[rgba(251,113,133,0.3)] rounded-lg px-3 py-2 mt-2">
            {error}
          </div>
        ) : null}

        <div className="mt-3 rounded-xl border border-[var(--border)] bg-white/[0.03] p-3">
          <div className="text-[10px] uppercase tracking-[0.12em] text-[var(--muted)] font-semibold">
            Bridge token
          </div>
          <div className="flex items-center gap-2 mt-1.5">
            <code className="mono text-[11px] text-white truncate flex-1">{account.bridgeToken}</code>
            <button className="btn btn-sm" onClick={() => copy(account.bridgeToken, "token")}>
              {copied === "token" ? "Copied ✓" : "Copy"}
            </button>
          </div>
          <div className="text-[10.5px] text-[var(--muted)] mt-1.5">
            Last sync:{" "}
            {account.mt5LastSyncAt ? new Date(account.mt5LastSyncAt).toLocaleString() : "never"}
          </div>
        </div>
      </div>

      <div className="card p-4">
        <div className="text-[13px] font-semibold text-white">Account &amp; risk settings</div>
        <div className="text-[11px] text-[var(--muted)]">
          Used for position sizing, equity curve and stage progression.
        </div>
        <form onSubmit={saveProfile} className="mt-3 space-y-2.5">
          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="label">Display name</label>
              <input
                className="input"
                value={profile.name}
                onChange={(e) => setProfile({ ...profile, name: e.target.value })}
              />
            </div>
            <div>
              <label className="label">Email</label>
              <input className="input" value={account.email} disabled />
            </div>
            <div>
              <label className="label">Account balance</label>
              <input
                className="input mono"
                type="number"
                step="0.01"
                value={profile.accountBalance}
                onChange={(e) => setProfile({ ...profile, accountBalance: e.target.value })}
              />
            </div>
            <div>
              <label className="label">Risk per trade (%)</label>
              <input
                className="input mono"
                type="number"
                step="0.1"
                value={profile.riskPerTrade}
                onChange={(e) => setProfile({ ...profile, riskPerTrade: e.target.value })}
              />
            </div>
            <div>
              <label className="label">Currency</label>
              <select
                className="select"
                value={profile.currency}
                onChange={(e) => setProfile({ ...profile, currency: e.target.value })}
              >
                {["USD", "EUR", "GBP", "NGN", "ZAR", "JPY"].map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">Timezone</label>
              <select
                className="select"
                value={profile.timezone}
                onChange={(e) => setProfile({ ...profile, timezone: e.target.value })}
              >
                {["UTC", "Africa/Lagos", "Europe/London", "America/New_York", "Asia/Dubai", "Asia/Tokyo"].map(
                  (t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ),
                )}
              </select>
            </div>
          </div>
          {profileMsg ? <div className="text-[11.5px] text-[var(--up)]">{profileMsg}</div> : null}
          <button className="btn btn-primary" disabled={busy}>
            {busy ? "Saving…" : "Save settings"}
          </button>
        </form>
      </div>

      <div className="card p-4 lg:col-span-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="text-[13px] font-semibold text-white">MT5 bridge script</div>
            <div className="text-[11px] text-[var(--muted)]">
              Run this on the machine with MT5 installed. It streams closed deals into your journal every
              60 seconds.
            </div>
          </div>
          <button className="btn btn-sm" onClick={() => copy(BRIDGE_SCRIPT, "script")}>
            {copied === "script" ? "Copied ✓" : "Copy script"}
          </button>
        </div>
        <pre className="mt-3 text-[10.5px] leading-relaxed mono bg-[rgba(3,6,12,0.85)] border border-[var(--border)] rounded-xl p-3 overflow-x-auto scroll-thin max-h-[340px]">
          {BRIDGE_SCRIPT}
        </pre>
        <div className="text-[10.5px] text-[var(--muted)] mt-2">
          Prefer curl? POST your closed deals to{" "}
          <code className="mono text-white">/api/mt5/sync</code> with header{" "}
          <code className="mono text-white">x-bridge-token: {account.bridgeToken.slice(0, 12)}…</code> and a{" "}
          <code className="mono text-white">{`{ "trades": [ … ] }`}</code> body.
        </div>
      </div>
    </div>
  );
}
