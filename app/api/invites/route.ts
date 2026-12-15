import { NextResponse } from "next/server";
import { forumAs, forumMessage, guard, jsonError, readJson } from "@/lib/act";
import { SITE_URL } from "@/lib/config";

// 发邀请：生成一次性的邀请链接（默认 7 天有效）
export async function POST(req: Request): Promise<NextResponse> {
  const user = await guard(req, { limit: 20 });
  if (user instanceof NextResponse) return user;
  const b = await readJson(req);
  const days = Math.min(30, Math.max(1, Number(b.days) || 7));
  const r = await forumAs(user, "POST", "/invites.json", {
    max_redemptions_allowed: 1,
    expires_at: new Date(Date.now() + days * 86400000).toISOString(),
    description: String(b.note ?? "").slice(0, 100),
  });
  if (!r.ok) return jsonError(r.status, forumMessage(r, "生成邀请失败。只有满足信任等级的社员能发邀请。"));
  const link = String(r.data.link ?? "");
  const key = link.split("/invites/")[1] ?? "";
  return NextResponse.json({ link: key ? `${SITE_URL}/invite/${key}` : link, days });
}
