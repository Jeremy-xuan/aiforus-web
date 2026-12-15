import { NextResponse } from "next/server";
import { forumAs, forumMessage, guard, jsonError, readJson } from "@/lib/act";

type Ctx = { params: Promise<{ id: string }> };

// 取帖子的原始 Markdown（编辑时用）
export async function GET(req: Request, { params }: Ctx): Promise<NextResponse> {
  const user = await guard(req, { limit: 60 });
  if (user instanceof NextResponse) return user;
  const { id } = await params;
  if (!/^\d+$/.test(id)) return jsonError(400, "参数不对。");
  const r = await forumAs(user, "GET", `/posts/${id}.json`);
  if (!r.ok) return jsonError(r.status, forumMessage(r, "读取失败。"));
  return NextResponse.json({ raw: String(r.data.raw ?? "") });
}

// 编辑自己的帖子（Discourse 会检查是否有权限、是否被锁定）
export async function PUT(req: Request, { params }: Ctx): Promise<NextResponse> {
  const user = await guard(req, { limit: 15 });
  if (user instanceof NextResponse) return user;
  const { id } = await params;
  const b = await readJson(req);
  const raw = String(b.raw ?? "").trim();
  if (!/^\d+$/.test(id) || raw.length < 2) return jsonError(400, "内容太短了。");
  const r = await forumAs(user, "PUT", `/posts/${id}.json`, { post: { raw, edit_reason: String(b.reason ?? "") } });
  if (!r.ok) return jsonError(r.status, forumMessage(r, "编辑失败。"));
  return NextResponse.json({ ok: true });
}

export async function DELETE(req: Request, { params }: Ctx): Promise<NextResponse> {
  const user = await guard(req, { limit: 10 });
  if (user instanceof NextResponse) return user;
  const { id } = await params;
  if (!/^\d+$/.test(id)) return jsonError(400, "参数不对。");
  // 删除一楼 = 删除整个帖子，要走删除话题的接口
  const topic = new URL(req.url).searchParams.get("topic");
  const path = topic && /^\d+$/.test(topic) ? `/t/${topic}.json` : `/posts/${id}.json`;
  const r = await forumAs(user, "DELETE", path);
  if (!r.ok) return jsonError(r.status, forumMessage(r, "删除失败。"));
  return NextResponse.json({ ok: true });
}
