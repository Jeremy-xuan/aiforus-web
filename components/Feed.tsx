import Link from "next/link";
import { relTime, stationOf } from "@/lib/format";
import type { Line } from "@/lib/lines";
import type { Category, ForumUser, TopicSummary } from "@/lib/types";
import LineTag from "./LineTag";

type Cat = Category & { line: Line; aboutTopicId?: number };

interface FeedProps {
  topics: TopicSummary[];
  users: ForumUser[];
  cats: Map<number, Cat>;
}

function author(t: TopicSummary, users: ForumUser[]) {
  const op = t.posters?.find((p) => p.description?.includes("原始") || p.description?.includes("Original")) ?? t.posters?.[0];
  return users.find((u) => u.id === op?.user_id);
}

function TopicCard({ t, users, cats }: { t: TopicSummary; users: ForumUser[]; cats: Map<number, Cat> }) {
  const cat = cats.get(t.category_id);
  const line = cat?.line;
  const u = author(t, users);
  const replies = Math.max(0, t.posts_count - 1);
  const membersOnly = cat?.read_restricted;
  const isSoftware = line?.slug === "ruanjian";
  const isTool = line?.slug === "ai-tools";
  return (
    <article className="card">
      <span className="stop" aria-hidden style={{ borderColor: line?.color, color: line?.color }} />
      <div className="card-meta">
        {line && <LineTag line={line} label={isSoftware ? "软件" : undefined} />}
        {u && <Link href={`/u/${u.username}`} className="lift u">@{u.username}</Link>}
        <span>· {relTime(t.created_at)}</span>
        {membersOnly && <span className="flag">仅社员可见</span>}
      </div>
      <Link href={`/t/${t.slug}/${t.id}`} className="stretch card-title" dangerouslySetInnerHTML={{ __html: t.fancy_title ?? t.title }} />
      {t.excerpt && <p className="card-excerpt" dangerouslySetInnerHTML={{ __html: t.excerpt }} />}
      <div className="card-foot">
        <span>{replies ? `${replies} 条回复` : "还没有回复"}</span>
        {t.views ? <span>{t.views} 次浏览</span> : null}
        {isTool && <span className="flag">AI 工具</span>}
        {t.last_posted_at && replies > 0 && <span>最新回复 · {relTime(t.last_posted_at)}</span>}
      </div>
    </article>
  );
}

// 信息流：置顶公告在最上面，其余按"今天 / 本周 / 本月 / 更早"分站排在一条线上
export default function Feed({ topics, users, cats }: FeedProps) {
  // Discourse 每个分区自带一篇"关于该分区"的说明帖，不当作内容显示
  const aboutIds = new Set([...cats.values()].map((c) => c.aboutTopicId).filter(Boolean));
  topics = topics.filter((t) => !aboutIds.has(t.id));
  const pinned = topics.filter((t) => t.pinned);
  const rest = topics.filter((t) => !t.pinned);
  const groups: { key: string; title: string; sub: string; items: TopicSummary[] }[] = [];
  for (const t of rest) {
    const s = stationOf(t.bumped_at || t.created_at);
    const g = groups.find((x) => x.key === s.key);
    if (g) g.items.push(t);
    else groups.push({ ...s, items: [t] });
  }
  return (
    <>
      {pinned.map((t) => {
        const line = cats.get(t.category_id)?.line;
        return (
          <article className="pin" key={t.id} style={line ? { borderColor: line.color } : undefined}>
            <span className="pin-tag" style={line ? { background: line.color, color: line.onColor } : undefined}>
              <span className="line-no" style={line ? { background: line.onColor, color: line.color } : undefined}>{line?.no || "·"}</span>置顶
            </span>
            <Link href={`/t/${t.slug}/${t.id}`} dangerouslySetInnerHTML={{ __html: t.fancy_title ?? t.title }} />
          </article>
        );
      })}
      {groups.length === 0 ? (
        <div className="empty">{pinned.length ? "还没有其他帖子，来发第一篇吧。" : "这里还没有帖子。"}</div>
      ) : (
        <div className="timeline">
          {groups.map((g) => (
            <section key={g.key} style={{ display: "contents" }}>
              <h2 className="station">
                <b>{g.title}</b>
                <span>{g.sub}</span>
              </h2>
              {g.items.map((t) => (
                <TopicCard key={t.id} t={t} users={users} cats={cats} />
              ))}
            </section>
          ))}
        </div>
      )}
    </>
  );
}
