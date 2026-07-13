import { useEffect, useRef } from "react";
import { useDialStore } from "@/store/useDialStore";
import { currentActivityIndex, formatClock } from "@/lib/dial";
import { useNow } from "./useNow";

/**
 * 智能提醒：
 * - 切换时段通知：当前时刻跨过某边界时，弹浏览器通知
 * - 连续偏离警告：某活动连续 3+ 天偏离时，在切换到该活动时额外提示
 * 仅在 settings.notifications.enabled 且 transitionAlerts 开启时生效
 */
export function useReminders() {
  const nowHour = useNow();
  const settings = useDialStore((s) => s.settings);
  const boundaries = useDialStore((s) => s.boundaries);
  const activities = useDialStore((s) => s.activities);
  const history = useDialStore((s) => s.history);
  const lastActivityRef = useRef<number | null>(null);
  const notifiedKeyRef = useRef<string>("");

  useEffect(() => {
    if (!settings.notifications.enabled || !settings.notifications.transitionAlerts) {
      return;
    }
    // 通知权限
    if (typeof Notification === "undefined") return;
    if (Notification.permission !== "granted") return;

    const idx = currentActivityIndex(boundaries, nowHour);
    const prev = lastActivityRef.current;

    // 首次不通知（避免页面加载就弹）
    if (prev === null) {
      lastActivityRef.current = idx;
      return;
    }

    if (prev !== idx) {
      const act = activities[idx];
      if (!act) return;
      // 去重：同一活动同一次切换只通知一次
      const key = `${nowHour.toFixed(2)}-${idx}`;
      if (notifiedKeyRef.current === key) return;
      notifiedKeyRef.current = key;

      let body = `${formatClock(boundaries[idx])} — 进入「${act.name}」时段`;
      // 连续偏离警告
      if (settings.notifications.deviationAlerts) {
        const snap = [...history].sort((a, b) => b.date.localeCompare(a.date));
        let streak = 0;
        let direction: "low" | "high" = "low";
        for (const s of snap) {
          const si = s.activities.findIndex((a) => a.id === act.id);
          if (si < 0) break;
          const start = s.boundaries[si];
          const end = s.boundaries[(si + 1) % s.activities.length];
          const span = ((end - start) % 24 + 24) % 24;
          const [lo, hi] = s.activities[si].ideal;
          if (span < lo) {
            if (streak === 0) direction = "low";
            else if (direction !== "low") break;
            streak++;
          } else if (span > hi) {
            if (streak === 0) direction = "high";
            else if (direction !== "high") break;
            streak++;
          } else break;
        }
        if (streak >= 3) {
          body += `\n⚠ ${act.name}已连续 ${streak} 天偏${direction === "low" ? "少" : "多"}`;
        }
      }

      try {
        new Notification("人生拨盘", { body, tag: "dial-transition" });
      } catch {
        // 某些浏览器要求在用户手势内调用，忽略失败
      }
    }
    lastActivityRef.current = idx;
  }, [nowHour, boundaries, activities, history, settings.notifications]);
}

/** 请求通知权限，返回是否已授权 */
export async function requestNotificationPermission(): Promise<boolean> {
  if (typeof Notification === "undefined") return false;
  if (Notification.permission === "granted") return true;
  const result = await Notification.requestPermission();
  return result === "granted";
}
