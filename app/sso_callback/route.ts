import crypto from "node:crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { SITE_URL, SSO_SECRET } from "@/lib/config";
import { NONCE_COOKIE, pack, SESSION_COOKIE, unpack } from "@/lib/session";

// 论坛把签好名的用户信息送回来：校验签名和 nonce，然后建立本站会话
export async function GET(req: Request): Promise<NextResponse> {
  const q = new URL(req.url).searchParams;
  const sso = q.get("sso") || "";
  const sig = q.get("sig") || "";
  const good = crypto.createHmac("sha256", SSO_SECRET).update(sso).digest("hex");
  const jar = await cookies();
  const n = unpack<{ n: string; back: string }>(jar.get(NONCE_COOKIE)?.value, 600);
  const fail = (msg: string) => new NextResponse(msg, { status: 400, headers: { "Content-Type": "text/plain; charset=utf-8" } });
  if (!sso || sig.length !== good.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(good)) || !n) {
    return fail("登录校验失败，请回到首页重新登录。");
  }
  const info = new URLSearchParams(Buffer.from(sso, "base64").toString());
  if (info.get("nonce") !== n.n) return fail("登录已过期，请回到首页重新登录。");
  const session = pack({
    id: Number(info.get("external_id")),
    username: info.get("username"),
    name: info.get("name") || undefined,
    avatar: info.get("avatar_url") || undefined,
    admin: info.get("admin") === "true",
    moderator: info.get("moderator") === "true",
  });
  const res = NextResponse.redirect(SITE_URL + n.back);
  res.cookies.set("ac_arrive", "1", { secure: true, sameSite: "lax", path: "/", maxAge: 60 });
  res.cookies.set(SESSION_COOKIE.name, session, { httpOnly: true, secure: true, sameSite: "lax", path: "/", maxAge: SESSION_COOKIE.maxAge });
  res.cookies.set(NONCE_COOKIE, "", { httpOnly: true, secure: true, sameSite: "lax", path: "/", maxAge: 0 });  // __Host- cookie 删除时也要带 Secure
  return res;
}
