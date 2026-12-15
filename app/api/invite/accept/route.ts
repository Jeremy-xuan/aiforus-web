import { NextResponse } from "next/server";
import { jsonError, readJson, sameSite } from "@/lib/act";
import { anonForm } from "@/lib/anon";

// 用邀请链接注册
export async function POST(req: Request): Promise<NextResponse> {
  if (!sameSite(req)) return jsonError(403, "请求来源不对，请刷新页面再试。");
  const b = await readJson(req);
  const key = String(b.key ?? "");
  if (!/^[A-Za-z0-9_-]{8,}$/.test(key)) return jsonError(400, "邀请链接不对。");
  const r = await anonForm("PUT", `/invites/show/${key}.json`, {
    username: String(b.username ?? ""),
    email: String(b.email ?? ""),
    password: String(b.password ?? ""),
    name: String(b.name ?? ""),
    timezone: "Asia/Shanghai",
  });
  if (r.data.success) return NextResponse.json({ ok: true, message: String(r.data.message ?? "") });
  const errs = r.data.errors as Record<string, string[]> | undefined;
  const detail = errs ? Object.values(errs).flat().join("；") : "";
  return jsonError(422, detail || String(r.data.message ?? "注册失败，邀请链接可能已失效。"));
}
