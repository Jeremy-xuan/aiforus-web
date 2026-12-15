import Link from "next/link";
import { FORUM_URL } from "@/lib/config";
import { avatarUrl } from "@/lib/discourse";
import type { SessionUser } from "@/lib/session";
import SearchHotkey from "./SearchHotkey";
import ThemeToggle from "./ThemeToggle";

export type NavKey = "home" | "workbench" | "tools" | "publish" | "notifications" | "me" | "none";

interface ShellProps {
  user: SessionUser | null;
  unread: number;
  active: NavKey;
  q?: string;
  children: React.ReactNode;
}

export default function Shell({ user, unread, active, q, children }: ShellProps) {
  const cur = (k: NavKey) => (k === active ? ("page" as const) : undefined);
  return (
    <>
      <header className="topbar">
        <Link href="/" className="brand" aria-label="AI 社团 首页" title="回到首页">
          <span className="ring" aria-hidden />
          <b>AI 社团</b>
        </Link>
        <form className="search" action="/search" role="search">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden>
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-3.5-3.5" />
          </svg>
          <input id="site-search" type="search" name="q" defaultValue={q} aria-label="搜索帖子、工具和成员" placeholder="搜索帖子、工具和成员" />
          <kbd className="kbd" aria-hidden>Ctrl K</kbd>
        </form>
        <SearchHotkey />
        <div className="topbar-end">
          <Link href="/search" className="icon-btn mobile-only" aria-label="搜索">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden>
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-3.5-3.5" />
            </svg>
          </Link>
          <ThemeToggle />
          {!user && (
            <Link href="/login" className="login-btn" prefetch={false}>
              社员登录
            </Link>
          )}
        </div>
      </header>
      <div className="frame">
        <nav className="rail" aria-label="主导航">
          <Link href="/workbench" aria-current={cur("workbench")}>
            <span className="ring" aria-hidden />
            工作台
          </Link>
          <Link href="/tools" aria-current={cur("tools")}>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden>
              <rect x="3" y="3" width="7" height="7" rx="1" />
              <rect x="14" y="3" width="7" height="7" rx="1" />
              <rect x="3" y="14" width="7" height="7" rx="1" />
              <rect x="14" y="14" width="7" height="7" rx="1" />
            </svg>
            工具
          </Link>
          <Link href={user ? "/new" : "/login?back=/new"} className="publish" aria-current={cur("publish")} prefetch={false}>
            <span aria-hidden>+</span>
            发布
          </Link>
          <Link href={user ? "/notifications" : "/login"} aria-current={cur("notifications")} prefetch={false}
            aria-label={unread ? `通知，${unread} 条未读` : "通知"}>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden>
              <path d="M6 8a6 6 0 1 1 12 0c0 7 3 8 3 8H3s3-1 3-8" />
              <path d="M10 20a2 2 0 0 0 4 0" />
            </svg>
            通知
            {unread > 0 && <span className="dot">{unread > 99 ? "99+" : unread}</span>}
          </Link>
          {user ? (
            <Link href={`/u/${user.username}`} aria-current={cur("me")}>
              <span className="avatar" style={{ width: 26, height: 26, fontSize: 12 }}>
                {user.avatar ? <img src={avatarUrl(user.avatar, 52)} alt="" /> : user.username.slice(0, 1).toUpperCase()}
              </span>
              我的
            </Link>
          ) : (
            <Link href="/login" prefetch={false}>
              <span className="avatar" style={{ width: 26, height: 26, fontSize: 12, background: "var(--track)" }} />
              登录
            </Link>
          )}
        </nav>
        <main className="main">{children}</main>
      </div>
      <footer className="footer">
        AI 社团 · <a className="u" href={FORUM_URL}>经典版论坛</a> · <a className="u" href="https://static.aiforus.cv/ai-club.css">共用样式</a>
      </footer>
    </>
  );
}
