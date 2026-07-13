import { HOURS_IN_DAY, MIN_SEGMENT, SNAP_STEP } from "./activities";
import type { ActivityConfig } from "@/types";

/** 小时 → 角度（度，0° 指向 12 点钟方向，顺时针递增） */
export function hourToAngle(hour: number): number {
  return (hour / HOURS_IN_DAY) * 360;
}

/** 角度（度，12 点钟为 0，顺时针）→ SVG 坐标 */
export function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
}

/** 顺时针弧长（小时）：从 a 到 b 绕一圈 */
export function arcHours(a: number, b: number): number {
  const diff = ((b - a) % HOURS_IN_DAY + HOURS_IN_DAY) % HOURS_IN_DAY;
  return diff === 0 && a !== b ? HOURS_IN_DAY : diff;
}

/** 给定边界与活动顺序，计算每个活动的时长 */
export function computeHours(boundaries: number[], activities: ActivityConfig[]): number[] {
  const n = activities.length;
  const result: number[] = [];
  for (let i = 0; i < n; i++) {
    const start = boundaries[i];
    const end = boundaries[(i + 1) % n];
    result.push(arcHours(start, end));
  }
  return result;
}

/** 构造一个环形扇区的 SVG path */
export function describeRingSector(
  cx: number,
  cy: number,
  rOuter: number,
  rInner: number,
  startHour: number,
  endHour: number,
): string {
  const sweep = arcHours(startHour, endHour) / HOURS_IN_DAY;
  const largeArc = sweep > 0.5 ? 1 : 0;
  const startAngle = hourToAngle(startHour);
  const endAngle = hourToAngle(endHour);

  const p1 = polarToCartesian(cx, cy, rOuter, startAngle);
  const p2 = polarToCartesian(cx, cy, rOuter, endAngle);
  const p3 = polarToCartesian(cx, cy, rInner, endAngle);
  const p4 = polarToCartesian(cx, cy, rInner, startAngle);

  return [
    `M ${p1.x} ${p1.y}`,
    `A ${rOuter} ${rOuter} 0 ${largeArc} 1 ${p2.x} ${p2.y}`,
    `L ${p3.x} ${p3.y}`,
    `A ${rInner} ${rInner} 0 ${largeArc} 0 ${p4.x} ${p4.y}`,
    "Z",
  ].join(" ");
}

/** 鼠标/触摸坐标 → 相对圆心角度（度，12 点钟为 0，顺时针） */
export function pointToAngle(clientX: number, clientY: number, rect: DOMRect, cx: number, cy: number) {
  const scaleX = rect.width / 600;
  const scaleY = rect.height / 600;
  const localX = (clientX - rect.left) / scaleX;
  const localY = (clientY - rect.top) / scaleY;
  const dx = localX - cx;
  const dy = localY - cy;
  let deg = (Math.atan2(dx, -dy) * 180) / Math.PI;
  if (deg < 0) deg += 360;
  return deg;
}

/** 角度 → 小时（0-24） */
export function angleToHour(deg: number): number {
  return (deg / 360) * HOURS_IN_DAY;
}

/** 吸附到 15 分钟 */
export function snapHour(h: number): number {
  return Math.round(h / SNAP_STEP) * SNAP_STEP;
}

/** 限制 boundary index 的新位置：位于前一边界之后、后一边界之前，留 MIN_SEGMENT */
export function clampBoundary(boundaries: number[], index: number, newHour: number): number {
  const n = boundaries.length;
  if (n < 2) return newHour;
  const prev = boundaries[(index - 1 + n) % n];
  const next = boundaries[(index + 1) % n];

  let h = ((newHour - prev) % HOURS_IN_DAY + HOURS_IN_DAY) % HOURS_IN_DAY + prev;
  if (h >= HOURS_IN_DAY) h -= HOURS_IN_DAY;

  const nextOffset = ((next - prev) % HOURS_IN_DAY + HOURS_IN_DAY) % HOURS_IN_DAY;
  const minOff = MIN_SEGMENT;
  const maxOff = Math.max(MIN_SEGMENT, nextOffset - MIN_SEGMENT);

  let offset = h - prev;
  if (offset < 0) offset += HOURS_IN_DAY;
  offset = Math.min(Math.max(offset, minOff), maxOff);

  let result = prev + offset;
  if (result >= HOURS_IN_DAY) result -= HOURS_IN_DAY;
  return result;
}

/** 把 0-24 的小时数格式化为 "Xh Ym" */
export function formatDuration(hours: number): string {
  const h = Math.floor(hours);
  const m = Math.round((hours - h) * 60);
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}

/** 把 0-24 的小时格式化为 "HH:MM" */
export function formatClock(hours: number): string {
  const h = Math.floor(hours) % 24;
  const m = Math.round((hours - Math.floor(hours)) * 60);
  return `${h.toString().padStart(2, "0")}:${m.toString().padStart(2, "0")}`;
}

/** 查找当前时刻所在的活动索引 */
export function currentActivityIndex(boundaries: number[], nowHour: number): number {
  const n = boundaries.length;
  for (let i = 0; i < n; i++) {
    const start = boundaries[i];
    const end = boundaries[(i + 1) % n];
    const span = arcHours(start, end);
    const off = ((nowHour - start) % 24 + 24) % 24;
    if (off < span) return i;
  }
  return 0;
}
