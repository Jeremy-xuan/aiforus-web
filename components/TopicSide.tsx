import Link from "next/link";
import { Suspense } from "react";
import { latest, type Cat } from "@/lib/data";
import { avatarUrl } from "@/lib/discourse";
import { decodeHtmlEntities, md, relTime } from "@/lib/format";
import type { Post, TopicDetail } from "@/lib/types";

export interface TocHeading {
  id: string;
  level: 2 | 3;
  text: string;
}

function escapeAttr(value: string) {
  return value.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
}

// 主帖 cooked（已经过 rewriteCooked）里的 h2/h3：注入 sec-N，并返回目录数据。
// 原 heading 上若已有 id，则保留为紧跟在标题开头的空 span，旧锚点仍然可用；
// Discourse 自带的 <a class="anchor" name="..."> 原样保留。
export function prepareMainHtml(html: string): { html: string; headings: TocHeading[] } {
  const headings: TocHeading[] = [];
  const prepared = html.replace(
    /<h([23])\b((?:[^>"']|"[^"]*"|'[^']*')*)>([\s\S]*?)<\/h\1>/gi,
    (whole, lvl: string, attrs: string, inner: string) => {
      const text = decodeHtmlEntities(inner.replace(/<[^>]*>/g, " ")).replace(/\s+/g, " ").trim();
      if (!text) return whole;
      const level: 2 | 3 = lvl === "3" ? 3 : 2;
      const id = `sec-${headings.length + 1}`;
      headings.push({ id, level, text });
      const oldId = attrs.match(/\sid\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i);
      const cleanAttrs = attrs.replace(/\sid\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/i, "");
      const keepOld = oldId
        ? `<span id="${escapeAttr(oldId[1] ?? oldId[2] ?? oldId[3] ?? "")}" class="topic-old-anchor" aria-hidden="true"></span>`
        : "";
      const tag = level === 3 ? "h3" : "h2";
      return `<${tag} id="${id}"${cleanAttrs}>${keepOld}${inner}</${tag}>`;
    },
  );
  return { html: prepared, headings };
}

interface TopicSideProps {
  topic: TopicDetail;
  first?: Post;
  cat?: Cat | null;
  headings: TocHeading[];
}

type TopicList = Awaited<ReturnType<typeof latest>>["topic_list"]["topics"];

// 和 FeedPage 的侧栏一致：排除本帖、置顶帖和分区说明帖
function pickTopics(topics: TopicList, topicId: number, aboutId?: number) {
  return topics.filter((t) => t.id !== topicId && !t.pinned && t.id !== aboutId).slice(0, 5);
}

async function CategoryLatest({ topicId, cat }: { topicId: number; cat?: Cat | null }) {
  if (!cat) return null;
  let list = null;
  try {
    list = await latest({ slug: cat.slug, categoryId: cat.id, order: "latest" });
  } catch {
    // 侧栏的“同分区最新”失败不能影响正文
    return null;
  }
  let topics = pickTopics(list?.topic_list.topics ?? [], topicId, cat.aboutTopicId);
  let title = "同分区最新";
  let moreHref = `/c/${cat.slug}`;
  if (topics.length === 0) {
    // 分区里暂时只有这一帖（比如新建的工具帖）时，用全站最近的非置顶帖补上，右栏不至于空着
    try {
      const all = await latest({ order: "latest" });
      topics = pickTopics(all?.topic_list.topics ?? [], topicId);
    } catch {
      /* 拿不到就不显示这张卡 */
    }
    if (topics.length > 0) {
      title = "最近讨论";
      moreHref = "/";
    }
  }
  if (topics.length === 0) return null;
  return (
    <section className="panel topic-latest" aria-labelledby="topic-latest-title">
      <h3 id="topic-latest-title">{title}</h3>
      <ul className="topic-latest-list">
        {topics.map((t) => (
          <li key={t.id}>
            <Link href={`/t/${t.slug}/${t.id}`} className="u" dangerouslySetInnerHTML={{ __html: t.fancy_title ?? t.title }} />
            <small>
              {Math.max(0, t.posts_count - 1)} 条回复 · {relTime(t.bumped_at || t.created_at)}
            </small>
          </li>
        ))}
      </ul>
      <Link href={moreHref} className="more u topic-latest-more">
        更多 →
      </Link>
    </section>
  );
}

export default function TopicSide({ topic, first, cat, headings }: TopicSideProps) {
  const avatar = first ? avatarUrl(first.avatar_template, 112) : "";
  return (
    <>
      {headings.length > 0 && (
        <nav className="panel topic-toc" aria-labelledby="topic-toc-title">
          <h3 id="topic-toc-title">本页目录</h3>
          <ul className="topic-toc-list">
            {headings.map((h) => (
              <li key={h.id} className={h.level === 3 ? "topic-toc-sub" : undefined}>
                <a href={`#${h.id}`}>{h.text}</a>
              </li>
            ))}
          </ul>
          <a href="#" className="more u topic-back-top">
            ↑ 回到顶部
          </a>
        </nav>
      )}

      {first && (
        <section className="panel topic-author" aria-labelledby="topic-author-title">
          <h3 id="topic-author-title">作者</h3>
          <Link href={`/u/${first.username}`} className="topic-author-link u">
            <span className="avatar topic-author-avatar" aria-hidden="true">
              {avatar ? <img src={avatar} alt="" /> : first.username.slice(0, 1).toUpperCase()}
            </span>
            <span className="topic-author-names">
              {first.name ? (
                <>
                  <b className="cjk">{first.name}</b>
                  <span className="muted">@{first.username}</span>
                </>
              ) : (
                <b className="cjk">@{first.username}</b>
              )}
            </span>
          </Link>
          <p className="topic-author-date muted">发布于 {md(first.created_at)}</p>
          <dl className="topic-stats">
            {typeof topic.views === "number" && topic.views > 0 && (
              <div>
                <dt>浏览</dt>
                <dd>{topic.views}</dd>
              </div>
            )}
            <div>
              <dt>回复</dt>
              <dd>{Math.max(0, topic.posts_count - 1)}</dd>
            </div>
          </dl>
        </section>
      )}

      <Suspense fallback={null}>
        <CategoryLatest topicId={topic.id} cat={cat} />
      </Suspense>

      {cat?.slug === "ai-tools" && (
        <section className="panel topic-entries" aria-labelledby="topic-entries-title">
          <h3 id="topic-entries-title">相关入口</h3>
          <ul className="topic-entries-list">
            <li>
              <Link href="/tools" className="u">全部 AI 工具</Link>
            </li>
            <li>
              <Link href="/new?category=ai-tools" className="u" prefetch={false}>发布一个 AI 工具</Link>
            </li>
            <li>
              <Link href={`/search?q=${encodeURIComponent("AI 工具")}`} className="u">搜索「AI 工具」</Link>
            </li>
          </ul>
        </section>
      )}

      {headings.length === 0 && (
        <a href="#" className="more u topic-back-top topic-back-top-solo">
          ↑ 回到顶部
        </a>
      )}
    </>
  );
}
