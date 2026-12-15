import type { Line } from "@/lib/lines";

interface LineTagProps {
  line: Line;
  label?: string;
}

// 线路号牌：彩色圆点里写号码，后面跟分区名
export default function LineTag({ line, label }: LineTagProps) {
  return (
    <span className="line-tag">
      <span className="line-no" style={{ background: line.color, color: line.onColor }}>
        {line.no || "·"}
      </span>
      {label ?? line.short}
    </span>
  );
}
