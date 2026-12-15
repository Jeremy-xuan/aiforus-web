import { LINES } from "./lines";

// 路径 → 站名和线路色（B 面包屑变线路、A 的目的地文案共用）
export function stationOf(path: string): { name: string; color: string } {
  const p = path.split("?")[0];
  const c = p.match(/^\/c\/([^/]+)/);
  if (c) {
    const l = LINES.find((x) => x.slug === c[1]);
    if (l) return { name: l.name, color: l.color };
  }
  const table: [RegExp, string, string][] = [
    [/^\/(top)?$/, "首页动态", "var(--on-sign)"],
    [/^\/tools/, "AI 工具", "var(--l4)"],
    [/^\/t\//, "帖子", "var(--l2)"],
    [/^\/u\//, "个人主页", "var(--on-sign)"],
    [/^\/notifications/, "通知", "var(--l1)"],
    [/^\/new/, "发布", "var(--on-sign)"],
    [/^\/search/, "搜索", "var(--on-sign)"],
    [/^\/settings/, "设置", "var(--on-sign)"],
    [/^\/invites?/, "邀请", "var(--l5)"],
    [/^\/review/, "审核队列", "var(--l3)"],
    [/^\/login/, "登录", "var(--on-sign)"],
  ];
  const hit = table.find(([re]) => re.test(p));
  return hit ? { name: hit[1], color: hit[2] } : { name: "下一站", color: "var(--on-sign)" };
}
