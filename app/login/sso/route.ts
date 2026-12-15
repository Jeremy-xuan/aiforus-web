import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { FORUM_URL, SITE_URL, SSO_SECRET } from "@/lib/config";
import { NONCE_COOKIE, pack } from "@/lib/session";

// 登录：整页跳到论坛（DiscourseConnect provider），密码只在论坛输入
export async function GET(req: Request): Promise<NextResponse> {
  const back = new URL(req.url).searchParams.get("back") || "/";  // GitHub 等第三方登录：经论坛认证后跳回
  const nonce = crypto.randomBytes(16).toString("hex");
  const payload = Buffer.from(new URLSearchParams({ nonce, return_sso_url: `${SITE_URL}/sso_callback` }).toString()).toString("base64");
  const sig = crypto.createHmac("sha256", SSO_SECRET).update(payload).digest("hex");
  const res = NextResponse.redirect(`${FORUM_URL}/session/sso_provider?${new URLSearchParams({ sso: payload, sig })}`);
  res.cookies.set(NONCE_COOKIE, pack({ n: nonce, back: back.startsWith("/") && !back.startsWith("//") ? back : "/" }), {
    httpOnly: true, secure: true, sameSite: "lax", path: "/", maxAge: 600,
  });
  return res;
}
