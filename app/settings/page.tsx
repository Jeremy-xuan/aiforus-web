import { redirect } from "next/navigation";
import SettingsForm from "@/components/SettingsForm";
import Shell from "@/components/Shell";
import { FORUM_URL } from "@/lib/config";
import { chrome } from "@/lib/data";
import { avatarUrl, forum } from "@/lib/discourse";

export const metadata = { title: "设置" };

interface Me { username: string; name?: string; bio_raw?: string; avatar_template?: string; user_option?: { email_digests?: boolean } }

export default async function Settings() {
  const { user, unread } = await chrome();
  if (!user) redirect("/login?back=/settings");
  const me = (await forum<{ user: Me }>(`/u/${encodeURIComponent(user.username)}.json`)).user;
  return (
    <Shell user={user} unread={unread} active="me">
      <div className="cols">
        <section className="col-main" style={{ maxWidth: 560 }}>
          <h1 className="page-title">设置</h1>
          <SettingsForm name={me.name ?? ""} bio={me.bio_raw ?? ""} avatar={avatarUrl(me.avatar_template, 160)} digest={!!me.user_option?.email_digests} />
          <div className="panel">
            <h3>账号安全</h3>
            <p className="muted" style={{ margin: 0, fontSize: 14 }}>改密码、改邮箱、关联 GitHub 这些不常用的操作，在论坛后台完成。</p>
            <a className="btn sm" href={`${FORUM_URL}/u/${user.username}/preferences/account`}>去账号安全设置 ↗</a>
          </div>
        </section>
      </div>
    </Shell>
  );
}
