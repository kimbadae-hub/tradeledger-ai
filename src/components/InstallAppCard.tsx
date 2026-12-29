"use client";

import { useEffect, useState } from "react";

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

export default function InstallAppCard() {
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(null);
  const [installed, setInstalled] = useState(false);
  const [isIOS, setIsIOS] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    const ua = window.navigator.userAgent;
    setIsIOS(/iPhone|iPad|iPod/i.test(ua));
    if (window.matchMedia("(display-mode: standalone)").matches) {
      setInstalled(true);
    }
    const onPrompt = (e: Event) => {
      e.preventDefault();
      setDeferred(e as BeforeInstallPromptEvent);
    };
    window.addEventListener("beforeinstallprompt", onPrompt);
    return () => window.removeEventListener("beforeinstallprompt", onPrompt);
  }, []);

  const install = async () => {
    if (!deferred) return;
    await deferred.prompt();
    const choice = await deferred.userChoice;
    setMessage(choice.outcome === "accepted" ? "Installing Traderledger on your device…" : "Install dismissed.");
    setDeferred(null);
  };

  return (
    <div className="card p-4 mt-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="text-[13px] font-semibold text-white">Install Traderledger on your phone</div>
          {installed ? (
            <p className="text-[11.5px] text-[var(--up)] mt-1">
              ✓ You&apos;re using the installed app — you&apos;re already running Traderledger full-screen!
            </p>
          ) : isIOS ? (
            <p className="text-[11.5px] text-[var(--muted)] mt-1">
              In Safari: tap the <strong className="text-white">Share</strong> button (square with arrow up) → scroll and tap{" "}
              <strong className="text-white">Add to Home Screen</strong>. Traderledger appears on your iPhone like an app!
            </p>
          ) : (
            <p className="text-[11.5px] text-[var(--muted)] mt-1">
              Use the Install button (or Chrome&apos;s ⋮ menu → <strong className="text-white">Install app / Add to Home screen</strong>) to put
              Traderledger on your home screen.
            </p>
          )}
        </div>
        {deferred && !installed ? (
          <button type="button" className="btn btn-primary" onClick={install}>
            ⬇ Install app
          </button>
        ) : null}
      </div>
      {message ? <div className="text-[11px] text-[var(--muted)] mt-2">{message}</div> : null}
    </div>
  );
}
