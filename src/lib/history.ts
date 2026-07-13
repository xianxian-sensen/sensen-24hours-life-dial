import { MAX_HISTORY_DAYS } from "./activities";
import type { DailySnapshot } from "@/types";

const HISTORY_KEY = "life-dial-history-v1";

/** 读取全部历史快照（按日期升序） */
export function loadHistory(): DailySnapshot[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isValidSnapshot).sort((a, b) => a.date.localeCompare(b.date));
  } catch {
    return [];
  }
}

function isValidSnapshot(s: unknown): s is DailySnapshot {
  if (!s || typeof s !== "object") return false;
  const o = s as Record<string, unknown>;
  return (
    typeof o.date === "string" &&
    Array.isArray(o.boundaries) &&
    Array.isArray(o.activities) &&
    typeof o.balanceScore === "number"
  );
}

/** 写入/更新某日快照（同日覆盖，保留 createdAt） */
export function saveSnapshot(snap: DailySnapshot): DailySnapshot[] {
  const history = loadHistory();
  const idx = history.findIndex((s) => s.date === snap.date);
  let next: DailySnapshot[];
  if (idx >= 0) {
    next = [...history];
    next[idx] = { ...snap, createdAt: history[idx].createdAt };
  } else {
    next = [...history, snap];
  }
  next.sort((a, b) => a.date.localeCompare(b.date));
  // 截断到最近 MAX_HISTORY_DAYS 天
  if (next.length > MAX_HISTORY_DAYS) {
    next = next.slice(next.length - MAX_HISTORY_DAYS);
  }
  persist(next);
  return next;
}

export function persistHistory(history: DailySnapshot[]): void {
  persist(history);
}

function persist(history: DailySnapshot[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(HISTORY_KEY, JSON.stringify(history));
  } catch {
    // ignore
  }
}

/** 今日日期 YYYY-MM-DD（本地时区） */
export function todayStr(): string {
  const d = new Date();
  return formatDate(d);
}

export function formatDate(d: Date): string {
  return `${d.getFullYear()}-${(d.getMonth() + 1).toString().padStart(2, "0")}-${d
    .getDate()
    .toString()
    .padStart(2, "0")}`;
}

/** 偏移 n 天的日期字符串 */
export function dateOffset(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return formatDate(d);
}

/** 获取最近 n 天的日期字符串数组（升序，含今日） */
export function lastNDays(n: number): string[] {
  const arr: string[] = [];
  for (let i = n - 1; i >= 0; i--) {
    arr.push(dateOffset(-i));
  }
  return arr;
}

/** 取昨日快照 */
export function yesterdaySnapshot(history: DailySnapshot[]): DailySnapshot | null {
  const y = dateOffset(-1);
  return history.find((s) => s.date === y) ?? null;
}

/** 取某活动最近连续偏离天数 */
export function deviationStreak(
  history: DailySnapshot[],
  activityId: string,
): { days: number; direction: "low" | "high" } {
  // 从今日往前数，连续偏离理想区间的天数
  const sorted = [...history].sort((a, b) => b.date.localeCompare(a.date));
  let days = 0;
  let direction: "low" | "high" = "low";
  for (const snap of sorted) {
    const idx = snap.activities.findIndex((a) => a.id === activityId);
    if (idx < 0) break;
    const act = snap.activities[idx];
    const n = act ? snap.activities.length : 0;
    if (!act || !n) break;
    const start = snap.boundaries[idx];
    const end = snap.boundaries[(idx + 1) % n];
    const span = ((end - start) % 24 + 24) % 24;
    const [lo, hi] = act.ideal;
    if (span < lo) {
      if (days === 0) direction = "low";
      else if (direction !== "low") break;
      days++;
    } else if (span > hi) {
      if (days === 0) direction = "high";
      else if (direction !== "high") break;
      days++;
    } else {
      break;
    }
  }
  return { days, direction };
}
