import { useEffect, useRef } from "react";
import { onTravel } from "./travel";

const STOPS = [
  { id: "top", x: 24, r: 3, color: "#f3eee6" },
  { id: "about", x: 34, r: 6, color: "#4f9dff" },
  { id: "projects", x: 14, r: 4.5, color: "#c9ccd6" },
  { id: "tools", x: 34, r: 5, color: "#e2793f" },
  { id: "contact", x: 18, r: 5.5, color: "#e9cf98" },
];
const GAP = 62;
const TOP = 16;
const y = (i: number) => TOP + i * GAP;
const PATH = STOPS.slice(1).reduce(
  (d, s, i) => `${d}C${STOPS[i].x} ${y(i) + GAP / 2} ${s.x} ${y(i) + GAP / 2} ${s.x} ${y(i + 1)}`,
  `M${STOPS[0].x} ${y(0)}`,
);

/**
 * Bản đồ đường bay ở mép phải, chỉ có trên màn hình rộng.
 * Lặp lại menu chính nên ẩn với trình đọc màn hình và phím Tab.
 */
export default function RouteMap({ names }: { names: string[] }) {
  const path = useRef<SVGPathElement>(null);
  const done = useRef<SVGPathElement>(null);
  const ship = useRef<SVGGElement>(null);
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const line = path.current!;
    const total = line.getTotalLength();
    // Đường luôn đi xuống nên tra được độ dài theo chiều cao
    const lengthAt = (height: number) => {
      let low = 0;
      let high = total;
      for (let n = 0; n < 14; n++) {
        const middle = (low + high) / 2;
        if (line.getPointAtLength(middle).y < height) low = middle;
        else high = middle;
      }
      return low;
    };
    return onTravel((t) => {
      // Ở màn mở đầu chỗ này là đồ vật trôi, tàu cất cánh rồi bản đồ mới hiện
      root.current!.classList.toggle("is-shown", t > 0.25);
      const at = lengthAt(y(t));
      const p = line.getPointAtLength(at);
      const from = line.getPointAtLength(Math.max(0, at - 1));
      const to = line.getPointAtLength(Math.min(total, at + 1));
      const angle = (Math.atan2(to.y - from.y, to.x - from.x) * 180) / Math.PI;
      ship.current!.setAttribute("transform", `translate(${p.x} ${p.y}) rotate(${angle})`);
      done.current!.style.strokeDasharray = `${at} ${total}`;
    });
  }, []);

  return (
    <div ref={root} className="route" aria-hidden="true">
      <svg viewBox={`0 0 48 ${y(STOPS.length - 1) + TOP}`} width="48" height={y(STOPS.length - 1) + TOP} fill="none">
        <path ref={path} d={PATH} className="route-line" />
        <path ref={done} d={PATH} className="route-done" />
        {STOPS.map((s, i) => (
          <circle key={s.id} cx={s.x} cy={y(i)} r={s.r} fill={s.color} />
        ))}
        <ellipse
          cx={STOPS[4].x}
          cy={y(4)}
          rx="10"
          ry="2.6"
          stroke="#e9cf98"
          strokeWidth="1.4"
          transform={`rotate(20 ${STOPS[4].x} ${y(4)})`}
        />
        <g ref={ship} className="route-ship">
          <path d="M9 0L-6 5.5L-3.4 0L-6 -5.5Z" />
        </g>
      </svg>
      {STOPS.map((s, i) => (
        <a key={s.id} href={`#${s.id}`} tabIndex={-1} style={{ top: y(i) }}>
          <span>{names[i]}</span>
        </a>
      ))}
    </div>
  );
}
