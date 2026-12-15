import { NextResponse } from "next/server";
import { jsonError, readJson, sameSite } from "@/lib/act";
import { anonForm } from "@/lib/anon";
import { SITE_URL } from "@/lib/config";
import { pack, SESSION_COOKIE } from "@/lib/session";

const tries = new Map<string, number[]>();

// 用户名或邮箱 + 密码登录：密码交给 Discourse 校验，本站不保存
export async function POST(req: Request): Promise<NextResponse> {
  if (!sameSite(req)) return jsonError(403, "请求来源不对，请刷新页面再试。");
  const ip = req.headers.get("cf-connecting-ip") ?? "local";
  const now = Date.now();
  const list = (tries.get(ip) ?? []).filter((t) => now - t < 10 * 60_000);
  if (list.length >= 10) return jsonError(429, "尝试次数太多，过 10 分钟再试。");
  tries.set(ip, [...list, now]);
  const b = await readJson(req);
  const login = String(b.login ?? "").trim();
  const password = String(b.password ?? "");
  if (!login || !password) return jsonError(400, "请填写账号和密码。");
  const r = await anonForm("POST", "/session.json", { login, password });
  const u = r.data.user as { id: number; username: string; name?: string; avatar_template?: string; admin?: boolean; moderator?: boolean } | undefined;
  if (!u) {
    const reason = String(r.data.reason ?? "");
    const msg = reason === "not_activated" ? "账号还没激活，请先点邮箱里的激活链接。" : String(r.data.error ?? "账号或密码不对。");
    return jsonError(401, msg);
  }
  const res = NextResponse.json({ ok: true });
  res.cookies.set("ac_arrive", "1", { secure: true, sameSite: "lax", path: "/", maxAge: 60 });
  res.cookies.set(SESSION_COOKIE.name, pack({ id: u.id, username: u.username, name: u.name, avatar: u.avatar_template, admin: !!u.admin, moderator: !!u.moderator }), {
    httpOnly: true, secure: true, sameSite: "lax", path: "/", maxAge: SESSION_COOKIE.maxAge,
  });
  return res;
}
