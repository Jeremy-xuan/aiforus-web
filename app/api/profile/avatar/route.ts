import { NextResponse } from "next/server";
import { forumAs, forumMessage, guard, jsonError, readJson } from "@/lib/act";

export async function PUT(req: Request): Promise<NextResponse> {
  const user = await guard(req, { limit: 10 });
  if (user instanceof NextResponse) return user;
  const b = await readJson(req);
  const r = await forumAs(user, "PUT", `/u/${encodeURIComponent(user.username)}/preferences/avatar/pick.json`, { upload_id: Number(b.upload_id), type: "uploaded" });
  if (!r.ok) return jsonError(r.status, forumMessage(r, "换头像失败。"));
  return NextResponse.json({ ok: true });
}
