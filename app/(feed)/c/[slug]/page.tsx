import type { Metadata } from "next";
import FeedPage from "@/components/FeedPage";
import { lineBySlug } from "@/lib/lines";

type Params = Promise<{ slug: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug } = await params;
  return { title: lineBySlug(slug)?.name ?? "分区" };
}

export default async function CategoryPage({ params, searchParams }: { params: Params; searchParams: Promise<{ page?: string }> }) {
  const { slug } = await params;
  const { page } = await searchParams;
  return <FeedPage slug={slug} order="latest" page={Math.max(0, Number(page) || 0)} />;
}
