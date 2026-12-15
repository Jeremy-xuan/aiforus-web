import crypto from "node:crypto";
import fs from "node:fs";
import { MODULES_FILE } from "./config";
import type { SessionUser } from "./session";

// 工作台的大模块登记表。
// 加一个新的大模块 = 在这里加一项（名字、介绍、线路色、入口地址、摘要接口），不需要改页面组件。
export type WorkbenchShortcut = {
  key: string;
  label: string;
  meta: string;
  url: string;
  accent: string;
  onAccent: string;
};

export type WorkbenchModule = {
  id: string;
  name: string;
  line: number;
  lineColor: string;
  onColor: string;
  kind: string;
  status: string;
  description: string;
  entry: string;
  host: string;          // modules.json 里的键，用来取这个模块的 SSO 密钥
  summaryUrl?: string;   // 可选：服务端只读摘要接口
  shortcuts: WorkbenchShortcut[];
};

export type WorkbenchSummaryItem = {
  title: string;
  meta?: string;
  due?: string;
  remaining?: string;
  overdue?: boolean;
  url?: string;
};

export type WorkbenchSummary = {
  app?: string;
  count?: string;
  headline?: string;
  items: WorkbenchSummaryItem[];
  more?: string;
  generated_at?: string;
};

// 本地联调可用 MERIDIAN_URL 指到另一个地址；线上默认是模块的正式域名。
const MERIDIAN_BASE = (process.env.MERIDIAN_URL || "https://ddl.aiforus.cv").replace(/\/$/, "");

export const WORKBENCH_MODULES: WorkbenchModule[] = [
  {
    id: "meridian",
    name: "MERIDIAN",
    line: 1,
    lineColor: "var(--l1)",
    onColor: "var(--on-l)",
    kind: "大模块 · 工作台",
    status: "已上线",
    description: "给冠军班整理 DDL、日历和班级进度。每天打开先看“下一件”，再进完整工作台。",
    entry: MERIDIAN_BASE + "/",
    host: "ddl.aiforus.cv",
    summaryUrl: MERIDIAN_BASE + "/api/aiforus/summary",
    shortcuts: [
      { key: "meridian:todo", label: "刻线待办", meta: "每天打开先看下一件", url: MERIDIAN_BASE + "/?view=todo", accent: "var(--l1)", onAccent: "var(--on-l)" },
      { key: "meridian:cal", label: "流式日历", meta: "月 / 周 / 日安排", url: MERIDIAN_BASE + "/?view=cal", accent: "var(--l4)", onAccent: "var(--on-l4)" },
      { key: "meridian:plaza", label: "公共广场", meta: "全班公共 DDL 与进度", url: MERIDIAN_BASE + "/?view=plaza", accent: "var(--l2)", onAccent: "var(--on-l)" },
      { key: "meridian:new", label: "新建 DDL", meta: "记下一个截止线", url: MERIDIAN_BASE + "/?new=1", accent: "var(--l3)", onAccent: "var(--on-l)" },
    ],
  },
];

function moduleSecret(host: string): string | null {
  try {
    const map = JSON.parse(fs.readFileSync(MODULES_FILE, "utf8")) as Record<string, unknown>;
    const s = map[host];
    return typeof s === "string" && s.length >= 32 ? s : null;
  } catch {
    return null;
  }
}

// 主站服务端带当前登录用户的论坛 id 去问模块：“这个人最紧要的几件事是什么？”
// 用这个模块自己的 SSO 密钥签名；密钥只在服务端读，不进浏览器。
// 模块没响应 / 签名不对 / 用户还没进过模块 -> null，页面只显示普通入口，不阻塞。
export async function fetchWorkbenchSummary(
  mod: WorkbenchModule,
  user: SessionUser | null,
): Promise<WorkbenchSummary | null> {
  if (!user || !mod.summaryUrl) return null;
  const secret = moduleSecret(mod.host);
  if (!secret) return null;
  const ts = String(Math.floor(Date.now() / 1000));
  const sig = crypto.createHmac("sha256", secret).update(user.id + "\n" + ts).digest("hex");
  try {
    const res = await fetch(mod.summaryUrl, {
      headers: {
        Accept: "application/json",
        "X-Aiforus-User": String(user.id),
        "X-Aiforus-Timestamp": ts,
        "X-Aiforus-Signature": sig,
      },
      cache: "no-store",
      signal: AbortSignal.timeout(2500),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as Partial<WorkbenchSummary>;
    if (!data || !Array.isArray(data.items)) return null;
    return {
      app: typeof data.app === "string" ? data.app : mod.id,
      count: typeof data.count === "string" ? data.count : undefined,
      headline: typeof data.headline === "string" ? data.headline : undefined,
      items: data.items.filter((x): x is WorkbenchSummaryItem => !!x && typeof x.title === "string").slice(0, 3),
      more: typeof data.more === "string" ? data.more : undefined,
      generated_at: typeof data.generated_at === "string" ? data.generated_at : undefined,
    };
  } catch {
    return null;
  }
}
