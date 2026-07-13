import { useRef } from "react";
import { useDialStore } from "@/store/useDialStore";
import { angleToHour, formatClock, hourToAngle, pointToAngle, polarToCartesian } from "@/lib/dial";

interface Props {
  boundaries: number[];
  cx: number;
  cy: number;
  rOuter: number;
  rInner: number;
}

/** 可拖拽的边界节点（金色圆点）
 *  使用 window 级 pointer 监听 + ref 跟踪拖拽状态。
 */
export default function DialHandles({ boundaries, cx, cy, rOuter, rInner }: Props) {
  const setBoundary = useDialStore((s) => s.setBoundary);
  const setDragging = useDialStore((s) => s.setDragging);
  const draggingIndex = useDialStore((s) => s.draggingIndex);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const draggingRef = useRef<number | null>(null);

  const handleR = (rOuter + rInner) / 2;

  function onPointerDown(e: React.PointerEvent, index: number) {
    e.preventDefault();
    e.stopPropagation();
    draggingRef.current = index;
    setDragging(index);

    const svg = e.currentTarget.closest("svg") as SVGSVGElement | null;
    if (!svg) return;
    svgRef.current = svg;

    const onMove = (ev: PointerEvent) => {
      const idx = draggingRef.current;
      if (idx === null || !svgRef.current) return;
      const rect = svgRef.current.getBoundingClientRect();
      const angle = pointToAngle(ev.clientX, ev.clientY, rect, cx, cy);
      const hour = angleToHour(angle);
      setBoundary(idx, hour);
    };

    const onUp = () => {
      draggingRef.current = null;
      setDragging(null);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
    };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
  }

  return (
    <g>
      {boundaries.map((b, i) => {
        const angle = hourToAngle(b);
        const pos = polarToCartesian(cx, cy, handleR, angle);
        const isActive = draggingIndex === i;
        const radius = isActive ? 12 : 9;

        return (
          <g key={`handle-${i}`}>
            <circle
              cx={pos.x}
              cy={pos.y}
              r={32}
              fill="transparent"
              style={{ cursor: "grab", touchAction: "none", pointerEvents: "all" }}
              onPointerDown={(e) => onPointerDown(e, i)}
            />
            {isActive && (
              <circle
                cx={pos.x}
                cy={pos.y}
                r={radius}
                fill="none"
                stroke="#E8C16A"
                strokeWidth={1.5}
                style={{ transformOrigin: `${pos.x}px ${pos.y}px` }}
                className="animate-pulse-ring"
              />
            )}
            <circle
              cx={pos.x}
              cy={pos.y}
              r={radius}
              fill="#0B1437"
              stroke="#E8C16A"
              strokeWidth={2.5}
              style={{
                filter: isActive
                  ? "drop-shadow(0 0 12px rgba(232,193,106,0.85))"
                  : "drop-shadow(0 0 6px rgba(232,193,106,0.45))",
                transition: "filter 0.15s ease",
                pointerEvents: "none",
              }}
            />
            <circle cx={pos.x} cy={pos.y} r={2.5} fill="#E8C16A" style={{ pointerEvents: "none" }} />
            <g style={{ pointerEvents: "none" }}>
              <rect
                x={pos.x - 28}
                y={pos.y - 38}
                width={56}
                height={20}
                rx={3}
                fill="#0B1437"
                stroke="rgba(232,193,106,0.5)"
                strokeWidth={1}
                opacity={isActive ? 1 : 0}
                style={{ transition: "opacity 0.15s ease" }}
              />
              <text
                x={pos.x}
                y={pos.y - 24}
                textAnchor="middle"
                dominantBaseline="middle"
                fill="#F4ECD8"
                style={{
                  fontFamily: '"JetBrains Mono", monospace',
                  fontSize: 12,
                  opacity: isActive ? 1 : 0,
                  transition: "opacity 0.15s ease",
                }}
              >
                {formatClock(b)}
              </text>
            </g>
          </g>
        );
      })}
    </g>
  );
}
