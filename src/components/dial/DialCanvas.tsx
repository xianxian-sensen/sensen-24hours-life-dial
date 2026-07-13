import { useState } from "react";
import DialTicks from "./DialTicks";
import DialSectors from "./DialSectors";
import DialHandles from "./DialHandles";
import DialOverlay from "./DialOverlay";
import { useNow } from "@/hooks/useNow";
import { describeRingSector } from "@/lib/dial";
import type { ActivityConfig } from "@/types";

interface Props {
  activities: ActivityConfig[];
  boundaries: number[];
  highlightedId: string | null;
}

const SIZE = 600;
const CX = 300;
const CY = 300;
const R_OUTER = 285;
const R_TICK_OUTER = 280;
const R_TICK_INNER = 258;
const R_LABEL = 246;
const R_SECTOR_OUTER = 235;
const R_SECTOR_INNER = 145;

/** 整个拨盘 SVG */
export default function DialCanvas({ activities, boundaries, highlightedId }: Props) {
  const nowHour = useNow();
  const [hoverId, setHoverId] = useState<string | null>(null);
  const activeHighlight = hoverId ?? highlightedId;

  return (
    <svg
      viewBox={`0 0 ${SIZE} ${SIZE}`}
      className="w-full h-full"
      style={{ display: "block", touchAction: "none" }}
    >
      <defs>
        <radialGradient id="dial-bg" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#15224A" stopOpacity="0.95" />
          <stop offset="70%" stopColor="#0B1437" stopOpacity="0.95" />
          <stop offset="100%" stopColor="#070D26" stopOpacity="0.95" />
        </radialGradient>
      </defs>

      <circle cx={CX} cy={CY} r={R_OUTER + 6} fill="url(#dial-bg)" />

      <DialSectors
        activities={activities}
        boundaries={boundaries}
        cx={CX}
        cy={CY}
        rOuter={R_SECTOR_OUTER}
        rInner={R_SECTOR_INNER}
        highlightedId={activeHighlight}
      />

      <SectorHoverLayer
        activities={activities}
        boundaries={boundaries}
        onHover={setHoverId}
        onLeave={() => setHoverId(null)}
      />

      <DialTicks
        cx={CX}
        cy={CY}
        rOuter={R_OUTER}
        rTickOuter={R_TICK_OUTER}
        rTickInner={R_TICK_INNER}
        rLabel={R_LABEL}
      />

      <DialOverlay
        cx={CX}
        cy={CY}
        rOuter={R_SECTOR_OUTER}
        rInner={R_SECTOR_INNER}
        nowHour={nowHour}
      />

      <DialHandles
        boundaries={boundaries}
        cx={CX}
        cy={CY}
        rOuter={R_SECTOR_OUTER}
        rInner={R_SECTOR_INNER}
      />
    </svg>
  );
}

function SectorHoverLayer({
  activities,
  boundaries,
  onHover,
  onLeave,
}: {
  activities: ActivityConfig[];
  boundaries: number[];
  onHover: (id: string) => void;
  onLeave: () => void;
}) {
  return (
    <g>
      {activities.map((act, i) => {
        const start = boundaries[i];
        const end = boundaries[(i + 1) % activities.length];
        const path = describeRingSector(CX, CY, R_SECTOR_OUTER, R_SECTOR_INNER, start, end);
        return (
          <path
            key={`hover-${act.id}`}
            d={path}
            fill="transparent"
            style={{ cursor: "default", pointerEvents: "all" }}
            onPointerEnter={() => onHover(act.id)}
            onPointerLeave={onLeave}
          />
        );
      })}
    </g>
  );
}
