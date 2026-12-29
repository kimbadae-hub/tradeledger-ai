"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export default function DeleteButton({
  url,
  label = "Delete",
  confirmText = "Delete this permanently?",
  redirectTo,
  className = "btn btn-sm btn-danger",
}: {
  url: string;
  label?: string;
  confirmText?: string;
  redirectTo?: string;
  className?: string;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  const run = async () => {
    if (!window.confirm(confirmText)) return;
    setBusy(true);
    await fetch(url, { method: "DELETE" });
    setBusy(false);
    if (redirectTo) router.push(redirectTo);
    router.refresh();
  };

  return (
    <button onClick={run} disabled={busy} className={className}>
      {busy ? "…" : label}
    </button>
  );
}
