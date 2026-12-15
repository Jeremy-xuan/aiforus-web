import Link from "next/link";
import Shell from "@/components/Shell";
import { chrome } from "@/lib/data";

export const metadata = { title: "这一站不存在" };

export default async function NotFound() {
  const { user, unread } = await chrome().catch(() => ({ user: null, unread: 0 }));
  return (
    <Shell user={user} unread={unread} active="none">
      <div className="lost">
        <div className="lost-line" aria-hidden><span /><span className="gone" /><span /></div>
        <p className="mono lost-code">404</p>
        <h1 className="page-title" style={{ margin: 0 }}>这一站不存在</h1>
        <p className="muted">帖子可能被删除了，或者只有社员能看到。</p>
        <Link className="btn primary" href="/">回到首页</Link>
      </div>
    </Shell>
  );
}
