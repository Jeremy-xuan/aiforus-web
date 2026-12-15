"use client";

import { useEffect, useState, type CSSProperties } from "react";
import Link from "next/link";
import { loadRecent, relativeVisitTime, saveRecent, type RecentEntry } from "@/lib/recent";
import styles from "./RecentWorkbench.module.css";

export default function RecentWorkbench({ userId }: { userId: number | null }) {
  const [entries, setEntries] = useState<RecentEntry[] | null>(null);

  useEffect(() => {
    setEntries(userId ? loadRecent(userId) : []);
  }, [userId]);

  const loggedIn = userId !== null;
  return (
    <section className={styles.block} aria-label="最近使用">
      <div className={styles.head}>
        <div>
          <div className={styles.kicker}>接着做</div>
          <h2>最近使用</h2>
        </div>
        <Link href="/workbench" className={styles.moreLink}>全部工作台 →</Link>
      </div>

      {!loggedIn ? (
        <div className={styles.locked}>
          <b>登录后，这里会记得你刚用过什么</b>
          <span>最近打开的模块页面和功能会出现在这里，点一下直接接着做。 <Link href="/login?back=/">登录</Link></span>
        </div>
      ) : entries === null ? (
        <div className={styles.loading} aria-busy="true">正在读取最近使用…</div>
      ) : entries.length === 0 ? (
        <div className={styles.empty}>还没有记录。去 <Link href="/workbench">工作台</Link> 打开一个模块，这里就会出现你刚用过的页面。</div>
      ) : (
        <div className={styles.grid}>
          {entries.slice(0, 4).map((e) => (
            <a
              key={e.key}
              href={e.url}
              className={styles.tile}
              style={{ "--accent": e.accent, "--on-accent": e.onAccent ?? "var(--on-l)" } as CSSProperties}
              onClick={() => {
                if (userId) saveRecent(userId, { ...e, timestamp: Date.now() });
              }}
            >
              <span className={styles.top}>
                <span className={styles.module}>{e.module}</span>
                <span className={styles.time}>{relativeVisitTime(e.timestamp)}</span>
              </span>
              <span className={styles.label}>{e.label}</span>
              <span className={styles.meta}>{e.meta}</span>
              <span className={styles.go}>继续 →</span>
            </a>
          ))}
        </div>
      )}
    </section>
  );
}
