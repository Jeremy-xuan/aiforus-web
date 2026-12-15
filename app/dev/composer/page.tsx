import { notFound } from "next/navigation";
import Composer from "@/components/Composer";

// 只在本地开发时可见：不登录也能看编辑器的样子
export default function DevComposer() {
  if (process.env.NODE_ENV === "production") notFound();
  const cats = [
    { id: 1, name: "讨论", no: 1, color: "var(--l1)" },
    { id: 2, name: "教程与文章", no: 2, color: "var(--l2)" },
    { id: 3, name: "软件发布", no: 3, color: "var(--l3)", template: "源码仓库：https://github.com/\n\n（介绍一下这个软件，把安装包直接拖进来就行）\n" },
    { id: 4, name: "AI 工具", no: 4, color: "var(--l4)" },
    { id: 5, name: "公告", no: 5, color: "var(--l5)" },
  ];
  return (
    <main style={{ maxWidth: 900, margin: "40px auto", padding: 20, display: "flex", flexDirection: "column", gap: 24 }}>
      <Composer mode="topic" categories={cats} defaultCategory={1} initial={"## 标题\n\n**加粗** 和 `code`，@someone\n\n- 列表\n- [ ] 待办\n\n```python\nprint('hi')\n```\n\n| a | b |\n| --- | --- |\n| 1 | 2 |"} />
      <Composer mode="reply" compact topicId={1} />
    </main>
  );
}
