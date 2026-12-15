import { NextResponse } from "next/server";
import { forumAs, forumMessage, guard, jsonError } from "@/lib/act";

type Ctx = { params: Promise<{ id: string }> };

export async function POST(req: Request, { params }: Ctx): Promise<NextResponse> {
  const user = await guard(req, { limit: 40 });
  if (user instanceof NextResponse) return user;
  const { id } = await params;
  if (!/^\d+$/.test(id)) return jsonError(400, "参数不对。");
  const r = await forumAs(user, "POST", "/post_actions.json", { id: Number(id), post_action_type_id: 2 });
  if (!r.ok) return jsonError(r.status, forumMessage(r, "点赞失败。"));
  return NextResponse.json({ ok: true });
}

export async function DELETE(req: Request, { params }: Ctx): Promise<NextResponse> {
  const user = await guard(req, { limit: 40 });
  if (user instanceof NextResponse) return user;
  const { id } = await params;
  if (!/^\d+$/.test(id)) return jsonError(400, "参数不对。");
  const r = await forumAs(user, "DELETE", `/post_actions/${id}.json?post_action_type_id=2`);
  if (!r.ok) return jsonError(r.status, forumMessage(r, "取消失败。"));
  return NextResponse.json({ ok: true });
}
