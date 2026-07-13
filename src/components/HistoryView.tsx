import { useMemo } from "react";
import { useDialStore, clearHistory } from "@/store/useDialStore";
import { computeHours, formatClock } from "@/lib/dial";
import { lastNDays, dateOffset } from "@/lib/history";
import { getIcon } from "@/lib/icons";
import type { DailySnapshot } from "@/types";

const WEEKDAYS = ["日", "一", "二", "三", "四", "五", "六"];

/** 历程视图：周折线图 + 月热力图 + 快照列表 */
export default function HistoryView() {
  const history = useDialStore((s) => s.history);
  const activities = useDialStore((s) => s.activities);

  const byDate = useMemo(() => {
    const m = new Map<string, DailySnapshot>();
    for (const s of history) m.set(s.date, s);
    return m;
  }, [history]);

  return (
    <div className="space-y-6">
      {history.length === 0 ? (
        <div className="panel rounded-2xl p-10 text-center">
          <p className="font-display text-xl text-gold-100 mb-2">尚无历程</p>
          <p className="text-sm text-muted font-serif leading-relaxed">
            点击「生成日复盘」后，当日拨盘会自动留存。<br />
            连续记录数日，即可在此看见你的节奏起伏。
          </p>
        </div>
      ) : (
        <>
          <WeekChart byDate={byDate} activities={activities} />
          <MonthHeatmap byDate={byDate} />
          <SnapshotList history={history} />
          <button
            type="button"
            onClick={() => {
              if (confirm("确定清空全部历史记录？此操作不可撤销。")) {
                clearHistory();
                window.location.reload();
              }
            }}
            className="text-[11px] text-muted hover:text-activity-play font-mono tracking-widest uppercase transition-colors"
          >
            清空全部历史
          </button>
        </>
      )}
    </div>
  );
}

/** 周折线图：最近 7 天各活动时长变化 */
function WeekChart({
  byDate,
  activities,
}: {
  byDate: Map<string, DailySnapshot>;
  activities: { id: string; name: string; color: string }[];
}) {
  const days = lastNDays(7);
  const W = 700;
  const H = 260;
  const padL = 36;
  const padR = 16;
  const padT = 20;
  const padB = 36;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;
  const maxH = 12; // Y 轴最大小时

  const xStep = plotW / (days.length - 1);
  const yScale = (h: number) => padT + plotH - (Math.min(h, maxH) / maxH) * plotH;

  return (
    <div className="panel rounded-2xl p-4 sm:p-6">
      <header className="flex items-baseline justify-between mb-4">
        <div>
          <h2 className="font-display text-xl text-gold-100">近七日趋势</h2>
          <p className="text-[10px] text-muted font-mono tracking-widest uppercase mt-0.5">
            Hebdomada · 7 Dies
          </p>
        </div>
      </header>

      <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto">
        {/* Y 轴刻度 */}
        {[0, 3, 6, 9, 12].map((h) => (
          <g key={h}>
            <line
              x1={padL}
              y1={yScale(h)}
              x2={W - padR}
              y2={yScale(h)}
              stroke="rgba(232,193,106,0.1)"
              strokeWidth={0.5}
            />
            <text x={padL - 6} y={yScale(h)} textAnchor="end" dominantBaseline="middle" fill="#9AA3C7" style={{ fontSize: 10, fontFamily: "monospace" }}>
              {h}h
            </text>
          </g>
        ))}

        {/* 折线 */}
        {activities.map((act) => {
          const points = days.map((d, i) => {
            const snap = byDate.get(d);
            let h = 0;
            if (snap) {
              const idx = snap.activities.findIndex((a) => a.id === act.id);
              if (idx >= 0) {
                const hours = computeHours(snap.boundaries, snap.activities);
                h = hours[idx] ?? 0;
              }
            }
            return { x: padL + i * xStep, y: yScale(h), h, has: !!snap };
          });
          const path = points
            .filter((p) => p.has)
            .map((p, i) => `${i === 0 ? "M" : "L"} ${p.x} ${p.y}`)
            .join(" ");
          return (
            <g key={act.id}>
              <path d={path} fill="none" stroke={act.color} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" opacity={0.9} />
              {points.filter((p) => p.has).map((p, i) => (
                <circle key={i} cx={p.x} cy={p.y} r={3} fill={act.color} stroke="#0B1437" strokeWidth={1} />
              ))}
            </g>
          );
        })}

        {/* X 轴标签 */}
        {days.map((d, i) => {
          const date = new Date(d + "T00:00:00");
          const wd = WEEKDAYS[date.getDay()];
          const isToday = d === dateOffset(0);
          return (
            <text
              key={d}
              x={padL + i * xStep}
              y={H - padB + 16}
              textAnchor="middle"
              fill={isToday ? "#E8C16A" : "#9AA3C7"}
              style={{ fontSize: 11, fontFamily: "monospace" }}
            >
              {wd}
            </text>
          );
        })}
      </svg>

      {/* 图例 */}
      <div className="flex flex-wrap gap-3 mt-2">
        {activities.map((act) => (
          <span key={act.id} className="flex items-center gap-1.5 text-xs text-muted font-serif">
            <span className="h-2 w-2 rounded-full" style={{ background: act.color }} />
            {act.name}
          </span>
        ))}
      </div>
    </div>
  );
}

