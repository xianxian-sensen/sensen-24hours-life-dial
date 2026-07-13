import { useMemo } from "react";
import { arcHours, computeHours, describeRingSector, formatDuration, polarToCartesian } from "@/lib/dial";
import type { ActivityConfig } from "@/types";

interface Props {
  activities: ActivityConfig[];
  boundaries: number[];
  cx: number;
  cy: number;
  rOuter: number;
  rInner: number;
  highlightedId: string | null;
}

/** 环形扇区 + 中央活动名与时长标签 */
export default function DialSectors({ activities, boundaries, cx, cy, rOuter, rInner, highlightedId }: Props) {
  const hours = useMemo(() => computeHours(boundaries, activities), [boundaries, activities]);
  const labelR = (rOuter + rInner) / 2;

  return (
    <g>
      <defs>
        {activities.map((act) => (
          <radialGradient key={act.id} id={`grad-${act.id}`} cx="50%" cy="50%" r="65%">
            <stop offset="0%" stopColor={act.color} stopOpacity="0.55" />
            <stop offset="70%" stopColor={act.color} stopOpacity="0.85" />
            <stop offset="100%" stopColor={act.color} stopOpacity="0.95" />
          </radialGradient>
        ))}
      </defs>

      {activities.map((act, i) => {
        const start = boundaries[i];
        const end = boundaries[(i + 1) % activities.length];
        const path = describeRingSector(cx, cy, rOuter, rInner, start, end);
        const isHi = highlightedId === act.id;
        const sweep = arcHours(start, end) / 24;
        const midHour = start + arcHours(start, end) / 2;
        const midAngle = (midHour / 24) * 360;
        const labelPos = polarToCartesian(cx, cy, labelR, midAngle);
        const rotation = midAngle;
        const flip = midAngle > 90 && midAngle < 270;
        const displayHours = hours[i];
        const tooNarrow = sweep < 0.04;

        return (
          <g key={act.id}>
            <path
              d={path}
              fill={`url(#grad-${act.id})`}
              stroke="rgba(7,13,38,0.55)"
              strokeWidth={1.2}
              style={{
                transition: "opacity 0.3s ease, filter 0.3s ease",
                opacity: highlightedId && !isHi ? 0.45 : 1,
                filter: isHi ? "brightness(1.15)" : "none",
              }}
            />
            {!tooNarrow && (
              <g
                transform={`translate(${labelPos.x} ${labelPos.y}) rotate(${flip ? rotation + 180 : rotation})`}
                style={{ pointerEvents: "none" }}
              >
                <text
                  textAnchor="middle"
                  dominantBaseline="middle"
                  y={-10}
                  className="fill-gold-100"
                  style={{
                    fontFamily: '"Cormorant Garamond", serif',
                    fontSize: 18,
                    fontWeight: 600,
                    letterSpacing: "0.05em",
                  }}
                >
                  {act.name}
                </text>
                <text
                  textAnchor="middle"
                  dominantBaseline="middle"
                  y={10}
                  className="fill-gold-50"
                  style={{
                    fontFamily: '"JetBrains Mono", monospace',
                    fontSize: 13,
                    letterSpacing: "0.04em",
                    opacity: 0.85,
                  }}
                >
                  {formatDuration(displayHours)}
                </text>
              </g>
            )}
          </g>
        );
      })}
    </g>
  );
}
