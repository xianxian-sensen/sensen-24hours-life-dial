import { formatClock, hourToAngle, polarToCartesian } from "@/lib/dial";

interface Props {
  cx: number;
  cy: number;
  rOuter: number;
  rInner: number;
  nowHour: number;
}

/** 当前时刻指针 + 中心装饰 */
export default function DialOverlay({ cx, cy, rOuter, rInner, nowHour }: Props) {
  const angle = hourToAngle(nowHour);
  const tip = polarToCartesian(cx, cy, rOuter - 4, angle);
  const tail = polarToCartesian(cx, cy, 18, angle + 180);

  return (
    <g style={{ pointerEvents: "none" }}>
      <line
        x1={tail.x}
        y1={tail.y}
        x2={tip.x}
        y2={tip.y}
        stroke="#E8C16A"
        strokeWidth={1.6}
        strokeLinecap="round"
        opacity={0.9}
        style={{ filter: "drop-shadow(0 0 4px rgba(232,193,106,0.7))" }}
      />
      <Star cx={tip.x} cy={tip.y} r={6} fill="#F4ECD8" stroke="#E8C16A" />

      <circle cx={cx} cy={cy} r={rInner - 8} fill="none" stroke="rgba(232,193,106,0.35)" strokeWidth={1} />
      <circle cx={cx} cy={cy} r={rInner - 16} fill="none" stroke="rgba(232,193,106,0.18)" strokeWidth={1} strokeDasharray="2 4" />

      <CompassRose cx={cx} cy={cy} r={rInner - 30} />

      <text
        x={cx}
        y={cy - 4}
        textAnchor="middle"
        dominantBaseline="middle"
        fill="#F4ECD8"
        style={{
          fontFamily: '"Cormorant Garamond", serif',
          fontSize: 38,
          fontWeight: 600,
          letterSpacing: "0.06em",
        }}
      >
        {formatClock(nowHour)}
      </text>
      <text
        x={cx}
        y={cy + 26}
        textAnchor="middle"
        dominantBaseline="middle"
        fill="#9AA3C7"
        style={{
          fontFamily: '"Cormorant Garamond", serif',
          fontStyle: "italic",
          fontSize: 14,
          letterSpacing: "0.18em",
        }}
      >
        HORA · NUNC
      </text>
    </g>
  );
}

function Star({ cx, cy, r, fill, stroke }: { cx: number; cy: number; r: number; fill: string; stroke: string }) {
  const pts: string[] = [];
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 - Math.PI / 2;
    const rr = i % 2 === 0 ? r : r * 0.4;
    pts.push(`${cx + Math.cos(a) * rr},${cy + Math.sin(a) * rr}`);
  }
  return <polygon points={pts.join(" ")} fill={fill} stroke={stroke} strokeWidth={1} />;
}

function CompassRose({ cx, cy, r }: { cx: number; cy: number; r: number }) {
  const long = r;
  const short = r * 0.32;
  const points = [
    [0, -long],
    [short, -short],
    [long, 0],
    [short, short],
    [0, long],
    [-short, short],
    [-long, 0],
    [-short, -short],
  ];
  const d = points.map(([x, y], i) => `${i === 0 ? "M" : "L"} ${cx + x} ${cy + y}`).join(" ") + " Z";
  return (
    <g opacity={0.5}>
      <path d={d} fill="none" stroke="rgba(232,193,106,0.5)" strokeWidth={1} />
      <line x1={cx - long} y1={cy} x2={cx + long} y2={cy} stroke="rgba(232,193,106,0.18)" strokeWidth={0.6} />
      <line x1={cx} y1={cy - long} x2={cx} y2={cy + long} stroke="rgba(232,193,106,0.18)" strokeWidth={0.6} />
    </g>
  );
}
