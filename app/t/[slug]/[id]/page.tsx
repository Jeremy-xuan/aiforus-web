import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import LineTag from "@/components/LineTag";
import PostTools from "@/components/PostTools";
import ReplyBox from "@/components/ReplyBox";
import Shell from "@/components/Shell";
import TopicSide, { prepareMainHtml } from "@/components/TopicSide";
import { FORUM_URL } from "@/lib/config";
import { categories, chrome } from "@/lib/data";
import { avatarUrl, forum, ForumError, rewriteCooked } from "@/lib/discourse";
import { md, readMinutesFromHtml, relTime } from "@/lib/format";
import type { Post, TopicDetail } from "@/lib/types";

type Params = Promise<{ slug: string; id: string }>;

async function load(id: string) {
  if (!/^\d+$/.test(id)) notFound();
  try {
    return await forum<TopicDetail>(`/t/${id}.json`);
  } catch (e: unknown) {
    if (e instanceof ForumError && (e.status === 404 || e.status === 403)) notFound();
    throw e;
  }
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { id } = await params;
  const t = await load(id);
  return { title: t.title, alternates: { canonical: `/t/${t.slug}/${t.id}` } };
}

function Tools({ p, topicId, loggedIn }: { p: Post; topicId: number; loggedIn: boolean }) {
  const like = p.actions_summary?.find((a) => a.id === 2);
  return (
    <PostTools postId={p.id} postNumber={p.post_number} topicId={topicId} likes={like?.count ?? 0} liked={!!like?.acted}
      canLike={!!like?.can_act} canEdit={!!p.can_edit && !p.locked} canDelete={!!p.can_delete} loggedIn={loggedIn} />
  );
}

function Avatar({ p, size }: { p: Post; size: number }) {
  return (
    <Link href={`/u/${p.username}`} className="avatar" style={{ width: size, height: size, fontSize: size / 2.2 }}>
      <img src={avatarUrl(p.avatar_template, size * 2)} alt={`@${p.username}`} />
    </Link>
  );
}

// 软件帖：从楼层里找出版本回复（带附件的楼层）
function versionsOf(posts: Post[]) {
  return posts
    .filter((p) => /class="attachment"|\/uploads\//.test(p.cooked) || p.post_number === 1)
    .map((p) => {
      const text = p.cooked.replace(/<[^>]+>/g, " ");
      const v = text.match(/(?:版本|v|V)\s*[:：]?\s*(\d+(?:\.\d+){1,3})/)?.[1] ?? text.match(/\b(\d+\.\d+(?:\.\d+)?)\b/)?.[1];
      const files = [...p.cooked.matchAll(/<a class="attachment" href="([^"]+)"[^>]*>([^<]+)<\/a>(?:\s*\(([^)]+)\))?/g)].map((m) => ({
        href: m[1].startsWith("http") ? m[1] : FORUM_URL + m[1],
        name: m[2],
        size: m[3],
      }));
      return { post: p, version: v, files };
    })
    .filter((x) => x.files.length > 0);
}

