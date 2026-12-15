"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export default function MarkAllRead() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  return (
    <button className="btn sm" disabled={busy} onClick={async () => {
      setBusy(true);
      await fetch("/api/notifications/read", { method: "PUT", headers: { "Content-Type": "application/json" }, body: "{}" });
      router.refresh();
      setBusy(false);
    }}>全部标为已读</button>
  );
}
