import { NextResponse } from "next/server";
import { forumAs, forumMessage, guard, jsonError, readJson } from "@/lib/act";

const ACTIONS = new Set(["approve_post", "reject_post", "delete_user"]);
type Ctx = { params: Promise<{ id: string }> };

// 站长审核：通过 / 拒绝
export async function PUT(req: Request, { params }: Ctx): Promise<NextResponse> {
  const user = await guard(req, { staff: true, limit: 60 });
  if (user instanceof NextResponse) return user;
  const { id } = await params;
  const b = await readJson(req);
  const action = String(b.action ?? "");
  if (!/^\d+$/.test(id) || !ACTIONS.has(action)) return jsonError(400, "参数不对。");
  const r = await forumAs(user, "PUT", `/review/${id}/perform/${action}.json?version=${Number(b.version) || 0}`);
  if (!r.ok) return jsonError(r.status, forumMessage(r, "操作失败，可能已经被别人处理了。"));
  return NextResponse.json({ ok: true });
}
