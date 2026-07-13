import type { ActivityConfig } from "@/types";

export const HOURS_IN_DAY = 24;
export const MIN_SEGMENT = 0.25; // 15 分钟
export const SNAP_STEP = 0.25; // 拖拽吸附粒度 15 分钟
export const MAX_HISTORY_DAYS = 120;

/** 默认四活动（顺时针绕盘） */
export const DEFAULT_ACTIVITIES: ActivityConfig[] = [
  {
    id: "sleep",
    name: "睡眠",
    enName: "Somnus",
    color: "#6B7FD7",
    ideal: [7, 9],
    icon: "moon",
    blurb: "夜眠养神，白日清明",
  },
  {
    id: "work",
    name: "工作",
    enName: "Labor",
    color: "#E8C16A",
    ideal: [6, 10],
    icon: "hammer",
    blurb: "深耕一事，金石可镂",
  },
  {
    id: "learn",
    name: "学习",
    enName: "Studium",
    color: "#81B29A",
    ideal: [1, 4],
    icon: "book",
    blurb: "日积一勺，可成江海",
  },
  {
    id: "play",
    name: "娱乐",
    enName: "Ludus",
    color: "#E07A5F",
    ideal: [1, 4],
    icon: "sparkles",
    blurb: "悦情适性，悦而不溺",
  },
];

/** 可选图标 key 列表（供设置面板选择） */
export const ICON_KEYS = [
  "moon",
  "hammer",
  "book",
  "sparkles",
  "heart",
  "dumbbell",
  "coffee",
  "music",
  "camera",
  "plane",
  "utensils",
  "brain",
  "palette",
  "gamepad",
  "bike",
  "tv",
  "footprints",
  "briefcase",
  "pen",
  "sun",
] as const;

/** 可选颜色（供设置面板选择） */
export const COLOR_OPTIONS = [
  "#6B7FD7", // 靛蓝
  "#E8C16A", // 金
  "#81B29A", // 青苔
  "#E07A5F", // 赤陶
  "#C77DFF", // 紫
  "#74C0FC", // 天蓝
  "#FF8787", // 粉红
  "#FFD43B", // 明黄
  "#63E6BE", // 薄荷
  "#FFA94D", // 橙
  "#B197FC", // 淡紫
  "#FCC419", // 琥珀
];

export const DEFAULT_BOUNDARIES: number[] = [0, 8, 17, 20];

export function genId(): string {
  return Math.random().toString(36).slice(2, 10);
}
