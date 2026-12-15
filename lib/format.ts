// 时间、数字等展示用的小工具（中文）
export function relTime(iso?: string) {
  if (!iso) return "";
  const d = new Date(iso);
  const s = (Date.now() - d.getTime()) / 1000;
  if (s < 60) return "刚刚";
  if (s < 3600) return `${Math.floor(s / 60)} 分钟前`;
  if (s < 86400) return `${Math.floor(s / 3600)} 小时前`;
  if (s < 86400 * 7) return `${Math.floor(s / 86400)} 天前`;
  return `${d.getMonth() + 1} 月 ${d.getDate()} 日`;
}

export function md(iso: string) {
  const d = new Date(iso);
  return `${d.getMonth() + 1} 月 ${d.getDate()} 日`;
}

// 信息流按"今天 / 本周 / 更早"分站（地铁线上的换乘站）
export function stationOf(iso: string) {
  const d = new Date(iso);
  const now = new Date();
  const startToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const dow = (now.getDay() + 6) % 7; // 周一 = 0
  const startWeek = startToday - dow * 86400000;
  const t = d.getTime();
  if (t >= startToday) return { key: "today", title: "今天", sub: md(now.toISOString()) };
  if (t >= startWeek) return { key: "week", title: "本周", sub: `${md(new Date(startWeek).toISOString())}起` };
  const startMonth = new Date(now.getFullYear(), now.getMonth(), 1).getTime();
  if (t >= startMonth) return { key: "month", title: "本月", sub: `${now.getMonth() + 1} 月` };
  return { key: "older", title: "更早", sub: "" };
}

export function readMinutes(words?: number) {
  if (!words) return 0;
  return Math.max(1, Math.round(words / 400));
}
