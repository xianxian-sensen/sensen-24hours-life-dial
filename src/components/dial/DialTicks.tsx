import { hourToAngle, polarToCartesian } from "@/lib/dial";

interface Props {
  cx: number;
  cy: number;
  rOuter: number;
  rTickOuter: number;
  rTickInner: number;
  rLabel: number;
}

const ROMAN: Record<number, string> = {
  0: "XII",
  6: "VI",
  12: "XII",
  18: "VI",
};

const ARABIC: Record<number, string> = {
  0: "0",
  3: "3",
  6: "6",
  9: "9",
  12: "12",
  15: "15",
  18: "18",
  21: "21",
};

/** 外圈刻度（24 小时）+ 主刻度数字 */
export default function DialTicks({ cx, cy, rOuter, rTickOuter, rTickInner, rLabel }: Props) {
  const ticks = [];
  for (let h = 0; h < 24; h++) {
    const angle = hourToAngle(h);
    const isMajor = h % 6 === 0;
    const isMid = h % 3 === 0;
    const p1 = polarToCartesian(cx, cy, rTickOuter, angle);
    const p2 = polarToCartesian(
      cx,
      cy,
      isMajor ? rTickInner - 8 : isMid ? rTickInner - 2 : rTickInner + 4,
      angle,
    );
    ticks.push(
      <line
        key={`tick-${h}`}
        x1={p1.x}
        y1={p1.y}
        x2={p2.x}
        y2={p2.y}
        stroke={isMajor ? "#E8C16A" : "rgba(232,193,106,0.45)"}
        strokeWidth={isMajor ? 2 : isMid ? 1.2 : 0.8}
        strokeLinecap="round"
      />,
    );
  }

  // 主刻度（每 3 小时）显示数字；0/12 显示罗马数字以呼应罗盘感
  const labels = [];
  const labelHours = [0, 3, 6, 9, 12, 15, 18, 21];
  for (const h of labelHours) {
    const angle = hourToAngle(h);
    const pos = polarToCartesian(cx, cy, rLabel, angle);
    const isCardinal = h % 6 === 0;
    const text = isCardinal ? ROMAN[h] ?? ARABIC[h] : ARABIC[h];
    labels.push(
      <text
        key={`label-${h}`}
        x={pos.x}
        y={pos.y}
        textAnchor="middle"
        dominantBaseline="middle"
        fill={isCardinal ? "#F4ECD8" : "rgba(244,236,216,0.65)"}
        style={{
          fontFamily: isCardinal
            ? '"Cormorant Garamond", serif'
            : '"JetBrains Mono", monospace',
          fontSize: isCardinal ? 20 : 13,
          fontWeight: isCardinal ? 600 : 400,
          letterSpacing: isCardinal ? "0.08em" : "0.02em",
        }}
      >
        {text}
      </text>,
    );
  }

  // 外圈双环装饰
  const ring1 = (
    <circle cx={cx} cy={cy} r={rOuter} fill="none" stroke="rgba(232,193,106,0.55)" strokeWidth={1.2} />
  );
  const ring2 = (
    <circle
      cx={cx}
      cy={cy}
      r={rOuter - 6}
      fill="none"
      stroke="rgba(232,193,106,0.18)"
      strokeWidth={0.8}
      strokeDasharray="1 3"
    />
  );

  return (
    <g style={{ pointerEvents: "none" }}>
      {ring1}
      {ring2}
      {ticks}
      {labels}
    </g>
  );
}
