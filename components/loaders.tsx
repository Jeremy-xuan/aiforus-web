// 四个加载动画的组件（样式在 app/loaders.css）
import type { CSSProperties } from "react";

// A 整站加载 · 五线汇合：五条线依次开进换乘站圆环，圆环弹一下放出波纹。
// 默认 400ms 后才出现，内容很快到达时不会一闪而过；now=true 时立即显示（比如登录成功后的跳转）。
export function SiteLoader({ label = "列车进站中", now = false }: { label?: string; now?: boolean }) {
  return (
    <div className={`ld-site${now ? " now" : ""}`} role="status" aria-label="正在加载 AI 社团">
      <svg viewBox="0 0 1000 400" aria-hidden>
        <path className="ld-line ld-line--1" pathLength={1} d="M 40 60 H 360 L 500 200" style={{ stroke: "var(--l1)" }} />
        <path className="ld-line ld-line--2" pathLength={1} d="M 40 200 H 500" style={{ stroke: "var(--l2)" }} />
        <path className="ld-line ld-line--3" pathLength={1} d="M 120 360 H 340 L 500 200" style={{ stroke: "var(--l3)" }} />
        <path className="ld-line ld-line--4" pathLength={1} d="M 960 320 H 620 L 500 200" style={{ stroke: "var(--l4)" }} />
        <path className="ld-line ld-line--5" pathLength={1} d="M 860 40 H 640 L 500 200" style={{ stroke: "var(--l5)" }} />
        {[[200, 60], [250, 200], [230, 360], [800, 320], [760, 40]].map(([cx, cy]) => (
          <circle key={`${cx}-${cy}`} className="ld-stop" cx={cx} cy={cy} r={9} />
        ))}
        <circle className="ld-wave" cx={500} cy={200} r={30} />
        <circle className="ld-ring" cx={500} cy={200} r={30} style={{ fill: "var(--sign)", stroke: "#FFFFFF", strokeWidth: 11 }} />
      </svg>
      <div className="ld-word">
        <b>AI 社团</b>
        <span>{label}</span>
      </div>
    </div>
  );
}

// C AI 在干活 · 去噪成环：一团散点聚拢成社团圆环再散开。size 越小点越少，24px 以下不带背景噪点。
// 点的初始偏移用固定的伪随机数生成，服务端和浏览器渲染结果一致。
function rand(seed: number) {
  const x = Math.sin(seed * 9301 + 49297) * 233280;
  return x - Math.floor(x);
}

export function Denoise({ size = 160, label, tone = "ink" }: { size?: number; label?: string; tone?: "ink" | "current" }) {
  const n = size >= 120 ? 24 : size >= 40 ? 12 : 8;
  const dot = Math.max(3, Math.round(size / 16));
  const r = size * 0.36;
  const c = size / 2;
  const noise = size >= 24 ? Math.round(n * 0.66) : 0;
  const dots = Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2 - Math.PI / 2;
    const x = c + r * Math.cos(a) - dot / 2;
    const y = c + r * Math.sin(a) - dot / 2;
    const dx = (rand(i + 1) - 0.5) * size * 1.1;
    const dy = (rand(i + 101) - 0.5) * size * 1.1;
    const style: CSSProperties = {
      left: x, top: y, width: dot, height: dot,
      background: i % 6 === 0 ? "var(--l4)" : tone === "current" ? "currentColor" : "var(--ink)",
      transform: `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px)`,
      animationDelay: `${(rand(i + 7) * 0.3).toFixed(2)}s`,
    };
    return <span key={i} className="ld-dot" style={style} />;
  });
  const specks = Array.from({ length: noise }, (_, i) => (
    <span key={`n${i}`} className="ld-noise" style={{
      left: rand(i + 301) * (size - 6), top: rand(i + 401) * (size - 6), width: Math.max(2, dot * 0.6), height: Math.max(2, dot * 0.6),
      animationDelay: `${(rand(i + 501) * 0.35).toFixed(2)}s`,
    }} />
  ));
  return (
    <span className="ld-denoise" style={{ width: size, height: size }} role={label ? "status" : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      {specks}
      {dots}
    </span>
  );
}

// D 信息流 · 逐站点亮：线路向下延伸，站点依次亮起，灰条先占住卡片位置。
export function FeedSkeleton({ color = "var(--ink)", count = 6 }: { color?: string; count?: number }) {
  const widths = [[30, 85, 60], [24, 72, 66], [34, 80, 52]];
  return (
    <div className="ld-feed" aria-busy="true" aria-label="帖子加载中" style={{ color }}>
      <span className="ld-track-draw" aria-hidden style={{ background: color }} />
      {Array.from({ length: count }, (_, i) => (
        <div className="ld-feed-item" key={i}>
          <span className={`ld-st${i ? ` ld-st--${(i % 3) + 1}` : ""}`} aria-hidden />
          <div className="ld-card">
            {widths[i % 3].map((w, j) => <span key={j} className="skeleton" style={{ width: `${w}%`, height: j === 1 ? 18 : 12 }} />)}
          </div>
        </div>
      ))}
    </div>
  );
}