/** 月热力图：最近 5 周的平衡度评分色块 */
function MonthHeatmap({ byDate }: { byDate: Map<string, DailySnapshot> }) {
  const days = lastNDays(35);
  const cellSize = 28;
  const gap = 4;
  const cols = 7;

  function colorFor(score: number | null): string {
    if (score === null) return "rgba(232,193,106,0.06)";
    if (score >= 80) return "#81B29A";
    if (score >= 65) return "rgba(129,178,154,0.7)";
    if (score >= 50) return "#E8C16A";
    if (score >= 35) return "rgba(232,193,106,0.6)";
    return "#E07A5F";
  }

  return (
    <div className="panel rounded-2xl p-4 sm:p-6">
      <header className="flex items-baseline justify-between mb-4">
        <div>
          <h2 className="font-display text-xl text-gold-100">近五周热力</h2>
          <p className="text-[10px] text-muted font-mono tracking-widest uppercase mt-0.5">
            Calor · 5 Hebdomadae
          </p>
        </div>
        <span className="text-[10px] text-muted font-mono">色深 = 平衡度高</span>
      </header>

      <div className="flex flex-wrap gap-1" style={{ maxWidth: cols * (cellSize + gap) }}>
        {days.map((d) => {
          const snap = byDate.get(d);
          const score = snap?.balanceScore ?? null;
          const isToday = d === dateOffset(0);
          const date = new Date(d + "T00:00:00");
          return (
            <div
              key={d}
              title={`${d} · ${score !== null ? score + "/100" : "无记录"}`}
              className="rounded relative flex items-center justify-center"
              style={{
                width: cellSize,
                height: cellSize,
                background: colorFor(score),
                border: isToday ? "1.5px solid #F4ECD8" : "1px solid rgba(232,193,106,0.08)",
              }}
            >
              <span className="text-[9px] font-mono text-midnight-900/70">{date.getDate()}</span>
            </div>
          );
        })}
      </div>

      <div className="flex items-center gap-2 mt-3 text-[10px] text-muted font-mono">
        <span>低</span>
        <span className="h-2.5 w-2.5 rounded-sm" style={{ background: "#E07A5F" }} />
        <span className="h-2.5 w-2.5 rounded-sm" style={{ background: "rgba(232,193,106,0.6)" }} />
        <span className="h-2.5 w-2.5 rounded-sm" style={{ background: "#E8C16A" }} />
        <span className="h-2.5 w-2.5 rounded-sm" style={{ background: "rgba(129,178,154,0.7)" }} />
        <span className="h-2.5 w-2.5 rounded-sm" style={{ background: "#81B29A" }} />
        <span>高</span>
      </div>
    </div>
  );
}

/** 快照列表：最近记录倒序 */
function SnapshotList({ history }: { history: DailySnapshot[] }) {
  const sorted = [...history].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 10);

  return (
    <div className="panel rounded-2xl p-4 sm:p-6">
      <header className="flex items-baseline justify-between mb-4">
        <div>
          <h2 className="font-display text-xl text-gold-100">近期记录</h2>
          <p className="text-[10px] text-muted font-mono tracking-widest uppercase mt-0.5">
            Annales · Recentia
          </p>
        </div>
      </header>

      <ul className="space-y-2">
        {sorted.map((snap) => {
          const hours = computeHours(snap.boundaries, snap.activities);
          return (
            <li
              key={snap.date}
              className="flex items-center gap-3 rounded-lg px-3 py-2 border border-gold-300/10 bg-midnight-900/30"
            >
              <div className="font-mono text-xs text-gold-100 tabular-nums w-24 shrink-0">
                {snap.date.slice(5)}
              </div>
              <div className="font-display text-lg tabular-nums w-12 text-center" style={{
                color: snap.balanceScore >= 80 ? "#81B29A" : snap.balanceScore >= 60 ? "#E8C16A" : "#E07A5F",
              }}>
                {snap.balanceScore}
              </div>
              <div className="flex-1 flex flex-wrap gap-1.5 min-w-0">
                {snap.activities.map((act, i) => (
                  <span
                    key={act.id}
                    className="flex items-center gap-1 text-[10px] font-mono text-muted"
                    title={`${act.name} ${formatClock(snap.boundaries[i])}→${formatClock(snap.boundaries[(i + 1) % snap.activities.length])}`}
                  >
                    <span className="h-1.5 w-1.5 rounded-full" style={{ background: act.color }} />
                    {hours[i]?.toFixed(1) ?? 0}h
                  </span>
                ))}
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
