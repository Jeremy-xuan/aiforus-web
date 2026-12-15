import { NextResponse } from "next/server";
import { forumAs, forumMessage, guard, jsonError } from "@/lib/act";
import { FORUM_URL } from "@/lib/config";

// 上传图片或附件，转交给 Discourse（扩展名、大小限制由 Discourse 的站点设置决定）
export async function POST(req: Request): Promise<NextResponse> {
  const user = await guard(req, { limit: 20 });
  if (user instanceof NextResponse) return user;
  const form = await req.formData();
  const file = form.get("file");
  if (!(file instanceof File)) return jsonError(400, "没有收到文件。");
  const kind = form.get("type") === "avatar" ? "avatar" : "composer";
  const out = new FormData();
  out.set("type", kind);
  out.set("synchronous", "true");
  out.set("file", file, file.name);
  const r = await forumAs(user, "POST", "/uploads.json", out);
  if (!r.ok) return jsonError(r.status, forumMessage(r, "上传失败。"));
  const d = r.data as { id: number; url?: string; short_url: string; original_filename: string; width?: number; height?: number; human_filesize?: string; extension?: string };
  const isImage = Boolean(d.width && d.height);
  const markdown = isImage
    ? `![${d.original_filename}|${d.width}x${d.height}](${d.short_url})`
    : `[${d.original_filename}|attachment](${d.short_url}) (${d.human_filesize ?? ""})`;
  const url = d.url ? (d.url.startsWith("http") ? d.url : d.url.startsWith("//") ? `https:${d.url}` : FORUM_URL + d.url) : "";
  return NextResponse.json({ id: d.id, markdown, isImage, shortUrl: d.short_url, url });
}
