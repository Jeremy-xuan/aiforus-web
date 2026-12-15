import { NextResponse } from "next/server";
import { SITE_URL } from "@/lib/config";
import { SESSION_COOKIE } from "@/lib/session";

// 退出本站；论坛那边的登录状态由用户在论坛里自己退出
export async function GET(): Promise<NextResponse> {
  const res = NextResponse.redirect(SITE_URL + "/");
  res.cookies.set(SESSION_COOKIE.name, "", { httpOnly: true, secure: true, sameSite: "lax", path: "/", maxAge: 0 });  // __Host- cookie 删除时也要带 Secure
  return res;
}
