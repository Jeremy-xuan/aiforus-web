"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

interface SettingsFormProps {
  name: string;
  bio: string;
  avatar: string;
  digest: boolean;
}

export default function SettingsForm(p: SettingsFormProps) {
  const router = useRouter();
  const [name, setName] = useState(p.name);
  const [bio, setBio] = useState(p.bio);
  const [digest, setDigest] = useState(p.digest);
  const [avatar, setAvatar] = useState(p.avatar);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    const res = await fetch("/api/profile", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name, bio, digest }) });
    const d = (await res.json()) as { error?: string };
    setMsg(res.ok ? { ok: true, text: "已保存" } : { ok: false, text: d.error ?? "保存失败" });
    setBusy(false);
    router.refresh();
  };

  const changeAvatar = async (file: File) => {
    const fd = new FormData();
    fd.set("file", file);
    fd.set("type", "avatar");
    const up = await fetch("/api/upload", { method: "POST", body: fd });
    const u = (await up.json()) as { id?: number; error?: string };
    if (!up.ok || !u.id) return setMsg({ ok: false, text: u.error ?? "上传失败" });
    const res = await fetch("/api/profile/avatar", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ upload_id: u.id }) });
    if (!res.ok) return setMsg({ ok: false, text: "换头像失败" });
    setAvatar(URL.createObjectURL(file));
    setMsg({ ok: true, text: "头像已更换（其他页面可能要过一会儿才更新）" });
  };

  return (
    <form className="panel form" onSubmit={save}>
      <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
        <span className="avatar" style={{ width: 72, height: 72 }}>{avatar && <img src={avatar} alt="" />}</span>
        <label className="btn sm">
          换头像
          <input type="file" accept="image/*" hidden onChange={(e) => e.target.files?.[0] && changeAvatar(e.target.files[0])} />
        </label>
      </div>
      <label className="field"><span>昵称</span>
        <input value={name} onChange={(e) => setName(e.target.value)} maxLength={60} />
        <small>论坛内容对外公开，不想写真名可以留空</small>
      </label>
      <label className="field"><span>简介</span>
        <textarea rows={4} value={bio} onChange={(e) => setBio(e.target.value)} maxLength={3000} />
      </label>
      <label className="check">
        <input type="checkbox" checked={digest} onChange={(e) => setDigest(e.target.checked)} />
        有一段时间没来时，给我发邮件摘要
      </label>
      {msg && <p className={msg.ok ? "msg-ok" : "msg-error"} role="status">{msg.text}</p>}
      <button className="btn primary" disabled={busy}>{busy ? "保存中…" : "保存"}</button>
    </form>
  );
}
