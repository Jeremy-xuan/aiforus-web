import { redirect } from "next/navigation";
import ReviewItem from "@/components/ReviewItem";
import Shell from "@/components/Shell";
import { chrome } from "@/lib/data";
import { forum, rewriteCooked } from "@/lib/discourse";
import { relTime } from "@/lib/format";

export const metadata = { title: "审核" };

interface Reviewable {
  id: number;
  type: string;
  version: number;
  created_at: string;
  category_id?: number;
  topic_id?: number;
  payload?: { raw?: string; title?: string };
  created_by_id?: number;
  target_created_by_id?: number;
  cooked?: string;
}

export default async function Review() {
  const { user, unread } = await chrome();
  if (!user) redirect("/login?back=/review");
  if (!user.admin && !user.moderator) redirect("/");
  const data = await forum<{ reviewables: Reviewable[]; users?: { id: number; username: string }[]; topics?: { id: number; title: string }[] }>("/review.json?status=pending");
  const who = (id?: number) => data.users?.find((u) => u.id === id)?.username ?? "?";
  const topic = (id?: number) => data.topics?.find((t) => t.id === id)?.title;
  const items = data.reviewables.filter((r) => r.type === "ReviewableQueuedPost");
  return (
    <Shell user={user} unread={unread} active="me">
      <div className="cols">
        <section className="col-main">
          <div className="head-row"><h1 className="page-title">审核</h1><span className="badge pending">{items.length} 条待处理</span></div>
          <p className="muted" style={{ margin: 0, fontSize: 14 }}>软件发布：先确认源码仓库能打开、安装包能下载、新增的依赖说得清楚，再通过。</p>
          {items.length === 0 && <div className="empty">没有待审核的内容。</div>}
          {items.map((r) => (
            <ReviewItem key={r.id} id={r.id} version={r.version}
              title={r.payload?.title ? `新帖：${r.payload.title}` : `回复：${topic(r.topic_id) ?? `帖子 #${r.topic_id}`}`}
              meta={`@${who(r.target_created_by_id ?? r.created_by_id)} · ${relTime(r.created_at)}`}
              html={rewriteCooked(r.cooked ?? "")} raw={r.payload?.raw ?? ""} />
          ))}
        </section>
      </div>
    </Shell>
  );
}
