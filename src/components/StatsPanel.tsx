import { useEffect, useMemo, useRef, useState } from "react";
import { getIcon } from "@/lib/icons";
import { computeHours, formatDuration } from "@/lib/dial";
import { useDialStore } from "@/store/useDialStore";
import type { ActivityConfig } from "@/types";

interface Props {
  activities: ActivityConfig[];
  boundaries: number[];
  highlightedId: string | null;
  onHighlight: (id: string | null) => void;
}

/** 实时统计：图标 + 可编辑时长 + 百分比 + 进度条 */
export default function StatsPanel({ activities, boundaries, highlightedId, onHighlight }: Props) {
  const hours = useMemo(() => computeHours(boundaries, activities), [boundaries, activities]);

  return (
    <div className="panel rounded-2xl p-4 sm:p-6">
      <header className="flex items-baseline justify-between mb-5">
        <div>
          <h2 className="font-display text-2xl text-gold-100 tracking-wide">活动配比</h2>
          <p className="text-xs text-muted font-mono mt-0.5 tracking-widest uppercase">
            {activities.length} Activities · Hora
          </p>
        </div>
        <span className="text-xs text-muted font-mono">∑ 24h</span>
      </header>

      <ul className="space-y-2">
        {activities.map((act, i) => {
          const h = hours[i];
          const percent = Math.round((h / 24) * 100);
          const Icon = getIcon(act.icon);
          const isHi = highlightedId === act.id;
          const [lo, hi] = act.ideal;
          const inRange = h >= lo && h <= hi;
          return (
            <li
              key={act.id}
              onPointerEnter={() => onHighlight(act.id)}
              onPointerLeave={() => onHighlight(null)}
              className="group relative rounded-xl px-3 py-3 transition-all duration-300"
              style={{
                background: isHi
                  ? `linear-gradient(90deg, ${act.color}22, transparent 80%)`
                  : "transparent",
                border: `1px solid ${isHi ? act.color + "55" : "transparent"}`,
              }}
            >
              <div className="flex items-center gap-3">
                <span
                  className="flex h-9 w-9 items-center justify-center rounded-lg shrink-0"
                  style={{ background: act.color + "22", border: `1px solid ${act.color}66` }}
                >
                  <Icon size={16} color={act.color} strokeWidth={1.6} />
                </span>
                <div className="flex-1 min-w-0">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="font-serif text-base text-ink">{act.name}</span>
                    <span className="font-mono text-xs text-muted">{act.enName}</span>
                  </div>
                  <div className="mt-1 flex items-baseline gap-2">
                    <HoursInput activity={act} hours={h} />
                    <span className="font-mono text-xs text-muted tabular-nums">{percent}%</span>
                    {!inRange && (
                      <span className="font-mono text-[10px] text-activity-play tabular-nums">
                        ⚠ {h < lo ? "偏少" : "偏多"}
                      </span>
                    )}
                  </div>
                  <div className="mt-1.5 h-1 rounded-full bg-midnight-900/60 overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${percent}%`,
                        background: `linear-gradient(90deg, ${act.color}aa, ${act.color})`,
                        boxShadow: `0 0 8px ${act.color}88`,
                      }}
                    />
                  </div>
                </div>
              </div>
            </li>
          );
        })}
      </ul>

      <p className="mt-4 text-[11px] text-muted/80 font-serif italic leading-relaxed">
        拖动拨盘金点或直接输入数字均可分配时辰；最小粒度一刻钟。
      </p>
    </div>
  );
}

/** 可编辑时长输入框 */
function HoursInput({ activity, hours }: { activity: ActivityConfig; hours: number }) {
  const setActivityHours = useDialStore((s) => s.setActivityHours);
  const [value, setValue] = useState(String(formatInputValue(hours)));
  const [editing, setEditing] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!editing) {
      setValue(String(formatInputValue(hours)));
    }
  }, [hours, editing]);

  function commit() {
    const n = parseFloat(value);
    if (!isNaN(n) && n >= 0 && n <= 24) {
      const clamped = Math.min(23.75, Math.max(0, n));
      setActivityHours(activity.id, clamped);
    }
    setEditing(false);
  }

  function cancel() {
    setValue(String(formatInputValue(hours)));
    setEditing(false);
    inputRef.current?.blur();
  }

  return (
    <span className="inline-flex items-baseline gap-0.5">
      <input
        ref={inputRef}
        type="number"
        inputMode="decimal"
        step={0.25}
        min={0}
        max={23.75}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onFocus={() => setEditing(true)}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            (e.target as HTMLInputElement).blur();
          } else if (e.key === "Escape") {
            e.preventDefault();
            cancel();
          }
        }}
        className="w-14 sm:w-16 bg-transparent font-mono text-base sm:text-lg text-gold-100 tabular-nums text-right outline-none border-b border-transparent focus:border-gold-300/60 focus:bg-midnight-900/40 rounded-sm px-1 transition-colors [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
        aria-label={`${activity.name}时长（小时）`}
      />
      <span className="font-mono text-xs text-muted">h</span>
      <span className="font-mono text-[10px] text-muted/60 ml-1 hidden group-hover:inline">
        = {formatDuration(hours)}
      </span>
    </span>
  );
}

function formatInputValue(hours: number): string {
  const rounded = Math.round(hours * 100) / 100;
  if (Number.isInteger(rounded)) return String(rounded);
  return rounded.toFixed(2);
}
