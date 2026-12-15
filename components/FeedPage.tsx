import Link from "next/link";
import { Suspense } from "react";
import { FeedSkeleton } from "./loaders";
import { categories, chrome, latest } from "@/lib/data";
import { LINES } from "@/lib/lines";
import type { TopicSummary } from "@/lib/types";
import Feed from "./Feed";
import LineTag from "./LineTag";
import RecentWorkbench from "./RecentWorkbench";
import Shell from "./Shell";

interface FeedPageProps {
  slug?: string;
  order: "latest" | "top";
  page?: number;
}

type Cats = Awaited<ReturnType<typeof categories>>;

// 列表本身单独加载：外壳和筛选条先出来，列表区先显示"逐站点亮"（D），内容到了原地替换
async function FeedList({ cats, cat, order, page, base }: { cats: Cats; cat?: Cats extends Map<number, infer C> ? C : never; order: "latest" | "top"; page: number; base: string }) {
  const list = await latest({ slug: cat?.slug, categoryId: cat?.id, order, page });
  const more = Boolean(list.topic_list.more_topics_url);
  const path = order === "top" ? (base === "/" ? "/top" : `${base}/top`) : base;
  const href = (p: number) => (p ? `${path}?page=${p}` : path);
  return (
    <>
      <Feed topics={list.topic_list.topics} users={list.users} cats={cats} />
      {(page > 0 || more) && (
        <nav className="pager" aria-label="翻页">
          {page > 0 && <Link className="btn sm" href={href(page - 1)}>← 上一页</Link>}
          <span className="muted">第 {page + 1} 页</span>
          {more && <Link className="btn sm" href={href(page + 1)}>下一页 →</Link>}
        </nav>
      )}
    </>
  );
}

async function SidePanels({ cats, loggedIn }: { cats: Cats; loggedIn: boolean }) {
  const toolsCat = [...cats.values()].find((c) => c.slug === "ai-tools");
  const discussCat = [...cats.values()].find((c) => c.slug === "taolun");
  const [tools, talks] = await Promise.all([
    toolsCat ? latest({ slug: toolsCat.slug, categoryId: toolsCat.id, order: "latest" }).catch(() => null) : null,
    loggedIn && discussCat ? latest({ slug: discussCat.slug, categoryId: discussCat.id, order: "latest" }).catch(() => null) : null,
  ]);
  const notPinned = (t: TopicSummary) => !t.pinned;
  const aboutIds = new Set([...cats.values()].map((c) => c.aboutTopicId));
  const real = (t: TopicSummary) => notPinned(t) && !aboutIds.has(t.id);
  return (
    <>
      {tools && (
        <div className="panel">
          <h3>
            <LineTag line={LINES[3]} label="" />
            社员做的 AI 工具
          </h3>
          <ul>
            {tools.topic_list.topics.filter(real).slice(0, 5).map((t) => (
              <li key={t.id}>
                <Link href={`/t/${t.slug}/${t.id}`} className="u" dangerouslySetInnerHTML={{ __html: t.fancy_title ?? t.title }} />
              </li>
            ))}
            {tools.topic_list.topics.filter(real).length === 0 && <li className="muted" style={{ fontSize: 13 }}>还没有工具上架。</li>}
          </ul>
          <Link href="/tools" className="more u">全部工具 →</Link>
        </div>
      )}
      {talks && (
        <div className="panel">
          <h3>
            <LineTag line={LINES[0]} label="" />
            正在讨论
          </h3>
          <ul>
            {talks.topic_list.topics.filter(real).slice(0, 5).map((t) => (
              <li key={t.id}>
                <Link href={`/t/${t.slug}/${t.id}`} className="u" dangerouslySetInnerHTML={{ __html: t.fancy_title ?? t.title }} />
                <small>{Math.max(0, t.posts_count - 1)} 条回复</small>
              </li>
            ))}
            {talks.topic_list.topics.filter(real).length === 0 && <li className="muted" style={{ fontSize: 13 }}>讨论区还很安静。</li>}
          </ul>
        </div>
      )}
    </>
  );
}

export default async function FeedPage({ slug, order, page = 0 }: FeedPageProps) {
  const [{ user, unread }, cats] = await Promise.all([chrome(), categories()]);
  const cat = slug ? [...cats.values()].find((c) => c.slug === slug) : undefined;
  const visibleLines = LINES.filter((l) => [...cats.values()].some((c) => c.slug === l.slug));
  const base = slug ? `/c/${slug}` : "/";
  const title = cat ? cat.name : "首页动态";

  return (
    <Shell user={user} unread={unread} active="home">
      <div className="cols">
        <section className="col-main" aria-label="动态">
          {!slug && order === "latest" && page === 0 && <RecentWorkbench userId={user?.id ?? null} />}
          <div className="head-row">
            <h1 className="page-title">{title}</h1>
            <nav className="seg" aria-label="排序">
              <Link href={base} aria-current={order === "latest" ? "page" : undefined}>最新</Link>
              <Link href={`${base}${slug ? "/" : ""}top`.replace("//", "/")} aria-current={order === "top" ? "page" : undefined}>热门</Link>
            </nav>
          </div>
          <nav className="chips" aria-label="按分区筛选">
            <Link href="/" className="chip all" aria-current={!slug ? "page" : undefined}>全部</Link>
            {visibleLines.map((l) => (
              <Link key={l.slug} href={`/c/${l.slug}`} className="chip" aria-current={slug === l.slug ? "page" : undefined}>
                <span className="line-no" style={{ background: l.color, color: l.onColor }}>{l.no}</span>
                {l.short}
              </Link>
            ))}
          </nav>
          {!user && !slug && (
            <p className="muted" style={{ margin: 0, fontSize: 13 }}>
              你正在以访客身份浏览。讨论区只对社员开放；回复、运行工具需要社员账号。
            </p>
          )}
          <Suspense key={`${slug}-${order}-${page}`} fallback={<FeedSkeleton color={cat?.line.color ?? "var(--ink)"} />}>
            <FeedList cats={cats} cat={cat} order={order} page={page} base={base} />
          </Suspense>
        </section>

        <aside className="col-side" aria-label="侧栏">
          {user ? (
            <div className="panel sign">
              <h3>你好，@{user.username}</h3>
              <a className="btn primary" style={{ background: "var(--on-sign)", color: "var(--sign)" }}
                href={`/new${cat ? `?category=${cat.slug}` : ""}`}>
                发新帖
              </a>
            </div>
          ) : (
            <div className="panel sign">
              <h3>一群高中生做的 AI 教程、软件和小工具</h3>
              <p style={{ margin: 0, fontSize: 13, color: "var(--sign-muted)" }}>社团是邀请制。已经是社员的话直接登录。</p>
              <Link className="btn primary" style={{ background: "var(--on-sign)", color: "var(--sign)" }} href="/login" prefetch={false}>
                社员登录
              </Link>
            </div>
          )}
          <Suspense fallback={null}>
            <SidePanels cats={cats} loggedIn={!!user} />
          </Suspense>
        </aside>
      </div>
    </Shell>
  );
}
