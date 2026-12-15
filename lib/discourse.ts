import { headers } from "next/headers";
import { FORUM_API_KEY, FORUM_HOST, FORUM_INTERNAL_URL, FORUM_URL } from "./config";
import { currentUser } from "./session";

// 读 Discourse 的 JSON 接口。
// - 访客：匿名请求，结果缓存 30 秒。
// - 已登录：用管理员 key + Api-Username 以这个用户的身份读（只读），不缓存，
//   这样"仅社员可见"的讨论区、通知都能在服务端直接渲染。
export class ForumError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

export async function forum<T = unknown>(path: string, opts: { asUser?: boolean } = {}): Promise<T> {
  const asUser = opts.asUser ?? true;
  const user = asUser ? await currentUser() : null;
  const h = await headers();
  const reqHeaders: Record<string, string> = {
    Host: FORUM_HOST,
    "X-Forwarded-Proto": "https",
    Accept: "application/json",
  };
  // 把访客真实 IP 传给 Discourse，限流按人算而不是全算在前端服务器头上
  const ip = h.get("cf-connecting-ip");
  if (ip) reqHeaders["CF-Connecting-IP"] = ip;
  if (user && FORUM_API_KEY) {
    reqHeaders["Api-Key"] = FORUM_API_KEY;
    reqHeaders["Api-Username"] = user.username;
  }
  const res = await fetch(FORUM_INTERNAL_URL + path, {
    headers: reqHeaders,
    redirect: "manual",
    ...(user ? { cache: "no-store" as const } : { next: { revalidate: 30 } }),
  });
  if (res.status === 404 || res.status === 403) throw new ForumError(res.status, "not found");
  if (!res.ok) throw new ForumError(res.status, `forum ${res.status} ${path}`);
  return res.json() as Promise<T>;
}

// ---------- 地址换算 ----------
// Discourse 返回的头像、上传都是相对路径，要换成论坛的绝对地址；
// 帖子和用户链接换成本站的页面。
export function avatarUrl(template: string | undefined, size = 48) {
  if (!template) return "";
  const p = template.replace("{size}", String(size));
  return p.startsWith("http") ? p : FORUM_URL + p;
}

export function rewriteCooked(html: string) {
  return html
    .replace(/(src|href|srcset)="\/(?!\/)(uploads|user_avatar|letter_avatar_proxy|images|plugins|stylesheets)/g, `$1="${FORUM_URL}/$2`)
    .replace(/srcset="([^"]*)"/g, (_m, v: string) => `srcset="${v.replace(/(^|,\s*)\/(?!\/)/g, `$1${FORUM_URL}/`)}"`)
    .replace(new RegExp(`href="${FORUM_URL.replace(/\./g, "\\.")}/t/`, "g"), 'href="/t/')
    .replace(/href="\/u\//g, 'href="/u/')
    .replace(/href="\/c\//g, `href="${FORUM_URL}/c/`)
    .replace(/href="\/tag\//g, `href="${FORUM_URL}/tag/`);
}

export const forumLink = (path: string) => FORUM_URL + path;
