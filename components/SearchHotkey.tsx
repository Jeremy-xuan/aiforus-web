"use client";

import { useEffect } from "react";

// Ctrl/⌘ + K 或 / 聚焦顶栏搜索框；手机上没有搜索框时跳到搜索页
export default function SearchHotkey() {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const typing = e.target instanceof HTMLElement && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName);
      if (((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") || (e.key === "/" && !typing)) {
        e.preventDefault();
        const box = document.getElementById("site-search") as HTMLInputElement | null;
        if (box && box.offsetParent !== null) { box.focus(); box.select(); }
        else window.location.href = "/search";
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  return null;
}
