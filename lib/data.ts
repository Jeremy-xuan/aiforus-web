import { forum } from "./discourse";
import { lineBySlug, OTHER_LINE, type Line } from "./lines";
import { currentUser, type SessionUser } from "./session";
import type { Category, Notification, TopicListResponse } from "./types";

// 页面外框需要的：当前用户 + 未读通知数
export async function chrome(): Promise<{ user: SessionUser | null; unread: number }> {
  const user = await currentUser();
  if (!user) return { user: null, unread: 0 };
  try {
    const n = await forum<{ notifications: Notification[] }>("/notifications.json?recent=true&limit=30");
    return { user, unread: n.notifications.filter((x) => !x.read).length };
  } catch {
    return { user, unread: 0 };
  }
}

// 分区列表（id → 线路）
export type Cat = Category & { line: Line; aboutTopicId?: number };

export async function categories(): Promise<Map<number, Cat>> {
  const data = await forum<{ category_list: { categories: Category[] } }>("/categories.json");
  const map = new Map<number, Cat>();
  for (const c of data.category_list.categories) {
    const about = Number(c.topic_url?.match(/\/(\d+)$/)?.[1]) || undefined;
    map.set(c.id, { ...c, line: lineBySlug(c.slug) ?? OTHER_LINE, aboutTopicId: about });
  }
  return map;
}

export async function latest(opts: { slug?: string; categoryId?: number; order?: "latest" | "top"; page?: number }) {
  const base = opts.slug && opts.categoryId ? `/c/${opts.slug}/${opts.categoryId}/l/${opts.order === "top" ? "top" : "latest"}.json` : `/${opts.order === "top" ? "top" : "latest"}.json`;
  const qs = opts.page ? `?page=${opts.page}` : "";
  return forum<TopicListResponse>(base + qs);
}
