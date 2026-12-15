import { redirect } from "next/navigation";
import InviteMaker from "@/components/InviteMaker";
import Shell from "@/components/Shell";
import { chrome } from "@/lib/data";

export const metadata = { title: "邀请同学" };

export default async function Invites() {
  const { user, unread } = await chrome();
  if (!user) redirect("/login?back=/invites");
  return (
    <Shell user={user} unread={unread} active="me">
      <div className="cols">
        <section className="col-main" style={{ maxWidth: 560 }}>
          <h1 className="page-title">邀请同学</h1>
          <p className="muted" style={{ margin: 0 }}>每个链接只能注册一个人。请直接发给对方，不要发到群里。</p>
          <InviteMaker />
        </section>
      </div>
    </Shell>
  );
}
