"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import Composer from "./Composer";

// 帖子底部的回复框
export default function ReplyBox({ topicId }: { topicId: number }) {
  const router = useRouter();
  const [note, setNote] = useState("");
  return (
    <div className="reply-box">
      {note && <p className="msg-ok">{note}</p>}
      <Composer mode="reply" compact topicId={topicId}
        onDone={(r) => { if (r.pending) setNote("回复已提交，站长审核后公开。"); else router.refresh(); }} />
    </div>
  );
}
