import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { FORUM_API_KEY, FORUM_HOST, FORUM_INTERNAL_URL, SITE_URL } from "./config";
import { currentUser, type SessionUser } from "./session";

// 写操作的公共部分：所有发帖、回复、点赞、上传都经过这里。
// 1. 必须登录；2. 请求必须从本站页面发出（Origin 校验，防跨站伪造）；
// 3. 每人每分钟有上限；4. 以登录用户的身份调用 Discourse，权限和审核规则都由 Discourse 照常执行。

const hits = new Map<string, number[]>();
function allow(key: string, limit: number, windowMs = 60_000): boolean {
  const now = Date.now();
  const list = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
  if (list.length >= limit) return false;
  list.push(now);
  hits.set(key, list);
  return true;
}

// 写请求必须来自本站页面：优先看 Origin，没有 Origin 时看 Sec-Fetch-Site
export function sameSite(req: Request): boolean {
  const origin = req.headers.get("origin");
  if (origin) return origin === SITE_URL;
  return req.headers.get("sec-fetch-site") === "same-origin";
}

export function jsonError(status: number, error: string): NextResponse {
  return NextResponse.json({ error }, { status });
}

export async function guard(req: Request, opts: { limit?: number; staff?: boolean } = {}): Promise<SessionUser | NextResponse> {
  // 只读请求（GET）浏览器同源时不带 Origin，跨站读又会被 CORS 和 SameSite cookie 挡住，所以只校验写请求
  if (!["GET", "HEAD"].includes(req.method) && !sameSite(req)) return jsonError(403, "请求来源不对，请刷新页面再试。");
  const user = await currentUser();
  if (!user) return jsonError(401, "请先登录。");
  if (opts.staff && !user.admin && !user.moderator) return jsonError(403, "只有站长和版主能做这个操作。");
  if (!allow(`${user.id}:${new URL(req.url).pathname}`, opts.limit ?? 20)) return jsonError(429, "操作太频繁了，等一分钟再试。");
  return user;
}

export interface ForumReply {
  ok: boolean;
  status: number;
  data: Record<string, unknown>;
}

// 以某个用户的身份调用 Discourse（user 为 null 时是匿名请求，比如登录、注册）
export async function forumAs(
  user: SessionUser | null,
  method: string,
  path: string,
  body?: Record<string, unknown> | FormData,
  extraHeaders: Record<string, string> = {},
): Promise<ForumReply> {
  const h = await headers();
  const reqHeaders: Record<string, string> = { Host: FORUM_HOST, "X-Forwarded-Proto": "https", Accept: "application/json", ...extraHeaders };
  const ip = h.get("cf-connecting-ip");
  if (ip) reqHeaders["CF-Connecting-IP"] = ip;
  if (user) {
    reqHeaders["Api-Key"] = FORUM_API_KEY;
    reqHeaders["Api-Username"] = user.username;
  }
  let payload: BodyInit | undefined;
  if (body instanceof FormData) payload = body;
  else if (body) {
    reqHeaders["Content-Type"] = "application/json";
    payload = JSON.stringify(body);
  }
  const res = await fetch(FORUM_INTERNAL_URL + path, { method, headers: reqHeaders, body: payload, cache: "no-store", redirect: "manual" });
  let data: Record<string, unknown> = {};
  try {
    data = (await res.json()) as Record<string, unknown>;
  } catch {
    /* 有些接口成功时返回空内容 */
  }
  return { ok: res.ok, status: res.status, data };
}

// 把 Discourse 的错误整理成一句中文
export function forumMessage(r: ForumReply, fallback = "操作失败，请稍后再试。"): string {
  const errs = r.data.errors;
  if (Array.isArray(errs) && errs.length) return errs.map(String).join("；");
  if (typeof r.data.error === "string") return r.data.error;
  if (r.status === 403) return "没有权限做这个操作。";
  if (r.status === 429) return "操作太频繁了，等一会儿再试。";
  return fallback;
}

export async function readJson(req: Request): Promise<Record<string, unknown>> {
  try {
    return (await req.json()) as Record<string, unknown>;
  } catch {
    return {};
  }
}
