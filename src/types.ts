/** 活动配置（动态，用户可增删改名改色） */
export interface ActivityConfig {
  id: string;
  name: string;
  enName: string;
  color: string;
  ideal: [number, number];
  icon: string; // ICON_REGISTRY 的 key
  blurb: string;
}

/** 每日快照 */
export interface DailySnapshot {
  date: string; // YYYY-MM-DD
  activities: ActivityConfig[];
  boundaries: number[];
  balanceScore: number;
  createdAt: number;
}

/** 预设方案 */
export interface Preset {
  id: string;
  name: string;
  tagline: string;
  /** 活动配置（预设可自带活动集合） */
  activities: ActivityConfig[];
  boundaries: number[];
  builtin?: boolean;
}

export type ReviewStyle = "philosophical" | "playful" | "minimal";

export interface NotificationSettings {
  enabled: boolean;
  transitionAlerts: boolean;
  deviationAlerts: boolean;
}

export interface UserSettings {
  reviewStyle: ReviewStyle;
  notifications: NotificationSettings;
}

export interface ReviewResult {
  balanceScore: number;
  segmentComments: {
    activityId: string;
    name: string;
    color: string;
    hours: number;
    percent: number;
    comment: string;
    inRange: boolean;
  }[];
  suggestion: string;
  rawText: string;
  /** 与昨日对比的差值（小时），无昨日数据时为 null */
  comparison: { activityId: string; name: string; deltaHours: number }[] | null;
  /** 连续偏离天数（按活动），>=3 才计入 */
  deviationStreaks: { activityId: string; name: string; days: number; direction: "low" | "high" }[];
  style: ReviewStyle;
  date: string;
}
