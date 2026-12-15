"use client";

import { useEffect, useRef, useState } from "react";
import { stationOf as nameOf } from "@/lib/stations";

// B 页面切换 · 面包屑变线路：点站内链接后，顶栏变成一段线路，车厢从当前页开到目的地。
// 页面到了（路径变化）就收起。只在跳转超过 150ms 时出现，快的跳转看不到它。
export default function NavHop() {
  const [hop, setHop] = useState<{ from: string; to: { name: string; color: string } } | null>(null);
  const [visible, setVisible] = useState(false);
  const pending = useRef(false);

  // 路径一变（新页面或信息流的加载外壳出现）PageReady 就发 ac:page-ready，B 收起；信息流接着由 D 骨架接力
  useEffect(() => {
    // 到站后多停 250ms，让"终点亮成线路色"能被看到
    let t: ReturnType<typeof setTimeout> | undefined;
    const done = () => { pending.current = false; clearTimeout(t); t = setTimeout(() => { setHop(null); setVisible(false); }, 250); };
    window.addEventListener("ac:page-ready", done);
    return () => { window.removeEventListener("ac:page-ready", done); clearTimeout(t); };
  }, []);
  useEffect(() => {
    if (!hop) return;
    const t = setTimeout(() => { setHop(null); setVisible(false); }, 5000); // 兜底：最多显示 5 秒
    return () => clearTimeout(t);
  }, [hop]);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const onClick = (e: MouseEvent) => {
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.("a");
      if (!a || a.target === "_blank" || a.hasAttribute("download")) return;
      const url = new URL(a.href, location.href);
      if (url.origin !== location.origin || url.pathname === location.pathname || url.pathname.startsWith("/api/")) return;
      if (/^\/(login|logout|sso_callback)/.test(url.pathname)) return;
      setHop({ from: nameOf(location.pathname).name, to: nameOf(url.pathname) });
      setVisible(false);
      pending.current = true;
      clearTimeout(timer);
      timer = setTimeout(() => { if (pending.current) setVisible(true); }, 150);
    };
    // 代码里的跳转（router.push）发 ac:hop-start 事件，detail 是目标路径
    const onStart = (e: Event) => {
      const to = String((e as CustomEvent<string>).detail ?? "/");
      setHop({ from: nameOf(location.pathname).name, to: nameOf(to) });
      setVisible(false);
      pending.current = true;
      clearTimeout(timer);
      timer = setTimeout(() => { if (pending.current) setVisible(true); }, 150);
    };
    document.addEventListener("click", onClick, true); // 捕获阶段：Next 的 <Link> 会在冒泡阶段 preventDefault
    window.addEventListener("ac:hop-start", onStart);
    return () => { document.removeEventListener("click", onClick, true); window.removeEventListener("ac:hop-start", onStart); clearTimeout(timer); };
  }, []);

  if (!hop || !visible) return null;
  return (
    <div className="ld-hop" role="status" aria-label={`从${hop.from}前往${hop.to.name}`}>
      <span className="ring" aria-hidden />
      <span className="ld-hop-from">{hop.from}</span>
      <span className="ld-hop-origin" aria-hidden />
      <span className="ld-hop-track" aria-hidden>
        <span className="ld-hop-fill" style={{ background: hop.to.color }} />
        <span className="ld-hop-train" style={{ boxShadow: `0 0 0 3px ${hop.to.color}` }} />
      </span>
      <span className="ld-hop-dest" aria-hidden style={{ color: hop.to.color }} />
      <span className="ld-hop-name">{hop.to.name}</span>
    </div>
  );
}
