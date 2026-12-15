import { redirect } from "next/navigation";
import LoginForm from "@/components/LoginForm";
import Shell from "@/components/Shell";
import { chrome } from "@/lib/data";

export const metadata = { title: "登录" };

export default async function Login({ searchParams }: { searchParams: Promise<{ back?: string }> }) {
  const { back = "/" } = await searchParams;
  const safeBack = back.startsWith("/") && !back.startsWith("//") ? back : "/";
  const { user, unread } = await chrome();
  if (user) redirect(safeBack);
  return (
    <Shell user={user} unread={unread} active="me">
      <div className="cols">
        <section className="col-main" style={{ maxWidth: 420, margin: "0 auto" }}>
          <h1 className="page-title">社员登录</h1>
          <LoginForm back={safeBack} />
          <div className="panel">
            <h3>还不是社员？</h3>
            <p className="muted" style={{ margin: 0, fontSize: 14 }}>
              社团是邀请制，没有公开注册。找社长或任何一位社员要邀请链接，打开链接就能注册。老师和招生官不需要账号，公开内容都能直接看。
            </p>
          </div>
        </section>
      </div>
    </Shell>
  );
}
