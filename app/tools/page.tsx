import Link from "next/link";
import LineTag from "@/components/LineTag";
import Shell from "@/components/Shell";
import { categories, chrome, latest } from "@/lib/data";
import { forum } from "@/lib/discourse";
import { relTime } from "@/lib/format";
import { LINES } from "@/lib/lines";
import type { TopicDetail } from "@/lib/types";

export const metadata = { title: "AI 工具" };

// 工具目录：AI 工具分区里的每个帖子是一张卡；帖子里第一个 *.aiforus.cv 链接就是工具地址
export default async function Tools() {
  const [{ user, unread }, cats] = await Promise.all([chrome(), categories()]);
  const cat = [...cats.values()].find((c) => c.slug === "ai-tools");
  const list = cat ? await latest({ slug: cat.slug, categoryId: cat.id, order: "latest" }) : null;
  const topics = (list?.topic_list.topics ?? []).filter((t) => !t.pinned).slice(0, 30);
  const details = await Promise.all(topics.map((t) => forum<TopicDetail>(`/t/${t.id}.json`).catch(() => null)));
  const tools = topics.map((t, i) => {
    const cooked = details[i]?.post_stream.posts[0]?.cooked ?? "";
    const url = cooked.match(/https:\/\/(?!static\.|bbs\.|www\.)[a-z0-9-]+\.aiforus\.cv[^"'<\s]*/)?.[0];
    const author = details[i]?.post_stream.posts[0]?.username;
    return { t, url, author };
  });
  const guide = (list?.topic_list.topics ?? []).find((t) => t.pinned);

  return (
    <Shell user={user} unread={unread} active="tools">
      <div className="cols" style={{ maxWidth: 1180 }}>
        <section className="col-main">
          <div className="card-meta"><LineTag line={LINES[3]} label="AI 工具" /></div>
          <div className="head-row">
            <h1 className="page-title" style={{ fontSize: 32 }}>社员做的工具</h1>
          </div>
          <p className="muted" style={{ margin: 0 }}>每个工具都是一个独立网页，用社团账号登录就能用。</p>
          {tools.length === 0 ? (
            <div className="empty">还没有工具上架。{guide && <> 看看 <Link className="u" href={`/t/${guide.slug}/${guide.id}`}>怎么把你的工具放上来</Link>。</>}</div>
          ) : (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))", gap: 16 }}>
              {tools.map(({ t, url, author }) => (
                <article className="card" key={t.id}>
                  <div className="card-meta">
                    <span className="avatar" style={{ width: 40, height: 40, borderRadius: 4, background: "var(--l4)", color: "var(--on-l4)", fontFamily: "Inter", fontSize: 15 }}>
                      {t.title.replace(/[^A-Za-z一-龥]/g, "").slice(0, 2)}
                    </span>
                    {author && <span>@{author}</span>}
                    <span>· {relTime(t.bumped_at)}</span>
                  </div>
                  <Link href={`/t/${t.slug}/${t.id}`} className="stretch card-title" style={{ fontSize: 19 }} dangerouslySetInnerHTML={{ __html: t.fancy_title ?? t.title }} />
                  {t.excerpt && <p className="card-excerpt" dangerouslySetInnerHTML={{ __html: t.excerpt }} />}
                  <div className="lift" style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: "auto" }}>
                    {url && <a className="btn primary sm" href={url}>打开工具 ↗</a>}
                    <Link className="btn sm" href={`/t/${t.slug}/${t.id}`}>说明和反馈</Link>
                  </div>
                </article>
              ))}
            </div>
          )}
          {guide && (
            <div className="howto">
              <div>
                <h2 className="cjk">把你的工具也放上来</h2>
                <p className="muted">用什么技术写都行，套上共用样式，看起来就是同一个网站。</p>
              </div>
              <ol className="howto-line" aria-label="上架流程">
                {["引入共用样式", "接入社团登录", "发帖登记", "站长审核后上架"].map((s, i) => (
                  <li key={s}><span className="howto-stop" aria-hidden />{i + 1}. {s}</li>
                ))}
              </ol>
              <Link className="btn primary sm" href={`/t/${guide.slug}/${guide.id}`}>看上架说明</Link>
            </div>
          )}
        </section>
      </div>
    </Shell>
  );
}
