import FeedPage from "@/components/FeedPage";

export default async function Page({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const { page } = await searchParams;
  return <FeedPage order="latest" page={Math.max(0, Number(page) || 0)} />;
}
