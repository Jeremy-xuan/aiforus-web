import { NextResponse } from "next/server";
import { forumAs, guard, readJson } from "@/lib/act";

export async function PUT(req: Request): Promise<NextResponse> {
  const user = await guard(req, { limit: 30 });
  if (user instanceof NextResponse) return user;
  const b = await readJson(req);
  const r = await forumAs(user, "PUT", "/notifications/mark-read.json", b.id ? { id: Number(b.id) } : {});
  return NextResponse.json({ ok: r.ok });
}
