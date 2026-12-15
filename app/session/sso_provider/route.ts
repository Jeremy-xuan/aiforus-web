import crypto from "node:crypto";
import fs from "node:fs";
import { NextResponse } from "next/server";
import { FORUM_API_KEY, FORUM_HOST, FORUM_INTERNAL_URL, MODULES_FILE, SITE_URL } from "@/lib/config";
import { avatarUrl } from "@/lib/discourse";
import { currentUser } from "@/lib/session";

// 社员模块的登录中心。协议和 Discourse 的 DiscourseConnect provider 一样，模块只要把登录地址指到
// https://aiforus.cv/session/sso_provider。在本站登录过的人直接跳回模块，不会再看到论坛的登录页。
// 每个模块一把自己的密钥（按回调地址的域名查）：拿到一把密钥只能给自己的模块签名，冒充不了别人，也登不进本站。

type ForumUser = {
  id: number;
  username: string;
  name?: string | null;
  avatar_template?: string;
  active?: boolean;
  staged?: boolean;
  admin?: boolean;
  moderator?: boolean;
  suspended_till?: string | null;
  groups?: { name: string }[];
};

function moduleSecret(host: string): string | null {
  try {
    const map = JSON.parse(fs.readFileSync(MODULES_FILE, "utf8")) as Record<string, unknown>;
    const s = map[host];
    return typeof s === "string" && s.length >= 32 ? s : null;
  } catch {
    return null;
  }
}

const sign = (secret: string, data: string): string => crypto.createHmac("sha256", secret).update(data).digest("hex");

function sameSig(a: string, b: string): boolean {
  return a.length === b.length && crypto.timingSafeEqual(Buffer.from(a), Buffer.from(b));
}

// 每次登录都向论坛取最新状态：被封禁或停用的人进不了模块，群组有变动下次登录就生效
async function forumUser(id: number): Promise<ForumUser | null> {
  const res = await fetch(`${FORUM_INTERNAL_URL}/admin/users/${id}.json`, {
    headers: { Host: FORUM_HOST, "X-Forwarded-Proto": "https", Accept: "application/json", "Api-Key": FORUM_API_KEY, "Api-Username": "system" },
    cache: "no-store",
  });
  return res.ok ? ((await res.json()) as ForumUser) : null;
}

export async function GET(req: Request): Promise<NextResponse> {
  const url = new URL(req.url);
  const sso = url.searchParams.get("sso") || "";
  const sig = url.searchParams.get("sig") || "";
  const fail = (msg: string, status = 400) => new NextResponse(msg, { status, headers: { "Content-Type": "text/plain; charset=utf-8" } });

  const info = new URLSearchParams(Buffer.from(sso, "base64").toString());
  const nonce = info.get("nonce") || "";
  let back: URL;
  try {
    back = new URL(info.get("return_sso_url") || "");
  } catch {
    return fail("登录请求不完整，请回到模块重新点登录。");
  }
  const secret = back.protocol === "https:" ? moduleSecret(back.host) : null;
  if (!secret) return fail("这个模块还没有在社团网站登记，暂时不能用社团账号登录。", 403);
  if (!nonce || !sameSig(sig, sign(secret, sso))) return fail("登录请求的签名不对，请回到模块重新点登录。", 403);

  const me = await currentUser();
  if (!me) return NextResponse.redirect(`${SITE_URL}/login?back=${encodeURIComponent(url.pathname + url.search)}`);

  const u = await forumUser(me.id).catch(() => null);
  const suspended = !!u?.suspended_till && new Date(u.suspended_till) > new Date();
  if (!u || !u.active || u.staged || suspended) return fail("你的账号现在不能使用社员模块，请联系站长。", 403);

  const payload = Buffer.from(
    new URLSearchParams({
      nonce,
      return_sso_url: back.toString(),
      external_id: String(u.id),
      username: u.username,
      name: u.name || "",
      avatar_url: avatarUrl(u.avatar_template, 120),
      admin: String(!!u.admin),
      moderator: String(!!u.moderator),
      groups: (u.groups ?? []).map((g) => g.name).join(","),
    }).toString(),
  ).toString("base64");
  back.searchParams.set("sso", payload);
  back.searchParams.set("sig", sign(secret, payload));
  return NextResponse.redirect(back.toString());
}
