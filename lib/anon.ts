import { headers } from "next/headers";
import { FORUM_HOST, FORUM_INTERNAL_URL } from "./config";

// 匿名调用 Discourse 里需要 CSRF 的接口（密码登录、接受邀请）：先取 csrf 和会话 cookie，再发请求
export async function anonForm(method: string, path: string, body: Record<string, string>): Promise<{ status: number; data: Record<string, unknown> }> {
  const h = await headers();
  const base: Record<string, string> = { Host: FORUM_HOST, "X-Forwarded-Proto": "https", Accept: "application/json", "X-Requested-With": "XMLHttpRequest" };
  const ip = h.get("cf-connecting-ip");
  if (ip) base["CF-Connecting-IP"] = ip;
  const c = await fetch(FORUM_INTERNAL_URL + "/session/csrf.json", { headers: base, cache: "no-store" });
  const csrf = ((await c.json()) as { csrf: string }).csrf;
  const cookie = (c.headers.getSetCookie?.() ?? []).map((x) => x.split(";")[0]).join("; ");
  const res = await fetch(FORUM_INTERNAL_URL + path, {
    method,
    headers: { ...base, Cookie: cookie, "X-CSRF-Token": csrf, "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams(body).toString(),
    cache: "no-store",
    redirect: "manual",
  });
  let data: Record<string, unknown> = {};
  try {
    data = (await res.json()) as Record<string, unknown>;
  } catch {
    /* 空响应 */
  }
  return { status: res.status, data };
}
