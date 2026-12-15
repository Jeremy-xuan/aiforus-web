import { notFound } from "next/navigation";
import { Denoise, FeedSkeleton, SiteLoader } from "@/components/loaders";

// 只在本地开发时可见：四个加载动画并排看
export default async function DevLoaders({ searchParams }: { searchParams: Promise<{ a?: string }> }) {
  if (process.env.NODE_ENV === "production") notFound();
  const { a } = await searchParams;
  if (a) return <SiteLoader now />;
  return (
    <main style={{ maxWidth: 900, margin: "40px auto", padding: 20, display: "flex", flexDirection: "column", gap: 32 }}>
      <h2>B 页面切换：点击下面的链接</h2>
      <p><a className="btn" href="/c/jiaocheng">去 2 号线 教程</a> <a className="btn" href="/tools">去 AI 工具</a></p>
      <h2>C 去噪成环</h2>
      <div style={{ display: "flex", gap: 32, alignItems: "center" }}><Denoise size={160} label="AI 工具运行中" /><Denoise size={40} /><Denoise size={18} /></div>
      <h2>D 逐站点亮</h2>
      <FeedSkeleton color="var(--l2)" />
    </main>
  );
}
