// 代码里跳转（router.push）前调用，让顶栏显示 B 面包屑变线路
export function hopStart(to: string): void {
  window.dispatchEvent(new CustomEvent("ac:hop-start", { detail: to }));
}
