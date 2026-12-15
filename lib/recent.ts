// 主站“最近使用”的本地记录：按用户 id 分开存在 localStorage，只记主站点出去的模块页面。
// 这样不需要给主站加数据库；以后要做跨设备同步，可以换成一个服务端接口，组件不用改。
export type RecentEntry = {
  key: string;
  label: string;
  module: string;
  meta: string;
  url: string;
  accent: string;
  onAccent?: string;
  timestamp: number;
};

const PREFIX = "aiforus_recent_workbench_v1:";
const MAX_ITEMS = 12;

export function recentStorageKey(userId: number): string {
  return PREFIX + String(userId);
}

function isValidEntry(x: unknown): x is RecentEntry {
  if (!x || typeof x !== "object") return false;
  const e = x as Partial<RecentEntry>;
  const safeUrl = typeof e.url === "string" && (e.url.startsWith("https://") || e.url.startsWith("http://") || e.url.startsWith("/"));
  return typeof e.key === "string" && typeof e.label === "string" && safeUrl &&
    typeof e.module === "string" && typeof e.accent === "string" && typeof e.timestamp === "number";
}

export function loadRecent(userId: number): RecentEntry[] {
  try {
    const raw = window.localStorage.getItem(recentStorageKey(userId));
    if (!raw) return [];
    const list = JSON.parse(raw);
    if (!Array.isArray(list)) return [];
    return list.filter(isValidEntry).sort((a, b) => b.timestamp - a.timestamp).slice(0, MAX_ITEMS);
  } catch {
    return [];
  }
}

export function saveRecent(userId: number, entry: RecentEntry): void {
  try {
    const list = loadRecent(userId).filter((x) => x.key !== entry.key);
    list.unshift(entry);
    window.localStorage.setItem(recentStorageKey(userId), JSON.stringify(list.slice(0, MAX_ITEMS)));
  } catch {
    // localStorage 不可用（隐私模式、配额满）就静默跳过，不影响跳转
  }
}

export function relativeVisitTime(timestamp: number, now = Date.now()): string {
  const diff = Math.max(0, now - timestamp);
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "刚刚";
  if (mins < 60) return mins + " 分钟前";
  const hours = Math.floor(mins / 60);
  if (hours < 24) return hours + " 小时前";
  const days = Math.floor(hours / 24);
  if (days === 1) return "昨天";
  if (days < 30) return days + " 天前";
  return "更早";
}
