"use client";

import DOMPurify from "dompurify";
import { marked } from "marked";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Denoise } from "./loaders";

export interface CategoryOption {
  id: number;
  name: string;
  no: number;
  color: string;
  template?: string;
}

interface ComposerProps {
  mode: "topic" | "reply" | "edit";
  categories?: CategoryOption[];
  defaultCategory?: number;
  topicId?: number;
  replyTo?: number;
  postId?: number;
  initial?: string;
  onDone?: (r: { topic_id?: number; topic_slug?: string; post_number?: number; pending?: boolean }) => void;
  onCancel?: () => void;
  compact?: boolean;
}

type Tool = { key: string; label: string; title: string; run: () => void; wide?: boolean };

marked.use({ gfm: true, breaks: true });

// 编辑器：Markdown、实时预览（可并排）、拖拽 / 粘贴 / 选择上传、@ 提及补全、自动保存草稿、快捷键
export default function Composer({ mode, categories = [], defaultCategory, topicId, replyTo, postId, initial = "", onDone, onCancel, compact }: ComposerProps) {
  const draftKey = mode === "topic" ? "ac-draft:new" : mode === "reply" ? `ac-draft:reply:${topicId}:${replyTo ?? 0}` : null;
  const firstCat = defaultCategory ?? categories[0]?.id;
  const [title, setTitle] = useState("");
  const [cat, setCat] = useState<number | undefined>(firstCat);
  const [raw, setRaw] = useState(initial || categories.find((c) => c.id === firstCat)?.template || "");
  const [view, setView] = useState<"write" | "preview" | "split">("write");
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(0);
  const [msg, setMsg] = useState<{ kind: "error" | "ok" | "info"; text: string } | null>(null);
  const [drag, setDrag] = useState(false);
  const [full, setFull] = useState(false);
  const [urls, setUrls] = useState<Record<string, string>>({});
  const [mention, setMention] = useState<{ term: string; start: number; users: { username: string; name: string }[]; active: number } | null>(null);
  const area = useRef<HTMLTextAreaElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const restored = useRef(false);

  // ---------- 草稿：打开时恢复，输入时自动保存 ----------
  useEffect(() => {
    if (!draftKey || restored.current) return;
    restored.current = true;
    try {
      const d = JSON.parse(localStorage.getItem(draftKey) ?? "null") as { title?: string; raw?: string; cat?: number } | null;
      if (d?.raw && d.raw.trim() && d.raw !== raw) {
        setRaw(d.raw);
        if (d.title) setTitle(d.title);
        if (d.cat) setCat(d.cat);
        setMsg({ kind: "info", text: "已恢复上次没发出去的草稿。" });
      }
    } catch {
      /* 草稿坏了就不管 */
    }
  }, [draftKey, raw]);
  useEffect(() => {
    if (!draftKey) return;
    const t = setTimeout(() => {
      try {
        if (raw.trim() || title.trim()) localStorage.setItem(draftKey, JSON.stringify({ title, raw, cat }));
      } catch {
        /* 存不下就算了 */
      }
    }, 600);
    return () => clearTimeout(t);
  }, [draftKey, raw, title, cat]);

  // ---------- 文本操作 ----------
  const wrap = useCallback((before: string, after = "", placeholder = "") => {
    const el = area.current;
    if (!el) return;
    const s = el.selectionStart;
    const e = el.selectionEnd;
    const sel = el.value.slice(s, e) || placeholder;
    const next = el.value.slice(0, s) + before + sel + after + el.value.slice(e);
    setRaw(next);
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(s + before.length, s + before.length + sel.length);
    });
  }, []);

  // 给选中的每一行加前缀（列表、引用、标题）
  const linePrefix = useCallback((prefix: string | ((i: number) => string)) => {
    const el = area.current;
    if (!el) return;
    const v = el.value;
    const s = v.lastIndexOf("\n", el.selectionStart - 1) + 1;
    const eIdx = v.indexOf("\n", el.selectionEnd);
    const e = eIdx === -1 ? v.length : eIdx;
    const block = v.slice(s, e).split("\n").map((l, i) => (typeof prefix === "function" ? prefix(i) : prefix) + l).join("\n");
    setRaw(v.slice(0, s) + block + v.slice(e));
    requestAnimationFrame(() => { el.focus(); el.setSelectionRange(s, s + block.length); });
  }, []);

  const insertBlock = useCallback((text: string) => {
    const el = area.current;
    if (!el) return;
    const s = el.selectionStart;
    const v = el.value;
    const pre = s > 0 && v[s - 1] !== "\n" ? "\n\n" : "";
    setRaw(v.slice(0, s) + pre + text + "\n" + v.slice(s));
    requestAnimationFrame(() => { el.focus(); const p = s + pre.length + text.length + 1; el.setSelectionRange(p, p); });
  }, []);

  const tools: Tool[] = [
    { key: "h", label: "H", title: "标题", run: () => linePrefix("## ") },
    { key: "b", label: "B", title: "加粗（Ctrl/⌘+B）", run: () => wrap("**", "**", "加粗") },
    { key: "i", label: "I", title: "斜体（Ctrl/⌘+I）", run: () => wrap("*", "*", "斜体") },
    { key: "s", label: "S", title: "删除线", run: () => wrap("~~", "~~", "删除") },
    { key: "q", label: "❝", title: "引用", run: () => linePrefix("> ") },
    { key: "ul", label: "•", title: "无序列表", run: () => linePrefix("- ") },
    { key: "ol", label: "1.", title: "有序列表", run: () => linePrefix((i) => `${i + 1}. `) },
    { key: "task", label: "☐", title: "待办清单", run: () => linePrefix("- [ ] ") },
    { key: "code", label: "</>", title: "行内代码", run: () => wrap("`", "`", "code"), wide: true },
    { key: "block", label: "{ }", title: "代码块", run: () => wrap("\n```python\n", "\n```\n", "print('hello')"), wide: true },
    { key: "table", label: "▦", title: "表格", run: () => insertBlock("| 列 1 | 列 2 |\n| --- | --- |\n|  |  |") },
    { key: "hr", label: "—", title: "分割线", run: () => insertBlock("---") },
    { key: "link", label: "🔗", title: "链接（Ctrl/⌘+K）", run: () => wrap("[", "](https://)", "链接文字") },
    { key: "file", label: "📎", title: "图片或附件", run: () => fileInput.current?.click() },
  ];

  // ---------- 上传 ----------
  const upload = async (files: FileList | File[]) => {
    for (const f of Array.from(files)) {
      setUploading((n) => n + 1);
      const marker = `![上传中：${f.name}…]()`;
      setRaw((r) => `${r}${r && !r.endsWith("\n") ? "\n" : ""}${marker}\n`);
      const fd = new FormData();
      fd.set("file", f);
      try {
        const res = await fetch("/api/upload", { method: "POST", body: fd });
        const d = (await res.json()) as { markdown?: string; error?: string; shortUrl?: string; url?: string };
        if (!res.ok || !d.markdown) throw new Error(d.error || "上传失败");
        setRaw((r) => r.replace(marker, d.markdown!));
        if (d.shortUrl && d.url) setUrls((m) => ({ ...m, [d.shortUrl!]: d.url! }));
      } catch (e: unknown) {
        setRaw((r) => r.replace(marker + "\n", "").replace(marker, ""));
        setMsg({ kind: "error", text: `${f.name}：${e instanceof Error ? e.message : "上传失败"}` });
      } finally {
        setUploading((n) => n - 1);
      }
    }
  };

  // ---------- @ 提及 ----------
  const checkMention = useCallback(async (value: string, caret: number) => {
    const m = value.slice(0, caret).match(/(^|[\s(（，。,])@([\w.\-]{1,20})$/);
    if (!m) return setMention(null);
    const term = m[2];
    const start = caret - term.length;
    try {
      const res = await fetch(`/api/users?term=${encodeURIComponent(term)}`);
      const d = (await res.json()) as { users?: { username: string; name: string }[] };
      setMention(d.users?.length ? { term, start, users: d.users, active: 0 } : null);
    } catch {
      setMention(null);
    }
  }, []);
  const pickMention = (username: string) => {
    if (!mention) return;
    const el = area.current;
    const end = mention.start + mention.term.length;
    const next = raw.slice(0, mention.start) + username + " " + raw.slice(end);
    setRaw(next);
    setMention(null);
    requestAnimationFrame(() => { if (el) { el.focus(); const p = mention.start + username.length + 1; el.setSelectionRange(p, p); } });
  };

  // ---------- 分区 ----------
  const pickCategory = (id: number) => {
    const prev = categories.find((c) => c.id === cat);
    const next = categories.find((c) => c.id === id);
    if (!raw.trim() || (prev?.template && raw.trim() === prev.template.trim())) setRaw(next?.template ?? "");
    setCat(id);
  };

  // ---------- 发送 ----------
  const submit = async () => {
    setMsg(null);
    if (mode === "topic" && title.trim().length < 4) return setMsg({ kind: "error", text: "标题至少 4 个字。" });
    if (raw.trim().length < 2) return setMsg({ kind: "error", text: "内容太短了。" });
    if (uploading > 0) return setMsg({ kind: "error", text: "还有文件在上传，等一下再发。" });
    setBusy(true);
    try {
      const url = mode === "edit" ? `/api/posts/${postId}` : "/api/posts";
      const body = mode === "topic" ? { title, raw, category: cat } : mode === "reply" ? { topic_id: topicId, reply_to_post_number: replyTo, raw } : { raw };
      const res = await fetch(url, { method: mode === "edit" ? "PUT" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const d = (await res.json()) as { error?: string; pending?: boolean; topic_id?: number; topic_slug?: string; post_number?: number };
      if (!res.ok) throw new Error(d.error || "发送失败");
      if (draftKey) localStorage.removeItem(draftKey);
      if (d.pending) setMsg({ kind: "ok", text: "已提交，站长审核通过后公开（一般 1–2 天）。" });
      if (mode !== "edit") { setRaw(""); setTitle(""); }
      setFull(false);
      onDone?.(d);
    } catch (e: unknown) {
      setMsg({ kind: "error", text: e instanceof Error ? e.message : "发送失败" });
    } finally {
      setBusy(false);
    }
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (mention) {
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        const d = e.key === "ArrowDown" ? 1 : -1;
        setMention({ ...mention, active: (mention.active + d + mention.users.length) % mention.users.length });
        return;
      }
      if (e.key === "Enter" || e.key === "Tab") { e.preventDefault(); pickMention(mention.users[mention.active].username); return; }
      if (e.key === "Escape") { setMention(null); return; }
    }
    const mod = e.metaKey || e.ctrlKey;
    if (mod && e.key === "Enter") { e.preventDefault(); submit(); return; }
    if (mod && e.key.toLowerCase() === "b") { e.preventDefault(); wrap("**", "**", "加粗"); return; }
    if (mod && e.key.toLowerCase() === "i") { e.preventDefault(); wrap("*", "*", "斜体"); return; }
    if (mod && e.key.toLowerCase() === "k") { e.preventDefault(); wrap("[", "](https://)", "链接文字"); return; }
    if (e.key === "Escape" && full) setFull(false);
  };

  const onPaste = (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
    if (e.clipboardData.files.length) { e.preventDefault(); upload(e.clipboardData.files); return; }
    // 选中文字后粘贴网址 → 自动变成链接
    const text = e.clipboardData.getData("text");
    const el = e.currentTarget;
    if (/^https?:\/\/\S+$/.test(text) && el.selectionStart !== el.selectionEnd) { e.preventDefault(); wrap("[", `](${text})`); }
  };

  // ---------- 预览 ----------
  const html = useMemo(() => {
    if (view === "write") return "";
    const src = raw
      .replace(/!\[([^\]|]*)(?:\|[^\]]*)?\]\((upload:\/\/[^)]+)\)/g, (_m, alt: string, u: string) => (urls[u] ? `![${alt}](${urls[u]})` : `**[图片：${alt}]**`))
      .replace(/\[([^\]|]*)\|attachment\]\((upload:\/\/[^)]+)\)/g, (_m, name: string) => `📎 **${name}**`)
      .replace(/(^|\s)@([\w.\-]+)/g, "$1**@$2**");
    const out = marked.parse(src, { async: false });
    return DOMPurify.sanitize(out, { ADD_ATTR: ["target"] });
  }, [raw, view, urls]);

  const chars = raw.replace(/\s/g, "").length;

  return (
    <div className={`composer${drag ? " dragging" : ""}${compact ? " compact" : ""}${full ? " full" : ""}`}
      onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
      onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setDrag(false); }}
      onDrop={(e) => { e.preventDefault(); setDrag(false); if (e.dataTransfer.files.length) upload(e.dataTransfer.files); }}>
      {mode === "topic" && (
        <>
          <div className="chips" role="radiogroup" aria-label="发到哪个分区">
            {categories.map((c) => (
              <button type="button" key={c.id} className="chip" role="radio" aria-checked={cat === c.id} aria-current={cat === c.id ? "page" : undefined} onClick={() => pickCategory(c.id)}>
                <span className="line-no" style={{ background: c.color, color: "var(--on-l)" }}>{c.no || "·"}</span>
                {c.name}
              </button>
            ))}
          </div>
          <input className="composer-title cjk" placeholder="标题：一句话说清楚这是什么" value={title} maxLength={120} onChange={(e) => setTitle(e.target.value)} aria-label="标题" />
        </>
      )}
      <div className="composer-bar">
        <div className="seg" role="tablist" aria-label="编辑模式">
          {([["write", "编辑"], ["preview", "预览"], ["split", "并排"]] as const).map(([k, label]) => (
            <button key={k} type="button" role="tab" aria-selected={view === k} aria-current={view === k ? "page" : undefined}
              className={k === "split" ? "only-wide" : undefined} onClick={() => setView(k)}>{label}</button>
          ))}
        </div>
        {view !== "preview" && (
          <div className="composer-tools" role="toolbar" aria-label="格式">
            {tools.map((t) => (
              <button key={t.key} type="button" className={`tool${t.wide ? " wide" : ""}`} title={t.title} aria-label={t.title} onClick={t.run}>
                <span className={t.key === "code" || t.key === "block" ? "mono" : undefined}>{t.label}</span>
              </button>
            ))}
            <input ref={fileInput} type="file" multiple hidden onChange={(e) => { if (e.target.files) upload(e.target.files); e.target.value = ""; }} />
          </div>
        )}
        <button type="button" className="tool" title={full ? "退出全屏（Esc）" : "全屏写作"} aria-label={full ? "退出全屏" : "全屏写作"} onClick={() => setFull(!full)}>{full ? "⤡" : "⤢"}</button>
      </div>
      <div className={`composer-body${view === "split" ? " split" : ""}`}>
        {view !== "preview" && (
          <div className="composer-input">
            <textarea ref={area} className="composer-area" value={raw}
              onChange={(e) => { setRaw(e.target.value); checkMention(e.target.value, e.target.selectionStart); }}
              onKeyDown={onKeyDown} onPaste={onPaste} onBlur={() => setTimeout(() => setMention(null), 150)}
              placeholder={mode === "reply" ? "写下你的回复…（支持 Markdown，可以直接粘贴或拖入图片，输入 @ 提到别人）" : "正文（支持 Markdown，可以直接粘贴或拖入图片和文件，输入 @ 提到别人）"}
              rows={compact ? 5 : 14} aria-label="正文" />
            {mention && (
              <ul className="mention-list" role="listbox" aria-label="提到谁">
                {mention.users.map((u, i) => (
                  <li key={u.username} role="option" aria-selected={i === mention.active}>
                    <button type="button" onMouseDown={(e) => { e.preventDefault(); pickMention(u.username); }}>
                      <b>@{u.username}</b>{u.name && <span className="muted"> {u.name}</span>}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
        {view !== "write" && (
          <div className="composer-preview prose" dangerouslySetInnerHTML={{ __html: html || '<p class="muted">还没有内容。</p>' }} />
        )}
      </div>
      <div className="composer-foot">
        <span className="muted" style={{ fontSize: 12 }}>
          {uploading > 0 ? <span className="inline-loading"><Denoise size={18} />正在上传 {uploading} 个文件</span> : drag ? "松开就上传" : `${chars} 字 · Ctrl/⌘+Enter 发送${draftKey ? " · 草稿自动保存" : ""}`}
        </span>
        {msg && <span role="status" className={msg.kind === "error" ? "msg-error" : msg.kind === "ok" ? "msg-ok" : "muted"} style={{ fontSize: 13 }}>{msg.text}</span>}
        <span style={{ marginLeft: "auto", display: "flex", gap: 8 }}>
          {onCancel && <button type="button" className="btn sm" onClick={onCancel}>取消</button>}
          <button type="button" className="btn primary sm" disabled={busy || uploading > 0} onClick={submit}>
            {busy ? <><Denoise size={18} tone="current" />发送中</> : mode === "topic" ? "发布" : mode === "reply" ? "回复" : "保存修改"}
          </button>
        </span>
      </div>
    </div>
  );
}
