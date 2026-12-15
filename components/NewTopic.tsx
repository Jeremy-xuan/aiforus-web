"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { hopStart } from "@/lib/hop";
import Composer, { type CategoryOption } from "./Composer";

interface NewTopicProps {
  categories: CategoryOption[];
  defaultCategory?: number;
}

export default function NewTopic({ categories, defaultCategory }: NewTopicProps) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  if (pending) {
    return (
      <div className="panel">
        <h3>已提交，等站长审核</h3>
        <p className="muted" style={{ margin: 0 }}>这个分区的帖子要站长看过才公开，一般 1–2 天。通过后你会收到通知。</p>
        <a className="btn sm" href="/">回到首页</a>
      </div>
    );
  }
  return (
    <Composer mode="topic" categories={categories} defaultCategory={defaultCategory}
      onDone={(r) => { if (r.pending) return setPending(true); const to = `/t/${r.topic_slug ?? "topic"}/${r.topic_id}`; hopStart(to); router.push(to); }} />
  );
}
