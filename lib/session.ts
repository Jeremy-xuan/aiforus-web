import crypto from "node:crypto";
import { cookies } from "next/headers";
import { SESSION_SECRET } from "./config";

// 本站自己的登录会话：用户经论坛（DiscourseConnect）登录后，签一个 cookie 记住是谁。
export type SessionUser = { id: number; username: string; name?: string; avatar?: string; admin?: boolean; moderator?: boolean };

// __Host- 前缀：只能由 aiforus.cv 自己设置（Secure、Path=/、不带 Domain），*.aiforus.cv 下的社员模块覆盖不了
const COOKIE = "__Host-ac_session";
export const NONCE_COOKIE = "__Host-ac_nonce";
const MAX_AGE = 30 * 24 * 3600;

function mac(data: string) {
  return crypto.createHmac("sha256", SESSION_SECRET).update(data).digest("base64url");
}

export function pack(obj: object) {
  const data = Buffer.from(JSON.stringify({ ...obj, t: Math.floor(Date.now() / 1000) })).toString("base64url");
  return `${data}.${mac(data)}`;
}

export function unpack<T>(value: string | undefined, maxAge: number): T | null {
  if (!value || !SESSION_SECRET) return null;
  const [data, sig] = value.split(".");
  if (!data || !sig) return null;
  const good = mac(data);
  if (sig.length !== good.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(good))) return null;
  try {
    const obj = JSON.parse(Buffer.from(data, "base64url").toString());
    if (Date.now() / 1000 - obj.t > maxAge) return null;
    return obj as T;
  } catch {
    return null;
  }
}

export async function currentUser(): Promise<SessionUser | null> {
  const jar = await cookies();
  return unpack<SessionUser>(jar.get(COOKIE)?.value, MAX_AGE);
}

export const SESSION_COOKIE = { name: COOKIE, maxAge: MAX_AGE };
