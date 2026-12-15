import { NextResponse } from "next/server";
import { forumAs, guard } from "@/lib/act";

// @ 提及时的用户名补全
export async function GET(req: Request): Promise<NextResponse> {
  const user = await guard(req, { limit: 120 });
  if (user instanceof NextResponse) return user;
  const term = (new URL(req.url).searchParams.get("term") ?? "").replace(/[^\w.\-]/g, "").slice(0, 20);
  if (!term) return NextResponse.json({ users: [] });
  const r = await forumAs(user, "GET", `/u/search/users.json?term=${encodeURIComponent(term)}&include_groups=false&limit=6`);
  const users = ((r.data.users as { username: string; name?: string; avatar_template?: string }[]) ?? []).map((u) => ({ username: u.username, name: u.name ?? "" }));
  return NextResponse.json({ users });
}
