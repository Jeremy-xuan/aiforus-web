import { NextResponse } from "next/server";
import { forumAs, forumMessage, guard, jsonError, readJson } from "@/lib/act";

// 发新帖（有 title）或回复（有 topic_id）
export async function POST(req: Request): Promise<NextResponse> {
  const user = await guard(req, { limit: 10 });
  if (user instanceof NextResponse) return user;
  const b = await readJson(req);
  const raw = String(b.raw ?? "").trim();
  if (raw.length < 2) return jsonError(400, "内容太短了。");
  const body: Record<string, unknown> = { raw };
  if (b.topic_id) {
    body.topic_id = Number(b.topic_id);
    if (b.reply_to_post_number) body.reply_to_post_number = Number(b.reply_to_post_number);
  } else {
    const title = String(b.title ?? "").trim();
    if (title.length < 4) return jsonError(400, "标题至少 4 个字。");
    body.title = title;
    body.category = Number(b.category);
  }
  const r = await forumAs(user, "POST", "/posts.json", body);
  if (!r.ok) return jsonError(r.status === 403 ? 403 : 422, forumMessage(r));
  if (r.data.action === "enqueued") return NextResponse.json({ pending: true });
  return NextResponse.json({ pending: false, topic_id: r.data.topic_id, topic_slug: r.data.topic_slug, post_number: r.data.post_number });
}