export default async function TopicPage({ params }: { params: Params }) {
  const { id } = await params;
  const [{ user, unread }, t, cats] = await Promise.all([chrome(), load(id), categories()]);
  const cat = cats.get(t.category_id);
  const line = cat?.line;
  const [first, ...replies] = t.post_stream.posts;
  // 阅读时间按主帖 + 已加载回复的实际正文估算（Discourse 的 word_count 对中文偏低，不再使用）
  const readMins = readMinutesFromHtml(...t.post_stream.posts.map((p) => p.cooked));
  // 主帖先做 Discourse 链接改写，再给 h2/h3 注入 sec-N 并生成目录
  const mainHtml = prepareMainHtml(first ? rewriteCooked(first.cooked) : "");
  const isSoftware = line?.slug === "ruanjian";
  const versions = isSoftware ? versionsOf(t.post_stream.posts).reverse() : [];
  const latest = versions[0];
  const more = t.posts_count - t.post_stream.posts.length;

  return (
    <Shell user={user} unread={unread} active="none">
      <div className="cols">
        <article className="col-main topic-main" id="topic-top" style={{ maxWidth: 760 }}>
          <div className="card-meta">
            <Link href="/" className="u">首页</Link>
            <span>/</span>
            {line && cat && <Link href={`/c/${cat.slug}`}><LineTag line={line} label={cat.name} /></Link>}
            {cat?.read_restricted && <span className="flag">仅社员可见</span>}
          </div>
          <h1 className="cjk" style={{ margin: 0, fontSize: 36, fontWeight: 900, lineHeight: 1.3 }} dangerouslySetInnerHTML={{ __html: t.fancy_title ?? t.title }} />
          {first && (
            <div className="card-meta" style={{ fontSize: 13 }}>
              <Avatar p={first} size={28} />
              <Link href={`/u/${first.username}`} className="u" style={{ color: "var(--ink)" }}>@{first.username}</Link>
              <span>· {md(first.created_at)}</span>
              {readMins > 0 ? <span>· 阅读约 {readMins} 分钟</span> : null}
              {t.views ? <span>· {t.views} 次浏览</span> : null}
            </div>
          )}

          {isSoftware && latest && (
            <section className="card" style={{ borderColor: "var(--ink)" }} aria-label="下载">
              <div className="head-row">
                <h2 className="cjk" style={{ margin: 0, fontSize: 20, fontWeight: 900 }}>下载</h2>
                {latest.version && <span className="badge ok">{latest.version} 已审核</span>}
                <span className="muted" style={{ fontSize: 12, fontWeight: 700 }}>{md(latest.post.created_at)} 发布 · 公开的版本都经过站长审核</span>
              </div>
              {latest.files.map((f) => (
                <div key={f.href} style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 12, padding: "12px 0", borderTop: "1px solid var(--line)" }}>
                  <span className="mono" style={{ flex: "1 1 240px", fontSize: 14, fontWeight: 700 }}>{f.name}{f.size ? <span className="muted"> · {f.size}</span> : null}</span>
                  <a className="btn primary sm" href={f.href}>下载</a>
                </div>
              ))}
            </section>
          )}

          {first && <div className="prose" dangerouslySetInnerHTML={{ __html: mainHtml.html }} />}
          {first && <Tools p={first} topicId={t.id} loggedIn={!!user} />}

          {isSoftware && versions.length > 1 && (
            <section aria-label="版本线" className="panel">
              <h3>版本线</h3>
              <div className="timeline" style={{ marginTop: 0 }}>
                {versions.map((v) => (
                  <div key={v.post.id} className="card" style={{ padding: 14 }}>
                    <span className="stop" aria-hidden style={{ borderColor: "var(--l3)", top: 16 }} />
                    <div className="card-meta">
                      <b style={{ color: "var(--ink)" }}>{v.version ?? `#${v.post.post_number}`}</b>
                      <span>{md(v.post.created_at)}</span>
                      {v === latest && <span className="badge ok">当前版本</span>}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          <section aria-label="回复">
            <div className="head-row" style={{ margin: "12px 0" }}>
              <h2 className="cjk" style={{ margin: "0 auto 0 0", fontSize: 20, fontWeight: 900 }}>{Math.max(0, t.posts_count - 1)} 条回复</h2>
              {!user && <Link className="btn primary sm" href={`/login?back=/t/${t.slug}/${t.id}`} prefetch={false}>登录后回复</Link>}
            </div>
            {replies.map((p) => (
              <div className="reply" key={p.id} id={`post-${p.post_number}`}>
                <Avatar p={p} size={36} />
                <div className="body">
                  <div className="who">
                    <Link href={`/u/${p.username}`}><b>@{p.username}</b></Link>
                    <span>{relTime(p.created_at)}</span>
                    {p.reply_to_post_number ? <span>回复 #{p.reply_to_post_number}</span> : null}
                  </div>
                  <div className="prose" dangerouslySetInnerHTML={{ __html: rewriteCooked(p.cooked) }} />
                  <Tools p={p} topicId={t.id} loggedIn={!!user} />
                </div>
              </div>
            ))}
            {more > 0 && (
              <p className="muted" style={{ fontSize: 13 }}>
                还有 {more} 条更早的回复没有显示。
              </p>
            )}
            {user && <ReplyBox topicId={t.id} />}
          </section>
        </article>
        <aside className="col-side topic-side" aria-label="帖子侧栏">
          <TopicSide topic={t} first={first} cat={cat} headings={mainHtml.headings} />
        </aside>
      </div>
    </Shell>
  );
}
