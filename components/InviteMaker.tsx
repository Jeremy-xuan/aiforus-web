"use client";

import { useState } from "react";

export default function InviteMaker() {
  const [note, setNote] = useState("");
  const [days, setDays] = useState(7);
  const [link, setLink] = useState("");
  const [err, setErr] = useState("");
  const [copied, setCopied] = useState(false);
  const make = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr("");
    setCopied(false);
    const res = await fetch("/api/invites", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ note, days }) });
    const d = (await res.json()) as { link?: string; error?: string };
    if (res.ok && d.link) setLink(d.link);
    else setErr(d.error ?? "生成失败");
  };
  return (
    <form className="panel form" onSubmit={make}>
      <label className="field"><span>备注（只有你自己看得到）</span>
        <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="比如：给 3 班的小林" maxLength={100} />
      </label>
      <label className="field"><span>有效期</span>
        <select value={days} onChange={(e) => setDays(Number(e.target.value))}>
          <option value={1}>1 天</option><option value={7}>7 天</option><option value={30}>30 天</option>
        </select>
      </label>
      <button className="btn primary">生成邀请链接</button>
      {err && <p className="msg-error">{err}</p>}
      {link && (
        <div className="invite-link">
          <code className="mono">{link}</code>
          <button type="button" className="btn sm" onClick={async () => { await navigator.clipboard.writeText(link); setCopied(true); }}>
            {copied ? "已复制" : "复制"}
          </button>
        </div>
      )}
    </form>
  );
}
