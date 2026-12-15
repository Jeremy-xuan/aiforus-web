import { NextResponse } from "next/server";
import { forumAs, forumMessage, guard, jsonError, readJson } from "@/lib/act";

export async function PUT(req: Request): Promise<NextResponse> {
  const user = await guard(req, { limit: 10 });
  if (user instanceof NextResponse) return user;
  const b = await readJson(req);
  const body: Record<string, unknown> = {
    name: String(b.name ?? "").slice(0, 60),
    bio_raw: String(b.bio ?? "").slice(0, 3000),
  };
  if (typeof b.digest === "boolean") body.email_digests = b.digest;
  const r = await forumAs(user, "PUT", `/u/${encodeURIComponent(user.username)}.json`, body);
  if (!r.ok) return jsonError(r.status, forumMessage(r, "保存失败。"));
  return NextResponse.json({ ok: true });
}
