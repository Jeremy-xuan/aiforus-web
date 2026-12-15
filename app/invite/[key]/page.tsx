import InviteForm from "@/components/InviteForm";
import Shell from "@/components/Shell";
import { chrome } from "@/lib/data";

export const metadata = { title: "加入 AI 社团" };

export default async function Invite({ params }: { params: Promise<{ key: string }> }) {
  const { key } = await params;
  const { user, unread } = await chrome();
  return (
    <Shell user={user} unread={unread} active="none">
      <div className="cols">
        <section className="col-main" style={{ maxWidth: 480, margin: "0 auto" }}>
          <h1 className="page-title">加入 AI 社团</h1>
          <p className="muted" style={{ margin: 0 }}>一群高中生在这里写教程、发自己做的软件，也做能直接在网页上用的 AI 小工具。</p>
          {user ? (
            <div className="panel"><h3>你已经登录了</h3><p className="muted" style={{ margin: 0 }}>这个邀请链接留给还没有账号的同学吧。</p></div>
          ) : (
            <InviteForm inviteKey={key} />
          )}
        </section>
      </div>
    </Shell>
  );
}
