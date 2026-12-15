"use client";

import { useState } from "react";

export default function LoginForm({ back }: { back: string }) {
  const [login, setLogin] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErr("");
    const res = await fetch("/api/session", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ login, password }) });
    if (res.ok) {
      window.location.href = back;
      return;
    }
    setErr(((await res.json()) as { error?: string }).error ?? "登录失败");
    setBusy(false);
  };
  return (
    <form className="panel form" onSubmit={submit}>
      <label className="field">
        <span>邮箱或用户名</span>
        <input autoComplete="username" value={login} onChange={(e) => setLogin(e.target.value)} required />
      </label>
      <label className="field">
        <span>密码</span>
        <input type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
      </label>
      {err && <p className="msg-error" role="alert">{err}</p>}
      <button className="btn primary" disabled={busy}>{busy ? "登录中…" : "登录"}</button>
      <div className="or"><span>或者</span></div>
      <a className="btn" href={`/login/sso?back=${encodeURIComponent(back)}`}>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden><path d="M12 .5a12 12 0 0 0-3.8 23.4c.6.1.8-.3.8-.6v-2.1c-3.3.7-4-1.6-4-1.6-.6-1.4-1.4-1.8-1.4-1.8-1.1-.7.1-.7.1-.7 1.2.1 1.9 1.2 1.9 1.2 1.1 1.8 2.8 1.3 3.5 1 .1-.8.4-1.3.8-1.6-2.7-.3-5.5-1.3-5.5-5.9 0-1.3.5-2.4 1.2-3.2-.1-.3-.5-1.5.1-3.2 0 0 1-.3 3.3 1.2a11.5 11.5 0 0 1 6 0C17.3 4.6 18.3 5 18.3 5c.7 1.7.3 2.9.1 3.2.8.8 1.2 1.9 1.2 3.2 0 4.6-2.8 5.6-5.5 5.9.4.4.8 1.1.8 2.2v3.3c0 .3.2.7.8.6A12 12 0 0 0 12 .5z"/></svg>
        用 GitHub 登录
      </a>
      <a className="u muted" style={{ fontSize: 13, textAlign: "center" }} href="https://bbs.aiforus.cv/password-reset">忘记密码</a>
    </form>
  );
}
