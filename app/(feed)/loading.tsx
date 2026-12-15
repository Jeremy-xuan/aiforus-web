import Shell from "@/components/Shell";
import { FeedSkeleton } from "@/components/loaders";

// 信息流首字节要等会话和分类数据（约 1.6 秒），Suspense 包不到外壳：先给完整外壳和 D 逐站点亮，
// 跳转时顶栏、导航轨和页脚都不动。登录状态还不知道，登录入口先藏起来（loaders.css 的 .is-loading）。
export default function Loading() {
  return (
    <div className="is-loading" style={{ display: "contents" }}>
      <Shell user={null} unread={0} active="home">
        <div className="cols">
          <section className="col-main">
            <FeedSkeleton />
          </section>
        </div>
      </Shell>
    </div>
  );
}
