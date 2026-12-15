"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Composer from "./Composer";
import { Denoise } from "./loaders";

export interface QuickReplyDone {
  pending?: boolean;
  topic_id?: number;
  topic_slug?: string;
  post_number?: number;
}

interface QuickReplyProps {
  topicId: number;
  replyTo?: number;
  onDone?: (r: QuickReplyDone) => void;
}

type Msg = { kind: "error" | "ok" | "info"; text: string };

// 轻量回复框：自动增高输入框 + 发送底栏。需要 Markdown / 附件时再打开完整编辑器。
export default function QuickReply({ topicId, replyTo, onDone }: QuickReplyProps) {
  const draftKey = `ac-quick-reply:${topicId}:${replyTo ?? 0}`;
  // 完整编辑器（Composer）自己的草稿 key，用来在两者之间同步内容
  const fullDraftKey = `ac-draft:reply:${topicId}:${replyTo ?? 0}`;

  const [raw, setRaw] = useState("");
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(0);
  const [msg, setMsg] = useState<Msg | null>(null);
  const [drag, setDrag] = useState(false);
  const [full, setFull] = useState(false);
  const [hydrated, setHydrated] = useState(false);

  const area = useRef<HTMLTextAreaElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const rawRef = useRef("");
  const seq = useRef(0);
  const restored = useRef(false);
  const fullRef = useRef(false);
  // 主动离开完整编辑器（取消 / 发送成功）时已经同步过了，卸载清理不要再读旧 DOM
  const skipFullSync = useRef(false);

  useEffect(() => {
    rawRef.current = raw;
  }, [raw]);

  // ---------- 草稿：打开时恢复，输入时自动保存 ----------
  useEffect(() => {
    if (restored.current) return;
    restored.current = true;
    let text = "";
    try {
      const quick = JSON.parse(localStorage.getItem(draftKey) ?? "null") as { raw?: string } | null;
      const fullD = JSON.parse(localStorage.getItem(fullDraftKey) ?? "null") as { raw?: string } | null;
      const q = quick?.raw && quick.raw.trim() ? quick.raw : "";
      const f = fullD?.raw && fullD.raw.trim() ? fullD.raw : "";
      // 轻量框输入会镜像到两边；只有完整编辑器里更晚的修改会只落在 fullDraftKey，所以它优先
      text = f || q;
    } catch {
      /* 草稿坏了就不管 */
    }
    if (text) {
      rawRef.current = text;
      setRaw(text);
      setMsg({ kind: "info", text: "已恢复上次没发出去的草稿。" });
    }
    setHydrated(true);
  }, [draftKey, fullDraftKey]);

  useEffect(() => {
    if (!hydrated) return;
    const t = setTimeout(() => {
      if (fullRef.current) return;
      try {
        if (raw.trim()) {
          localStorage.setItem(draftKey, JSON.stringify({ raw }));
          localStorage.setItem(fullDraftKey, JSON.stringify({ raw }));
        } else {
          localStorage.removeItem(draftKey);
          localStorage.removeItem(fullDraftKey);
        }
      } catch {
        /* 存不下就算了 */
      }
    }, 500);
    return () => clearTimeout(t);
  }, [hydrated, raw, draftKey, fullDraftKey]);

  // 完整编辑器被外层直接收起 / 组件卸载时，把还没落盘的输入抢救回草稿
  useEffect(() => {
    if (!full) return;
    const wrap = wrapRef.current;
    return () => {
      if (skipFullSync.current) {
        skipFullSync.current = false;
        return;
      }
      const edited = wrap?.querySelector<HTMLTextAreaElement>("textarea.composer-area")?.value;
      if (typeof edited !== "string") return;
      try {
        if (edited.trim()) {
          localStorage.setItem(draftKey, JSON.stringify({ raw: edited }));
          localStorage.setItem(fullDraftKey, JSON.stringify({ raw: edited }));
        } else {
          localStorage.removeItem(draftKey);
          localStorage.removeItem(fullDraftKey);
        }
      } catch {
        /* 存不下就算了 */
      }
    };
  }, [full, draftKey, fullDraftKey]);

  // ---------- 输入框自动增高 ----------
  const grow = useCallback(() => {
    const el = area.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 320)}px`;
  }, []);

  useEffect(() => {
    if (!full) grow();
  }, [full, raw, grow]);

  // ---------- 文本操作 ----------
  // 返回插入后的光标位置；用 rawRef 保证连续上传时读到的总是最新内容
  const insertText = (text: string): number => {
    const r = rawRef.current;
    const el = area.current;
    const start = el ? Math.min(el.selectionStart, r.length) : r.length;
    const end = el ? Math.min(el.selectionEnd, r.length) : r.length;
    const next = r.slice(0, start) + text + r.slice(end);
    rawRef.current = next;
    setRaw(next);
    requestAnimationFrame(() => {
      const a = area.current;
      if (!a) return;
      a.focus();
      const p = start + text.length;
      a.setSelectionRange(p, p);
    });
    return start + text.length;
  };

  // 用上传结果替换占位符；占位符被用户删了就补到末尾，不丢图
  const replaceToken = (token: string, replacement: string) => {
    const cur = rawRef.current;
    const i = cur.indexOf(token);
    let next: string;
    let pos: number;
    if (i < 0) {
      const pre = cur && !cur.endsWith("\n") ? "\n" : "";
      next = cur + pre + replacement;
      pos = next.length;
    } else {
      next = cur.slice(0, i) + replacement + cur.slice(i + token.length);
      pos = i + replacement.length;
    }
    rawRef.current = next;
    setRaw(next);
    requestAnimationFrame(() => {
      const a = area.current;
      if (!a || document.activeElement !== a) return;
      a.setSelectionRange(pos, pos);
    });
  };

  const removeToken = (token: string) => {
    const cur = rawRef.current;
    if (!cur.includes(token)) return;
    const next = cur.replace(token, "");
    rawRef.current = next;
    setRaw(next);
  };

  // ---------- 上传（粘贴 / 拖入） ----------
  const upload = async (files: File[]) => {
    for (const f of files) {
      setMsg(null);
      // 用不可见的 word joiner 让每个占位符唯一，避免同名图片互相干扰
      const token = `![上传中：${f.name}${"\u2060".repeat(++seq.current)}…]()`;
      insertText(token);
      setUploading((n) => n + 1);
      const fd = new FormData();
      fd.set("file", f);
      try {
        const res = await fetch("/api/upload", { method: "POST", body: fd });
        const d = (await res.json()) as { markdown?: string; error?: string };
        if (!res.ok || !d.markdown) throw new Error(d.error || "上传失败");
        replaceToken(token, d.markdown);
      } catch (e: unknown) {
        removeToken(token);
        setMsg({ kind: "error", text: `${f.name}：${e instanceof Error ? e.message : "上传失败"}` });
      } finally {
        setUploading((n) => n - 1);
      }
    }
  };

  // ---------- 发送 ----------
  const submit = async () => {
    if (busy) return;
    setMsg(null);
    const text = rawRef.current.trim();
    if (text.length < 2) return setMsg({ kind: "error", text: "内容太短了。" });
    if (uploading > 0) return setMsg({ kind: "error", text: "还有图片在上传，等一下再发。" });
    setBusy(true);
    try {
      const body: Record<string, unknown> = { topic_id: topicId, raw: text };
      if (replyTo !== undefined && replyTo !== null) body.reply_to_post_number = replyTo;
      const res = await fetch("/api/posts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const d = (await res.json()) as QuickReplyDone & { error?: string };
      if (!res.ok) throw new Error(d.error || "发送失败");
      try {
        localStorage.removeItem(draftKey);
        localStorage.removeItem(fullDraftKey);
      } catch {
        /* 清不掉也没关系 */
      }
      rawRef.current = "";
      setRaw("");
      setMsg(null);
      onDone?.({ pending: !!d.pending, topic_id: d.topic_id, topic_slug: d.topic_slug, post_number: d.post_number });
    } catch (e: unknown) {
      setMsg({ kind: "error", text: e instanceof Error ? e.message : "发送失败" });
    } finally {
      setBusy(false);
    }
  };

  // ---------- 完整编辑器 ----------
  const openFull = () => {
    skipFullSync.current = false;
    fullRef.current = true;
    try {
      const current = rawRef.current;
      if (current.trim()) {
        // 当前轻量框里的内容优先：写进 Composer 的草稿位，Composer 打开时不会用旧草稿覆盖它
        localStorage.setItem(fullDraftKey, JSON.stringify({ raw: current }));
      } else {
        // 轻量框为空：不让残留草稿冒出来（旧草稿在挂载时已经合并恢复过）
        localStorage.removeItem(fullDraftKey);
      }
    } catch {
      /* localStorage 不可用就只靠 initial */
    }
    setMsg(null);
    setFull(true);
  };

  // 取消完整编辑器：把完整编辑器里正在编辑的内容带回轻量框（不依赖 600ms 自动保存是否已触发）
  const closeFull = () => {
    skipFullSync.current = true;
    fullRef.current = false;
    let edited = wrapRef.current?.querySelector<HTMLTextAreaElement>("textarea.composer-area")?.value;
    if (typeof edited !== "string") {
      // 完整编辑器停在预览态时输入框不在 DOM 里，退回去读 Composer 的草稿
      try {
        const d = JSON.parse(localStorage.getItem(fullDraftKey) ?? "null") as { raw?: string } | null;
        if (typeof d?.raw === "string") edited = d.raw;
      } catch {
        /* 读不到就保留轻量框原来的内容 */
      }
    }
    if (typeof edited === "string") {
      rawRef.current = edited;
      setRaw(edited);
      try {
        if (edited.trim()) {
          localStorage.setItem(draftKey, JSON.stringify({ raw: edited }));
          localStorage.setItem(fullDraftKey, JSON.stringify({ raw: edited }));
        } else {
          localStorage.removeItem(draftKey);
          localStorage.removeItem(fullDraftKey);
        }
      } catch {
        /* 存不下就算了 */
      }
    }
    setFull(false);
    requestAnimationFrame(() => area.current?.focus());
  };

  const handleFullDone = (r: QuickReplyDone) => {
    skipFullSync.current = true;
    fullRef.current = false;
    try {
      localStorage.removeItem(draftKey);
      localStorage.removeItem(fullDraftKey);
    } catch {
      /* 清不掉也没关系 */
    }
    rawRef.current = "";
    setRaw("");
    setFull(false);
    setMsg(null);
    onDone?.({ pending: !!r.pending, topic_id: r.topic_id, topic_slug: r.topic_slug, post_number: r.post_number });
  };

  // ---------- 事件 ----------
  const onKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
      e.preventDefault();
      void submit();
    }
  };

  const onPaste = (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
    const files = Array.from(e.clipboardData.files);
    if (!files.length) {
      for (const it of Array.from(e.clipboardData.items)) {
        if (it.kind === "file") {
          const f = it.getAsFile();
          if (f) files.push(f);
        }
      }
    }
    if (files.length) {
      e.preventDefault();
      void upload(files);
    }
  };

  if (full) {
    return (
      <div ref={wrapRef}>
        <Composer mode="reply" compact topicId={topicId} replyTo={replyTo} initial={raw}
          onCancel={closeFull} onDone={handleFullDone} />
      </div>
    );
  }

  const uploadingNow = uploading > 0;

  return (
    <div className={`quick-reply${drag ? " dragging" : ""}`}
      onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
      onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setDrag(false); }}
      onDrop={(e) => {
        e.preventDefault();
        setDrag(false);
        if (e.dataTransfer.files.length) void upload(Array.from(e.dataTransfer.files));
      }}>
      <textarea ref={area} className="quick-reply-area cjk" value={raw} rows={3}
        aria-label="回复内容" placeholder="写下你的回复… 可以直接粘贴图片"
        onChange={(e) => { rawRef.current = e.target.value; setRaw(e.target.value); if (msg?.kind === "error") setMsg(null); }}
        onKeyDown={onKeyDown} onPaste={onPaste} />
      <div className="quick-reply-foot">
        <span className="quick-reply-hint muted">
          {drag ? "松开就上传" : "Ctrl/⌘ + Enter 发送 · 可粘贴图片"}
        </span>
        {msg && (
          <span role="status" className={msg.kind === "error" ? "msg-error" : msg.kind === "ok" ? "msg-ok" : "muted"}>
            {msg.text}
          </span>
        )}
        <span className="quick-reply-actions">
          {uploadingNow && (
            <span className="quick-reply-uploading" role="status"><Denoise size={16} />正在上传…</span>
          )}
          <button type="button" className="quick-reply-full" onClick={openFull}>完整编辑器</button>
          <button type="button" className="btn primary sm quick-reply-send" disabled={busy || uploadingNow} onClick={() => void submit()}>
            {busy ? <><Denoise size={18} tone="current" />发送中</> : "回复"}
          </button>
        </span>
      </div>
    </div>
  );
}
