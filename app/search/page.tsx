import Link from "next/link";
import Shell from "@/components/Shell";
import { chrome } from "@/lib/data";
import { forum } from "@/lib/discourse";
import { relTime } from "@/lib/format";

export const metadata = { title: "搜索" };

interface SearchResult {
  posts: { id: number; username: string; blurb: string; created_at: string; topic_id: number; post_number: number }[];
  topics: { id: number; title: string; fancy_title?: string; slug: string }[];
  users: { username: string; name?: string }[];
}

export default async function Search({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q = "" } = await searchParams;
  const { user, unread } = await chrome();
  const query = q.trim().slice(0, 100);
  const res = query ? await forum<SearchResult>(`/search.json?q=${encodeURIComponent(query)}`).catch(() => null) : null;
  const topicOf = (id: number) => res?.topics.find((t) => t.id === id);
  const empty = query && (!res || (res.posts.length === 0 && res.users.length === 0));
  return (
    <Shell user={user} unread={unread} active="none" q={query}>
      <div className="cols">
        <section className="col-main">
          <h1 className="page-title">搜索</h1>
          <form action="/search" className="search-page" role="search">
            <input type="search" name="q" defaultValue={query} placeholder="搜索帖子、工具和成员" aria-label="搜索关键词" autoFocus={!query} />
            <button className="btn primary">搜索</button>
          </form>
          {!query && <div className="empty">输入关键词，搜索帖子、工具和成员。</div>}
          {empty && <div className="empty">没有找到和「{query}」相关的内容。换个关键词试试？</div>}
          {res && res.users.length > 0 && (
            <>
              <h2 className="section-title">成员</h2>
              <div className="chips">
                {res.users.map((u) => <Link key={u.username} className="chip all" href={`/u/${u.username}`}>@{u.username}{u.name ? ` · ${u.name}` : ""}</Link>)}
              </div>
            </>
          )}
          {res && res.posts.length > 0 && <h2 className="section-title">帖子</h2>}
          {res?.posts.map((p) => {
            const t = topicOf(p.topic_id);
            return (
              <article className="card" key={p.id} style={{ padding: 16 }}>
                <div className="card-meta">@{p.username} · {relTime(p.created_at)}</div>
                <Link className="stretch card-title" style={{ fontSize: 18 }} href={`/t/${t?.slug ?? "topic"}/${p.topic_id}#post-${p.post_number}`}
                  dangerouslySetInnerHTML={{ __html: t?.fancy_title ?? t?.title ?? "帖子" }} />
                <p className="card-excerpt" dangerouslySetInnerHTML={{ __html: p.blurb }} />
              </article>
            );
          })}
        </section>
      </div>
    </Shell>
  );
}
