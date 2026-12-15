import FeedPage from "@/components/FeedPage";
export const metadata = { title: "热门" };

export default async function Page({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const { page } = await searchParams;
  return <FeedPage order="top" page={Math.max(0, Number(page) || 0)} />;
}
