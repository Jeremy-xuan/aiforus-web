"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import QuickReply from "./QuickReply";

// 帖子底部的回复框
export default function ReplyBox({ topicId }: { topicId: number }) {
  const router = useRouter();
  const [note, setNote] = useState("");
  return (
    <div className="reply-box">
      {note && <p className="msg-ok quick-reply-note" role="status">{note}</p>}
      <QuickReply topicId={topicId}
        onDone={(r) => {
          if (r.pending) setNote("回复已提交，站长审核后公开。");
          else { setNote(""); router.refresh(); }
        }} />
    </div>
  );
}
