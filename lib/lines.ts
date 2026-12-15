// 分区 = 地铁线路。号码和颜色与设计稿、论坛主题一致。
export type Line = { no: number; slug: string; name: string; short: string; color: string; onColor: string };

export const LINES: Line[] = [
  { no: 1, slug: "taolun", name: "讨论", short: "讨论", color: "var(--l1)", onColor: "var(--on-l)" },
  { no: 2, slug: "jiaocheng", name: "教程与文章", short: "教程", color: "var(--l2)", onColor: "var(--on-l)" },
  { no: 3, slug: "ruanjian", name: "软件发布", short: "软件", color: "var(--l3)", onColor: "var(--on-l)" },
  { no: 4, slug: "ai-tools", name: "AI 工具", short: "AI 工具", color: "var(--l4)", onColor: "var(--on-l4)" },
  { no: 5, slug: "gonggao", name: "公告", short: "公告", color: "var(--l5)", onColor: "var(--on-l)" },
];

export const lineBySlug = (slug?: string) => LINES.find((l) => l.slug === slug);

// 不属于五条线路的分区（常规、网站反馈等）用灰色站牌
export const OTHER_LINE: Line = { no: 0, slug: "", name: "其他", short: "其他", color: "var(--muted)", onColor: "var(--bg)" };
