"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

// 页面内容到了：通知顶栏的线路动画（NavHop）收起
export default function PageReady() {
  const pathname = usePathname();
  useEffect(() => {
    window.dispatchEvent(new Event("ac:page-ready"));
  }, [pathname]);
  return null;
}
