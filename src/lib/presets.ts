import { DEFAULT_ACTIVITIES, DEFAULT_BOUNDARIES } from "./activities";
import type { Preset } from "@/types";

/** 内置预设（活动与默认一致，仅边界不同） */
export const BUILTIN_PRESETS: Preset[] = [
  {
    id: "discipline",
    name: "自律模式",
    tagline: "晨起即作，日中而耕",
    activities: DEFAULT_ACTIVITIES,
    boundaries: [0, 7, 17, 20],
    builtin: true,
  },
  {
    id: "creative",
    name: "创意模式",
    tagline: "余裕生巧思，松紧相宜",
    activities: DEFAULT_ACTIVITIES,
    boundaries: [0, 8, 14, 18],
    builtin: true,
  },
  {
    id: "rest",
    name: "休整模式",
    tagline: "养精蓄锐，温润一日",
    activities: DEFAULT_ACTIVITIES,
    boundaries: [0, 9, 14, 16],
    builtin: true,
  },
  {
    id: "nightowl",
    name: "夜行模式",
    tagline: "夜深人静，灵感如潮",
    activities: DEFAULT_ACTIVITIES,
    boundaries: [2, 10, 18, 21],
    builtin: true,
  },
];

export { DEFAULT_BOUNDARIES };
