"use client";

// 深浅色切换：记在 localStorage，首屏由 layout 里的内联脚本先设好，避免闪烁
export default function ThemeToggle() {
  const toggle = () => {
    const root = document.documentElement;
    const next = root.dataset.theme === "dark" ? "light" : "dark";
    root.dataset.theme = next;
    try {
      localStorage.setItem("ac-theme", next);
    } catch {
      /* 隐私模式下写不进去也没关系 */
    }
  };
  return (
    <button className="icon-btn" onClick={toggle} aria-label="切换深浅色">
      <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
        <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />
      </svg>
    </button>
  );
}
