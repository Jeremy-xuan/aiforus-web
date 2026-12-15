"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { hopStart } from "@/lib/hop";
import Composer from "./Composer";

interface PostToolsProps {
  postId: number;
  postNumber: number;
  topicId: number;
  likes: number;
  liked: boolean;
  canLike: boolean;
  canEdit: boolean;
  canDelete: boolean;
  loggedIn: boolean;
}

// 每一楼下面的操作：点赞、回复这一楼、编辑、删除
export default function PostTools(p: PostToolsProps) {
  const router = useRouter();
  const [liked, setLiked] = useState(p.liked);
  const [likes, setLikes] = useState(p.likes);
  const [mode, setMode] = useState<"none" | "reply" | "edit">("none");
  const [raw, setRaw] = useState<string | null>(null);
  const [err, setErr] = useState("");

  const toggleLike = async () => {
    if (!p.loggedIn) return router.push("/login");
    const next = !liked;
    setLiked(next);
    setLikes((n) => n + (next ? 1 : -1));
    const res = await fetch(`/api/posts/${p.postId}/like`, { method: next ? "POST" : "DELETE" });
    if (!res.ok) {
      setLiked(!next);
      setLikes((n) => n + (next ? -1 : 1));
      setErr(((await res.json()) as { error?: string }).error ?? "操作失败");
    }
  };

  const startEdit = async () => {
    setErr("");
    const res = await fetch(`/api/posts/${p.postId}`);
    const d = (await res.json()) as { raw?: string; error?: string };
    if (!res.ok) return setErr(d.error ?? "读取失败");
    setRaw(d.raw ?? "");
    setMode("edit");
  };

  const remove = async () => {
    if (!confirm(p.postNumber === 1 ? "删除这个帖子？所有回复也会一起删掉。" : "删除这条回复？")) return;
    const res = await fetch(`/api/posts/${p.postId}${p.postNumber === 1 ? `?topic=${p.topicId}` : ""}`, { method: "DELETE" });
    if (!res.ok) return setErr(((await res.json()) as { error?: string }).error ?? "删除失败");
    if (p.postNumber === 1) { hopStart("/"); router.push("/"); }
    else router.refresh();
  };

  return (
    <div className="post-tools">
      <div className="post-tools-row">
        <button type="button" className={`tool-btn${liked ? " on" : ""}`} onClick={toggleLike} disabled={p.loggedIn && !p.canLike && !liked}
          aria-pressed={liked} aria-label={liked ? "取消赞" : "赞"}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill={liked ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2.2" aria-hidden>
            <path d="M12 21s-7.5-4.6-9.6-9.2C1 8.4 3.2 4.5 7 4.5c2.1 0 3.6 1.2 5 3 1.4-1.8 2.9-3 5-3 3.8 0 6 3.9 4.6 7.3C19.5 16.4 12 21 12 21z" />
          </svg>
          {likes > 0 && <span>{likes}</span>}
        </button>
        {p.loggedIn && <button type="button" className="tool-btn" onClick={() => setMode(mode === "reply" ? "none" : "reply")}>回复</button>}
        {p.canEdit && <button type="button" className="tool-btn" onClick={startEdit}>编辑</button>}
        {p.canDelete && <button type="button" className="tool-btn danger" onClick={remove}>删除</button>}
        {err && <span className="msg-error">{err}</span>}
      </div>
      {mode === "reply" && (
        <Composer mode="reply" compact topicId={p.topicId} replyTo={p.postNumber} onCancel={() => setMode("none")}
          onDone={(r) => { setMode("none"); if (!r.pending) router.refresh(); }} />
      )}
      {mode === "edit" && raw !== null && (
        <Composer mode="edit" compact postId={p.postId} initial={raw} onCancel={() => setMode("none")}
          onDone={() => { setMode("none"); router.refresh(); }} />
      )}
    </div>
  );
}
