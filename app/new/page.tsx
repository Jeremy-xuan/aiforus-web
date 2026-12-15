import { redirect } from "next/navigation";
import NewTopic from "@/components/NewTopic";
import Shell from "@/components/Shell";
import { categories, chrome } from "@/lib/data";

export const metadata = { title: "发布" };

export default async function NewPage({ searchParams }: { searchParams: Promise<{ category?: string }> }) {
  const { user, unread } = await chrome();
  if (!user) redirect("/login?back=/new");
  const { category } = await searchParams;
  const cats = await categories();
  const options = [...cats.values()]
    .filter((c) => c.permission === 1 && c.line.no > 0)
    .sort((a, b) => a.line.no - b.line.no)
    .map((c) => ({ id: c.id, name: c.name, no: c.line.no, color: c.line.color, template: c.topic_template || "" }));
  const pre = options.find((o) => String(o.id) === category || [...cats.values()].find((c) => c.id === o.id)?.slug === category);
  return (
    <Shell user={user} unread={unread} active="publish">
      <div className="cols">
        <section className="col-main">
          <h1 className="page-title">发布</h1>
          <NewTopic categories={options} defaultCategory={pre?.id ?? options.find((o) => o.no === 1)?.id ?? options[0]?.id} />
        </section>
      </div>
    </Shell>
  );
}
