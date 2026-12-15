import Link from "next/link";
import { notFound } from "next/navigation";
import Feed from "@/components/Feed";
import Shell from "@/components/Shell";
import { FORUM_URL } from "@/lib/config";
import { categories, chrome } from "@/lib/data";
import { avatarUrl, forum, ForumError } from "@/lib/discourse";
import { md } from "@/lib/format";
import type { ForumUser, TopicListResponse } from "@/lib/types";

type Params = Promise<{ username: string }>;

export async function generateMetadata({ params }: { params: Params }) {
  const { username } = await params;
  return { title: `@${username}` };
}

interface UserDetail extends ForumUser {
  created_at: string;
  bio_cooked?: string;
  title?: string;
  website?: string;
}

export default async function Profile({ params }: { params: Params }) {
  const { username } = await params;
  if (!/^[\w.\-]+$/.test(username)) notFound();
  const [{ user, unread }, cats] = await Promise.all([chrome(), categories()]);
  let u: UserDetail;
  try {
    u = (await forum<{ user: UserDetail }>(`/u/${username}.json`)).user;
  } catch (e: unknown) {
    if (e instanceof ForumError) notFound();
    throw e;
  }
  const topics = await forum<TopicListResponse>(`/topics/created-by/${username}.json`).catch(() => null);
  const isMe = user?.username === u.username;

  return (
    <Shell user={user} unread={unread} active={isMe ? "me" : "none"}>
      <div className="cols">
        <section className="col-main">
          <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
            <span className="avatar" style={{ width: 72, height: 72, fontSize: 28 }}>
              <img src={avatarUrl(u.avatar_template, 144)} alt="" />
            </span>
            <div>
              <h1 className="page-title">{u.name || u.username}</h1>
              <div className="card-meta">@{u.username} · {md(u.created_at)} 加入{u.title ? ` · ${u.title}` : ""}</div>
            </div>
          </div>
          {u.bio_cooked && <div className="prose" style={{ fontSize: 15 }} dangerouslySetInnerHTML={{ __html: u.bio_cooked }} />}
          {isMe && (
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
              <Link className="btn sm" href="/settings">编辑资料和设置</Link>
              <Link className="btn sm" href="/invites">邀请同学</Link>
              {(user?.admin || user?.moderator) && <Link className="btn sm" href="/review">审核队列</Link>}
              {user?.admin && <a className="btn sm" href={`${FORUM_URL}/admin`}>站点后台 ↗</a>}
              <Link className="btn sm" href="/logout" prefetch={false}>退出登录</Link>
            </div>
          )}
          <h2 className="cjk" style={{ margin: "8px 0 0", fontSize: 20, fontWeight: 900 }}>发过的帖子</h2>
          {topics && topics.topic_list.topics.length > 0 ? (
            <Feed topics={topics.topic_list.topics} users={topics.users} cats={cats} />
          ) : (
            <div className="empty">还没有发过帖子。</div>
          )}
        </section>
      </div>
    </Shell>
  );
}
