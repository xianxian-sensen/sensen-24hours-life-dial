import { computeHours, formatClock, formatDuration } from "./dial";
import { deviationStreak, todayStr, yesterdaySnapshot } from "./history";
import type { ActivityConfig, DailySnapshot, ReviewResult, ReviewStyle } from "@/types";

/** 单项评分：在区间内满分占比，超出按比例扣分 */
function scoreActivity(act: ActivityConfig, hours: number): number {
  const [low, high] = act.ideal;
  if (hours >= low && hours <= high) return 25;
  const ref = hours < low ? low : high;
  const deviation = Math.abs(hours - ref);
  const penalty = Math.min(25, deviation * 6);
  return Math.max(0, 25 - penalty);
}

function commentPhilosophical(act: ActivityConfig, hours: number): string {
  const [low, high] = act.ideal;
  if (hours < low - 0.5) {
    if (act.id === "sleep" || act.icon === "moon") return "夜眠偏短，明日宜早歇";
    return `${act.blurb}，然分量稍轻`;
  }
  if (hours > high + 0.5) {
    if (act.id === "sleep" || act.icon === "moon") return "眠多成困，注意舒展筋骨";
    return `${act.blurb}，然用力过猛`;
  }
  return `${act.blurb}，恰如其分`;
}

function commentPlayful(act: ActivityConfig, hours: number): string {
  const [low, high] = act.ideal;
  if (hours < low - 0.5) {
    return `${act.name}才 ${formatDuration(hours)}，是不是有点抠门了？`;
  }
  if (hours > high + 0.5) {
    return `${act.name}堆了 ${formatDuration(hours)}，悠着点别上头。`;
  }
  return `${act.name} ${formatDuration(hours)}，稳！`;
}

function commentMinimal(_act: ActivityConfig, _hours: number): string {
  return "";
}

function pickSuggestion(
  activities: ActivityConfig[],
  hours: number[],
  style: ReviewStyle,
): string {
  let worstIdx = -1;
  let worstDev = 0;
  for (let i = 0; i < activities.length; i++) {
    const act = activities[i];
    const [lo, hi] = act.ideal;
    const inRange = hours[i] >= lo && hours[i] <= hi;
    const dev = inRange ? 0 : Math.min(Math.abs(hours[i] - lo), Math.abs(hours[i] - hi));
    if (dev > worstDev) {
      worstDev = dev;
      worstIdx = i;
    }
  }

  if (worstIdx < 0 || worstDev <= 0) {
    if (style === "playful") return "今天这盘很稳，给自己鼓个掌 👏";
    if (style === "minimal") return "All metrics within ideal range.";
    return "四事调和，张弛有度 — 守住这份节奏，便已是修行。";
  }

  const act = activities[worstIdx];
  const h = hours[worstIdx];
  const tooMuch = h > act.ideal[1];

  if (style === "playful") {
    if (tooMuch) return `${act.name}占太多了，挤一挤给别的活动留点位置嘛。`;
    return `${act.name}有点少，再给它加把劲儿？`;
  }
  if (style === "minimal") {
    return `${act.name} ${formatDuration(h)} → ideal ${act.ideal[0]}-${act.ideal[1]}h. Adjust recommended.`;
  }
  // philosophical
  if (tooMuch) return `${act.name}已占去大半日，留一段空白给身体回神。`;
  return `腾出一截时间，让${act.name}有处可落、有事可成。`;
}

function formatDelta(delta: number): string {
  const sign = delta > 0 ? "+" : "";
  return `${sign}${delta.toFixed(1)}h`;
}

export function generateReview(
  activities: ActivityConfig[],
  boundaries: number[],
  history: DailySnapshot[],
  style: ReviewStyle,
): ReviewResult {
  const hours = computeHours(boundaries, activities);
  const total = 24;
  const date = todayStr();

  const commentFn =
    style === "philosophical" ? commentPhilosophical : style === "playful" ? commentPlayful : commentMinimal;

  const segmentComments = activities.map((act, i) => {
    const h = hours[i];
    const percent = Math.round((h / total) * 100);
    const [lo, hi] = act.ideal;
    const inRange = h >= lo && h <= hi;
    return {
      activityId: act.id,
      name: act.name,
      color: act.color,
      hours: h,
      percent,
      comment: commentFn(act, h),
      inRange,
    };
  });

  const balanceScore = Math.round(
    activities.reduce((sum, act, i) => sum + scoreActivity(act, hours[i]), 0),
  );

  const suggestion = pickSuggestion(activities, hours, style);

  // 与昨日对比
  const yesterday = yesterdaySnapshot(history);
  let comparison: ReviewResult["comparison"] = null;
  if (yesterday) {
    comparison = activities.map((act, i) => {
      const yIdx = yesterday.activities.findIndex((a) => a.id === act.id);
      let yHours = 0;
      if (yIdx >= 0) {
        const n = yesterday.activities.length;
        const start = yesterday.boundaries[yIdx];
        const end = yesterday.boundaries[(yIdx + 1) % n];
        yHours = ((end - start) % 24 + 24) % 24;
      }
      return {
        activityId: act.id,
        name: act.name,
        deltaHours: Math.round((hours[i] - yHours) * 100) / 100,
      };
    });
  }

  // 连续偏离检测
  const deviationStreaks = activities
    .map((act) => {
      const s = deviationStreak(history, act.id);
      return { activityId: act.id, name: act.name, days: s.days, direction: s.direction };
    })
    .filter((s) => s.days >= 3);

  // 拼接 rawText
  const lines: string[] = [];
  if (style === "minimal") {
    lines.push("DAILY DIAL · " + date);
    lines.push(`Balance: ${balanceScore}/100`);
    lines.push("");
    activities.forEach((act, i) => {
      const c = segmentComments[i];
      lines.push(`${act.name} ${formatDuration(c.hours)} / ${c.percent}% / ${c.inRange ? "OK" : "OFF"}`);
    });
    lines.push("");
    lines.push(suggestion);
  } else {
    const title = style === "playful" ? "【今日拨盘吐槽】" : "【今日拨盘复盘】";
    lines.push(title);
    lines.push(`日期：${date}`);
    lines.push("");
    lines.push(`平衡度评分：${balanceScore} / 100`);
    lines.push("");
    lines.push("—— 各活动点评 ——");
    segmentComments.forEach((c) => {
      lines.push(`${c.name} ${formatDuration(c.hours)}（${c.percent}%）｜${c.comment}`);
    });
    if (comparison) {
      lines.push("");
      lines.push("—— 较昨日 ——");
      comparison.forEach((c) => {
        if (c.deltaHours !== 0) lines.push(`${c.name} ${formatDelta(c.deltaHours)}`);
      });
    }
    if (deviationStreaks.length > 0) {
      lines.push("");
      lines.push("—— 连续偏离警示 ——");
      deviationStreaks.forEach((s) => {
        lines.push(`${s.name} 已连续 ${s.days} 天偏${s.direction === "low" ? "少" : "多"}`);
      });
    }
    lines.push("");
    lines.push("—— 时段一览 ——");
    activities.forEach((act, i) => {
      const start = boundaries[i];
      const end = boundaries[(i + 1) % activities.length];
      lines.push(`${act.name}：${formatClock(start)} → ${formatClock(end)}`);
    });
    lines.push("");
    lines.push(style === "playful" ? "—— 今日一句 ——" : "—— 今日箴言 ——");
    lines.push(`「${suggestion}」`);
  }

  return {
    balanceScore,
    segmentComments,
    suggestion,
    rawText: lines.join("\n"),
    comparison,
    deviationStreaks,
    style,
    date,
  };
}
