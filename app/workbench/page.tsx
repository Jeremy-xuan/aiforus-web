import type { CSSProperties } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import Shell from "@/components/Shell";
import TrackedLink from "@/components/TrackedLink";
import { chrome } from "@/lib/data";
import type { SessionUser } from "@/lib/session";
import { WORKBENCH_MODULES, fetchWorkbenchSummary, type WorkbenchModule, type WorkbenchSummary } from "@/lib/workbench";
import "./workbench.css";

export const metadata: Metadata = { title: "工作台" };

function SummaryPanel({ user, summary }: { user: SessionUser | null; summary: WorkbenchSummary | null }) {
  if (!user) {
    return (
      <div className="wb-summary wb-summary-locked">
        <span className="wb-lock" aria-hidden>○</span>
        <span>用社团账号登录后，查看你的下一件</span>
      </div>
    );
  }
  if (!summary) {
    return (
      <div className="wb-summary">
        <p className="wb-summary-muted">暂时拿不到你的摘要。直接进入模块就行，入口不受影响。</p>
      </div>
    );
  }
  const first = summary.items[0];
  if (!first) {
    return (
      <div className="wb-summary">
        <div className="wb-summary-top">
          <span className="wb-summary-kicker">我的摘要</span>
          <span className="wb-summary-count">{summary.count || "0 件待办"}</span>
        </div>
        <p className="wb-summary-muted">现在没有待办，或者你还没在模块里登记。</p>
        {summary.more && <div className="wb-summary-more">{summary.more}</div>}
      </div>
    );
  }
  return (
    <div className="wb-summary">
      <div className="wb-summary-top">
        <span className="wb-summary-kicker">我的摘要</span>
        <span className="wb-summary-count">{summary.count}</span>
      </div>
      <div className="wb-summary-headline">{summary.headline || "下一件截止"}</div>
      <div className="wb-summary-title">{first.title}</div>
      <div className="wb-summary-due">
        {first.meta && <span>{first.meta}</span>}
        {first.due && <span>{first.due}</span>}
        {first.remaining && <span className={first.overdue ? "wb-remain is-overdue" : "wb-remain"}>{first.remaining}</span>}
      </div>
      {summary.more && <div className="wb-summary-more">{summary.more}</div>}
    </div>
  );
}

function ModuleCard({ mod, user, summary }: { mod: WorkbenchModule; user: SessionUser | null; summary: WorkbenchSummary | null }) {
  const loginHref = "/login?back=/workbench";
  const primaryHref = user ? mod.entry : loginHref;
  const primaryLabel = user ? "进入 " + mod.name + " →" : "登录后进入 " + mod.name + " →";
  const style = { "--wb-accent": mod.lineColor, "--wb-on-accent": mod.onColor } as CSSProperties;
  return (
    <article className="wb-card" style={style}>
      <div className="wb-card-main">
        <div className="wb-card-top">
          <span className="wb-line-no">{mod.line}</span>
          <span className="wb-kind">{mod.kind}</span>
          <span className="wb-status">{mod.status}</span>
        </div>
        <h2 className="wb-name">{mod.name}</h2>
        <p className="wb-desc">{mod.description}</p>
        <div className="wb-actions">
          <TrackedLink
            href={primaryHref}
            userId={user?.id ?? null}
            entry={{ key: mod.id + ":home", label: mod.name, module: mod.name, meta: "模块首页", accent: mod.lineColor, onAccent: mod.onColor }}
            className="wb-btn"
          >
            {primaryLabel}
          </TrackedLink>
          <span className="wb-btn-note">{mod.line} 号线 · 自己的独立页面 · 不嵌入 iframe</span>
        </div>
        {mod.shortcuts.length > 0 && (
          <div className="wb-quick-grid" aria-label={mod.name + " 快速入口"}>
            {mod.shortcuts.map((sc) => (
              <TrackedLink
                key={sc.key}
                href={user ? sc.url : loginHref}
                userId={user?.id ?? null}
                entry={{ key: sc.key, label: sc.label, module: mod.name, meta: sc.meta, accent: sc.accent, onAccent: sc.onAccent }}
                className="wb-quick"
                style={{ "--wb-accent": sc.accent, "--wb-on-accent": sc.onAccent } as CSSProperties}
              >
                <span className="wb-quick-label">{sc.label}</span>
                <span className="wb-quick-meta">{sc.meta}</span>
              </TrackedLink>
            ))}
          </div>
        )}
      </div>
      <SummaryPanel user={user} summary={summary} />
    </article>
  );
}

export default async function WorkbenchPage() {
  const { user, unread } = await chrome();
  const modules = await Promise.all(
    WORKBENCH_MODULES.map(async (mod) => ({ mod, summary: await fetchWorkbenchSummary(mod, user) })),
  );
  return (
    <Shell user={user} unread={unread} active="workbench">
      <div className="cols">
        <section className="col-main wb-main" aria-label="工作台">
          <div className="wb-eyebrow"><span className="wb-eyebrow-no">5</span> AI 社团 · 大模块</div>
          <div className="wb-head-row">
            <h1 className="page-title wb-title">工作台</h1>
            <span className="wb-sub">社团的几个大模块，每个都是一个完整的工作现场。</span>
          </div>
          <div className="wb-metro" aria-hidden="true">
            <span /><span /><span /><span /><span />
          </div>
          <div className="wb-list">
            {modules.map(({ mod, summary }) => (
              <ModuleCard key={mod.id} mod={mod} user={user} summary={summary} />
            ))}
          </div>
          <div className="wb-footnote">
            <span>单点小工具不走这里——它们仍在 <Link href="/tools">工具</Link> 目录里，套共用样式，随用随走。</span>
          </div>
        </section>

        <aside className="col-side" aria-label="工作台说明">
          <div className="panel wb-panel">
            <h3>工作台是什么</h3>
            <p className="wb-panel-text">每个模块都是一个完整的页面，有自己的导航和设计。工作台只负责入口和你在首页看到的“最近使用”。</p>
            <ol className="wb-steps">
              <li><b>卡片由主站画。</b>模块只提供只读摘要，最多 3 条。</li>
              <li><b>点进去是模块自己的页面。</b>不嵌 iframe，也不多一层顶栏。</li>
              <li><b>回首页：</b>点左上角 AI 社团 图标。</li>
            </ol>
          </div>
          <div className="panel wb-panel">
            <h3>最近使用记在哪</h3>
            <p className="wb-panel-text">只记在这个浏览器里，并按账号分开；换设备不会同步。登录后，你点开的模块页面会出现在首页的「最近使用」。</p>
            <Link href="/" className="wb-panel-link">回首页看看 →</Link>
          </div>
        </aside>
      </div>
    </Shell>
  );
}
