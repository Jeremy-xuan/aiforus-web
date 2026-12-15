"use client";

import { useState } from "react";
import { miniMarkdown } from "@/lib/miniMarkdown";

interface ReviewItemProps {
  id: number;
  version: number;
  title: string;
  meta: string;
  html: string;
  raw: string;
}

export default function ReviewItem(p: ReviewItemProps) {
  const [state, setState] = useState<"idle" | "busy" | "approved" | "rejected">("idle");
  const [err, setErr] = useState("");
  const act = async (action: "approve_post" | "reject_post") => {
    setState("busy");
    const res = await fetch(`/api/review/${p.id}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action, version: p.version }) });
    if (res.ok) setState(action === "approve_post" ? "approved" : "rejected");
    else {
      setErr(((await res.json()) as { error?: string }).error ?? "操作失败");
      setState("idle");
    }
  };
  return (
    <article className={`card review-card ${state}`}>
      <div className="card-meta">{p.meta}</div>
      <h2 className="card-title" style={{ fontSize: 18, margin: 0 }}>{p.title}</h2>
      <div className="prose" style={{ fontSize: 15 }} dangerouslySetInnerHTML={{ __html: p.html || miniMarkdown(p.raw) }} />
      {state === "approved" && <p className="msg-ok">已通过，已经公开。</p>}
      {state === "rejected" && <p className="msg-error">已拒绝。</p>}
      {err && <p className="msg-error">{err}</p>}
      {(state === "idle" || state === "busy") && (
        <div style={{ display: "flex", gap: 8 }}>
          <button className="btn primary sm" disabled={state === "busy"} onClick={() => act("approve_post")}>通过</button>
          <button className="btn sm" disabled={state === "busy"} onClick={() => act("reject_post")}>拒绝</button>
        </div>
      )}
    </article>
  );
}
