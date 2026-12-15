"use client";

import { useState } from "react";

export default function InviteForm({ inviteKey }: { inviteKey: string }) {
  const [f, setF] = useState({ username: "", email: "", password: "", name: "" });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [done, setDone] = useState("");
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value });
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErr("");
    const res = await fetch("/api/invite/accept", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ key: inviteKey, ...f }) });
    const d = (await res.json()) as { error?: string; message?: string };
    if (res.ok) setDone(d.message || "注册成功！验证邮件已经发到你的邮箱，点开链接后就能登录。");
    else setErr(d.error ?? "注册失败");
    setBusy(false);
  };
  if (done) {
    return (
      <div className="panel">
        <h3>欢迎加入</h3>
        <p style={{ margin: 0 }}>{done}</p>
        <p className="muted" style={{ margin: 0, fontSize: 13 }}>用 QQ 邮箱的话，验证邮件可能在垃圾箱里。</p>
        <a className="btn primary" href="/login">去登录</a>
      </div>
    );
  }
  return (
    <form className="panel form" onSubmit={submit}>
      <label className="field"><span>用户名</span>
        <input value={f.username} onChange={set("username")} required pattern="[A-Za-z0-9_.\-]{3,20}" autoComplete="username" />
        <small>别人 @ 你时用的名字：英文字母、数字、下划线，3–20 位</small>
      </label>
      <label className="field"><span>邮箱</span>
        <input type="email" value={f.email} onChange={set("email")} required autoComplete="email" />
        <small>用来收验证邮件和找回密码</small>
      </label>
      <label className="field"><span>密码</span>
        <input type="password" value={f.password} onChange={set("password")} required minLength={10} autoComplete="new-password" />
        <small>至少 10 位。所有社员工具都用这个账号登录，工具页面永远不会问你要密码</small>
      </label>
      <label className="field"><span>昵称（可选）</span>
        <input value={f.name} onChange={set("name")} maxLength={40} />
        <small>论坛对外公开，不想写真名可以不填</small>
      </label>
      {err && <p className="msg-error" role="alert">{err}</p>}
      <button className="btn primary" disabled={busy}>{busy ? "注册中…" : "注册并加入"}</button>
    </form>
  );
}
