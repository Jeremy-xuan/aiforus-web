import Link from "next/link";
import { redirect } from "next/navigation";
import MarkAllRead from "@/components/MarkAllRead";
import Shell from "@/components/Shell";
import { chrome } from "@/lib/data";
import { forum } from "@/lib/discourse";
import { relTime } from "@/lib/format";
import type { Notification } from "@/lib/types";

export const metadata = { title: "通知" };

const KIND: Record<number, string> = {
  1: "提到了你", 2: "回复了你", 3: "引用了你", 4: "编辑了你的帖子", 5: "赞了你", 6: "私信", 9: "回复了你关注的帖子",
  12: "获得徽章", 15: "@ 了你所在的群组", 17: "关注的帖子有新回复", 24: "有新帖需要审核",
};

export default async function Notifications() {
  const { user, unread } = await chrome();
  if (!user) redirect("/login?back=/notifications");
  const data = await forum<{ notifications: Notification[] }>("/notifications.json?limit=60");
  return (
    <Shell user={user} unread={unread} active="notifications">
      <div className="cols">
        <section className="col-main">
          <div className="head-row"><h1 className="page-title">通知</h1>{unread > 0 && <MarkAllRead />}</div>
          {data.notifications.length === 0 && <div className="empty">还没有通知。</div>}
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {data.notifications.map((n) => {
              const href = n.topic_id ? `/t/${n.slug ?? "topic"}/${n.topic_id}${n.post_number && n.post_number > 1 ? `#post-${n.post_number}` : ""}` : "#";
              return (
                <Link key={n.id} href={href} className="card" style={{ padding: "12px 16px", gap: 4, borderWidth: n.read ? 1 : 2, borderColor: n.read ? "var(--line)" : "var(--ink)" }}>
                  <div className="card-meta">
                    {!n.read && <span className="line-no" style={{ background: "var(--l1)", color: "var(--on-l)", width: 10, height: 10 }} />}
                    <b style={{ color: "var(--ink)" }}>{n.data.display_username ? `@${n.data.display_username}` : "系统"}</b>
                    <span>{KIND[n.notification_type] ?? "有新动态"}</span>
                    <span>· {relTime(n.created_at)}</span>
                  </div>
                  <span className="cjk" style={{ fontWeight: 700 }} dangerouslySetInnerHTML={{ __html: n.fancy_title ?? n.data.topic_title ?? n.data.badge_name ?? n.data.message ?? "" }} />
                </Link>
              );
            })}
          </div>
        </section>
      </div>
    </Shell>
  );
}
