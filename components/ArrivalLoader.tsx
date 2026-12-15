"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { stationOf } from "@/lib/stations";
import { SiteLoader } from "./loaders";

// A 整站加载 · 五线汇合：只在"这次会话第一次打开网站"和"登录后跳回"时出现。
// 是否显示由 layout 里的内联脚本在首屏前决定（html[data-arrive="1"]）；
// 页面加载完（load 事件）就撤，最多 1.2 秒；CSS 里另有 8 秒兜底，JS 出错也不会一直盖着页面。
export default function ArrivalLoader() {
  const pathname = usePathname();
  const [gone, setGone] = useState(false);
  useEffect(() => {
    const end = () => setGone(true);
    if (document.readyState === "complete") end();
    else window.addEventListener("load", end, { once: true });
    const t = setTimeout(end, 1200);
    return () => { window.removeEventListener("load", end); clearTimeout(t); };
  }, []);
  if (gone) return null;
  return (
    <div className="arrive-only">
      <SiteLoader label={`列车进站中 · ${stationOf(pathname).name}`} />
    </div>
  );
}
