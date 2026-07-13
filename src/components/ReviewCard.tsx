import { useEffect, useMemo, useRef, useState } from "react";
import { Copy, Check, Feather, Download, Type } from "lucide-react";
import { generateReview } from "@/lib/review";
import { exportReviewImage } from "@/lib/exportImage";
import { useDialStore } from "@/store/useDialStore";
import type { ActivityConfig, ReviewResult, ReviewStyle } from "@/types";

interface Props {
  activities: ActivityConfig[];
  boundaries: number[];
  reviewToken: number;
}

const STYLE_LABELS: Record<ReviewStyle, string> = {
  philosophical: "哲思",
  playful: "吐槽",
  minimal: "极简",
};

/** 日复盘生成器：评分 + 对比 + 偏离警示 + 风格切换 + 导出图片 */
export default function ReviewCard({ activities, boundaries, reviewToken }: Props) {
  const history = useDialStore((s) => s.history);
  const settings = useDialStore((s) => s.settings);
  const setReviewStyle = useDialStore((s) => s.setReviewStyle);
  const [review, setReview] = useState<ReviewResult | null>(null);
  const [copied, setCopied] = useState(false);
  const [exporting, setExporting] = useState(false);
  const timerRef = useRef<number | null>(null);

  const reviewMemo = useMemo(
    () => (reviewToken > 0 ? generateReview(activities, boundaries, history, settings.reviewStyle) : null),
    // 故意不依赖 history：避免快照写入触发重算循环。点击生成时已是最新 history。
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [reviewToken, activities, boundaries, settings.reviewStyle],
  );

  useEffect(() => {
    if (reviewMemo) {
      setReview(reviewMemo);
      setCopied(false);
    }
  }, [reviewMemo]);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, []);

  function handleCopy() {
    if (!review) return;
    navigator.clipboard?.writeText(review.rawText).then(() => {
      setCopied(true);
      if (timerRef.current) window.clearTimeout(timerRef.current);
      timerRef.current = window.setTimeout(() => setCopied(false), 1800);
    });
  }

  async function handleExport() {
    if (!review) return;
    setExporting(true);
    try {
      await exportReviewImage(activities, boundaries, review);
    } finally {
      setExporting(false);
    }
  }

  if (!review) {
    return (
      <div className="panel rounded-2xl p-5 sm:p-6 text-center">
        <Feather size={28} className="mx-auto text-gold-300/60" strokeWidth={1.2} />
        <p className="mt-3 font-serif text-sm text-muted leading-relaxed">
          调好你的拨盘，<br />按下方「生成日复盘」落笔成文。
        </p>
      </div>
    );
  }

  const scoreColor =
    review.balanceScore >= 80 ? "#81B29A" : review.balanceScore >= 60 ? "#E8C16A" : "#E07A5F";

  return (
    <div className="panel rounded-2xl p-4 sm:p-6 animate-fade-up">
      <header className="flex items-center justify-between mb-4 gap-2 flex-wrap">
        <div>
          <h3 className="font-display text-xl text-gold-100">今日复盘</h3>
          <p className="text-[10px] text-muted font-mono tracking-widest uppercase mt-0.5">
            Diarium · {review.date}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {/* 风格切换 */}
          <div className="flex items-center gap-1 rounded-md border border-gold-300/25 p-0.5">
            <Type size={11} className="text-muted ml-1" />
            {(Object.keys(STYLE_LABELS) as ReviewStyle[]).map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setReviewStyle(s)}
                className={`px-2 py-0.5 rounded text-[11px] font-mono transition-colors ${
                  settings.reviewStyle === s
                    ? "bg-gold-300/20 text-gold-100"
                    : "text-muted hover:text-ink"
                }`}
              >
                {STYLE_LABELS[s]}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={handleExport}
            disabled={exporting}
            className="btn-gold rounded-md px-2.5 py-1.5 text-xs font-mono flex items-center gap-1 disabled:opacity-50"
            title="导出为图片"
          >
            <Download size={13} />
          </button>
          <button
            type="button"
            onClick={handleCopy}
            className="btn-gold rounded-md px-2.5 py-1.5 text-xs font-mono flex items-center gap-1"
          >
            {copied ? <Check size={13} /> : <Copy size={13} />}
            {copied ? "已复制" : "复制"}
          </button>
        </div>
      </header>

      {/* 平衡度评分 */}
      <div className="flex items-center gap-4 mb-5 pb-4 border-b border-gold-300/15">
        <ScoreRing score={review.balanceScore} color={scoreColor} />
        <div className="flex-1">
          <div className="text-xs text-muted font-mono tracking-widest uppercase">平衡度评分</div>
          <div className="font-display text-3xl text-ink tabular-nums mt-0.5">
            {review.balanceScore}
            <span className="text-base text-muted"> / 100</span>
          </div>
        </div>
        {review.comparison && (
          <div className="text-right">
            <div className="text-[10px] text-muted font-mono tracking-widest uppercase">较昨日</div>
            <div className="font-mono text-xs text-muted mt-1">已对比</div>
          </div>
        )}
      </div>

      {/* 各活动点评 */}
      <ul className="space-y-2.5 mb-4">
        {review.segmentComments.map((c) => {
          const cmp = review.comparison?.find((x) => x.activityId === c.activityId);
          return (
            <li key={c.activityId} className="flex items-start gap-3">
              <span
                className="mt-1.5 h-2 w-2 rounded-full shrink-0"
                style={{ background: c.color, boxShadow: `0 0 6px ${c.color}` }}
              />
              <div className="flex-1 min-w-0">
                <div className="flex items-baseline gap-2 flex-wrap">
                  <span className="font-serif text-sm text-gold-100">{c.name}</span>
                  <span className="font-mono text-xs text-muted tabular-nums">
                    {c.hours.toFixed(1)}h · {c.percent}%
                  </span>
                  {!c.inRange && (
                    <span className="font-mono text-[10px] text-activity-play">⚠ 偏离</span>
                  )}
                  {cmp && cmp.deltaHours !== 0 && (
                    <span
                      className="font-mono text-[10px] tabular-nums"
                      style={{ color: cmp.deltaHours > 0 ? "#E07A5F" : "#81B29A" }}
                    >
                      较昨日 {cmp.deltaHours > 0 ? "+" : ""}
                      {cmp.deltaHours.toFixed(1)}h
                    </span>
                  )}
                </div>
                {c.comment && (
                  <p className="text-xs text-ink/75 font-serif leading-relaxed mt-0.5">{c.comment}</p>
                )}
              </div>
            </li>
          );
        })}
      </ul>

      {/* 连续偏离警示 */}
      {review.deviationStreaks.length > 0 && (
        <div className="mb-4 rounded-lg border border-activity-play/40 bg-activity-play/10 px-3 py-2">
          <div className="text-[10px] text-activity-play font-mono tracking-widest uppercase mb-1">
            ⚠ 连续偏离警示
          </div>
          {review.deviationStreaks.map((s) => (
            <p key={s.activityId} className="text-xs text-ink/80 font-serif">
              {s.name} 已连续 {s.days} 天偏{s.direction === "low" ? "少" : "多"}
            </p>
          ))}
        </div>
      )}

      {/* 今日箴言 */}
      <div className="rounded-lg border border-gold-300/25 bg-midnight-900/40 px-4 py-3">
        <div className="text-[10px] text-gold-300/80 font-mono tracking-widest uppercase mb-1">
          {settings.reviewStyle === "playful" ? "今日一句" : "今日箴言"}
        </div>
        <p className="font-display italic text-base text-ink leading-relaxed">
          「{review.suggestion}」
        </p>
      </div>
    </div>
  );
}

function ScoreRing({ score, color }: { score: number; color: string }) {
  const r = 26;
  const c = 2 * Math.PI * r;
  const offset = c - (score / 100) * c;
  return (
    <svg width={64} height={64} viewBox="0 0 64 64" className="shrink-0">
      <circle cx={32} cy={32} r={r} fill="none" stroke="rgba(232,193,106,0.15)" strokeWidth={3} />
      <circle
        cx={32}
        cy={32}
        r={r}
        fill="none"
        stroke={color}
        strokeWidth={3}
        strokeLinecap="round"
        strokeDasharray={c}
        strokeDashoffset={offset}
        transform="rotate(-90 32 32)"
        style={{ filter: `drop-shadow(0 0 4px ${color}aa)`, transition: "stroke-dashoffset 0.6s ease" }}
      />
    </svg>
  );
}
