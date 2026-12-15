import FeedPage from "@/components/FeedPage";

export default async function CategoryTop({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ page?: string }> }) {
  const { slug } = await params;
  const { page } = await searchParams;
  return <FeedPage slug={slug} order="top" page={Math.max(0, Number(page) || 0)} />;
}
