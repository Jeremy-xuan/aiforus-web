// 时间、数字等展示用的小工具（中文）
export function relTime(iso?: string) {
  if (!iso) return "";
  const d = new Date(iso);
  const s = (Date.now() - d.getTime()) / 1000;
  if (s < 60) return "刚刚";
  if (s < 3600) return `${Math.floor(s / 60)} 分钟前`;
  if (s < 86400) return `${Math.floor(s / 3600)} 小时前`;
  if (s < 86400 * 7) return `${Math.floor(s / 86400)} 天前`;
  return `${d.getMonth() + 1} 月 ${d.getDate()} 日`;
}

export function md(iso: string) {
  const d = new Date(iso);
  return `${d.getMonth() + 1} 月 ${d.getDate()} 日`;
}

// 信息流按"今天 / 本周 / 更早"分站（地铁线上的换乘站）
export function stationOf(iso: string) {
  const d = new Date(iso);
  const now = new Date();
  const startToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const dow = (now.getDay() + 6) % 7; // 周一 = 0
  const startWeek = startToday - dow * 86400000;
  const t = d.getTime();
  if (t >= startToday) return { key: "today", title: "今天", sub: md(now.toISOString()) };
  if (t >= startWeek) return { key: "week", title: "本周", sub: `${md(new Date(startWeek).toISOString())}起` };
  const startMonth = new Date(now.getFullYear(), now.getMonth(), 1).getTime();
  if (t >= startMonth) return { key: "month", title: "本月", sub: `${now.getMonth() + 1} 月` };
  return { key: "older", title: "更早", sub: "" };
}

export function readMinutes(words?: number) {
  if (!words) return 0;
  return Math.max(1, Math.round(words / 400));
}

// ---------- 阅读时间（按实际正文估算） ----------
// Discourse 的 word_count 对中文严重偏低（按空格分词），所以这里直接按渲染前的 cooked HTML 估算：
//   - 去掉 script/style 与标签后再解码实体（先删标签再解码，避免代码里的 &lt;div&gt; 被当成标签删掉）
//   - CJK 字符（中日韩统一表意文字、扩展 A、兼容表意文字、假名、谚文）按 400 字/分钟
//   - 西文/数字“词”按 220 词/分钟
//   - 分钟数 = ceil(cjk/400 + words/220)，最少 1 分钟；没有任何文字时返回 0
// 这是估算值，不区分精读/略读、图片、代码块。
const ENTITY_MAP: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
  hellip: "…",
  mdash: "—",
  ndash: "–",
  lsquo: "‘",
  rsquo: "’",
  ldquo: "“",
  rdquo: "”",
  middot: "·",
};

// 解码常见 HTML 实体与数字实体（十进制 &#123; / 十六进制 &#x1F600;）；未知实体原样保留。
export function decodeHtmlEntities(text: string) {
  return text.replace(/&(#x[0-9a-f]+|#\d+|[a-z][a-z0-9]+);/gi, (whole, entity: string) => {
    if (entity[0] === "#") {
      const hex = entity[1]?.toLowerCase() === "x";
      const code = Number.parseInt(hex ? entity.slice(2) : entity.slice(1), hex ? 16 : 10);
      if (Number.isFinite(code) && code > 0 && code <= 0x10ffff) return String.fromCodePoint(code);
      return whole;
    }
    return ENTITY_MAP[entity.toLowerCase()] ?? whole;
  });
}

const CJK_CHAR = /[\u3400-\u4DBF\u4E00-\u9FFF\uF900-\uFAFF\u3040-\u30FF\uAC00-\uD7AF]/g;
const LATIN_WORD = /[A-Za-z0-9]+(?:['’\-][A-Za-z0-9]+)*/g;

export function readMinutesFromHtml(...htmls: string[]): number {
  let cjk = 0;
  let words = 0;
  for (const html of htmls) {
    if (!html) continue;
    const text = decodeHtmlEntities(
      html
        .replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi, " ")
        .replace(/<[^>]*>/g, " "),
    )
      .replace(/\s+/g, " ")
      .trim();
    if (!text) continue;
    cjk += text.match(CJK_CHAR)?.length ?? 0;
    words += text.match(LATIN_WORD)?.length ?? 0;
  }
  if (cjk === 0 && words === 0) return 0;
  return Math.max(1, Math.ceil(cjk / 400 + words / 220));
}
