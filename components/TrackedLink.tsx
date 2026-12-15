"use client";

import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import { saveRecent, type RecentEntry } from "@/lib/recent";

type Props = {
  href: string;
  userId: number | null;
  entry: Omit<RecentEntry, "timestamp" | "url">;
  className?: string;
  title?: string;
  style?: CSSProperties;
  children: ReactNode;
};

// 点击时记下“最近使用”，再照常跳转。站内页面用 Next Link；外站用普通 a。
export default function TrackedLink({ href, userId, entry, className, title, style, children }: Props) {
  const external = /^https?:\/\//.test(href);
  const onClick = () => {
    if (!userId) return;
    saveRecent(userId, { ...entry, url: href, timestamp: Date.now() });
  };
  if (external) {
    return (
      <a href={href} className={className} title={title} style={style} onClick={onClick}>
        {children}
      </a>
    );
  }
  return (
    <Link href={href} className={className} title={title} style={style} onClick={onClick}>
      {children}
    </Link>
  );
}
