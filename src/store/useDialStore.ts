import { create } from "zustand";
import { DEFAULT_ACTIVITIES, DEFAULT_BOUNDARIES, genId } from "@/lib/activities";
import { clampBoundary, computeHours, snapHour } from "@/lib/dial";
import { BUILTIN_PRESETS } from "@/lib/presets";
import { loadHistory, persistHistory, saveSnapshot, todayStr } from "@/lib/history";
import type { ActivityConfig, DailySnapshot, Preset, UserSettings } from "@/types";

const STATE_KEY = "life-dial-state-v2";

interface PersistedState {
  activities: ActivityConfig[];
  boundaries: number[];
  customPresets: Preset[];
  settings: UserSettings;
}

const DEFAULT_SETTINGS: UserSettings = {
  reviewStyle: "philosophical",
  notifications: { enabled: false, transitionAlerts: true, deviationAlerts: true },
};

interface DialState {
  activities: ActivityConfig[];
  boundaries: number[];
  customPresets: Preset[];
  settings: UserSettings;
  history: DailySnapshot[];
  draggingIndex: number | null;

  setBoundary: (index: number, hour: number) => void;
  setActivityHours: (activityId: string, hours: number) => void;
  setDragging: (index: number | null) => void;

  addActivity: () => void;
  updateActivity: (id: string, patch: Partial<ActivityConfig>) => void;
  removeActivity: (id: string) => void;
  reorderActivity: (id: string, dir: -1 | 1) => void;

  applyPreset: (preset: Preset) => void;
  saveCurrentAsPreset: (name: string, tagline: string) => void;
  removePreset: (id: string) => void;
  reset: () => void;

  setReviewStyle: (style: UserSettings["reviewStyle"]) => void;
  setNotifications: (patch: Partial<UserSettings["notifications"]>) => void;

  snapshotToday: () => void;
}

function loadPersisted(): PersistedState {
  if (typeof window === "undefined") {
    return {
      activities: DEFAULT_ACTIVITIES,
      boundaries: DEFAULT_BOUNDARIES,
      customPresets: [],
      settings: DEFAULT_SETTINGS,
    };
  }
  try {
    const raw = window.localStorage.getItem(STATE_KEY);
    if (!raw) {
      return {
        activities: DEFAULT_ACTIVITIES,
        boundaries: DEFAULT_BOUNDARIES,
        customPresets: [],
        settings: DEFAULT_SETTINGS,
      };
    }
    const parsed = JSON.parse(raw) as Partial<PersistedState>;
    const activities =
      Array.isArray(parsed.activities) && parsed.activities.length >= 2
        ? parsed.activities
        : DEFAULT_ACTIVITIES;
    const n = activities.length;
    let boundaries = Array.isArray(parsed.boundaries) ? parsed.boundaries : DEFAULT_BOUNDARIES;
    // 边界数量需与活动数量匹配，否则重置为均匀分布
    if (boundaries.length !== n) {
      boundaries = evenBoundaries(n);
    }
    return {
      activities,
      boundaries,
      customPresets: Array.isArray(parsed.customPresets) ? parsed.customPresets : [],
      settings: { ...DEFAULT_SETTINGS, ...(parsed.settings ?? {}) },
    };
  } catch {
    return {
      activities: DEFAULT_ACTIVITIES,
      boundaries: DEFAULT_BOUNDARIES,
      customPresets: [],
      settings: DEFAULT_SETTINGS,
    };
  }
}

/** 均匀分布 N 个边界 */
function evenBoundaries(n: number): number[] {
  const step = 24 / n;
  return Array.from({ length: n }, (_, i) => Math.round(i * step * 4) / 4);
}

function persistState(s: PersistedState) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STATE_KEY, JSON.stringify(s));
  } catch {
    // ignore
  }
}

const initial = loadPersisted();

export const useDialStore = create<DialState>((set, get) => ({
  activities: initial.activities,
  boundaries: initial.boundaries,
  customPresets: initial.customPresets,
  settings: initial.settings,
  history: loadHistory(),
  draggingIndex: null,

  setBoundary: (index, hour) =>
    set((state) => {
      const snapped = snapHour(hour);
      const next = [...state.boundaries];
      next[index] = clampBoundary(state.boundaries, index, snapped);
      persist(state, { boundaries: next });
      return { boundaries: next };
    }),

  setActivityHours: (activityId, hours) =>
    set((state) => {
      const idx = state.activities.findIndex((a) => a.id === activityId);
      if (idx < 0) return state;
      const start = state.boundaries[idx];
      const endIdx = (idx + 1) % state.activities.length;
      let newEnd = start + hours;
      newEnd = ((newEnd % 24) + 24) % 24;
      const snapped = snapHour(newEnd);
      const clamped = clampBoundary(state.boundaries, endIdx, snapped);
      const next = [...state.boundaries];
      next[endIdx] = clamped;
      persist(state, { boundaries: next });
      return { boundaries: next };
    }),

  setDragging: (index) => set({ draggingIndex: index }),

  addActivity: () =>
    set((state) => {
      if (state.activities.length >= 8) return state;
      const colors = ["#74C0FC", "#FF8787", "#63E6BE", "#FFA94D", "#C77DFF", "#FCC419"];
      const color = colors[state.activities.length % colors.length];
      const newAct: ActivityConfig = {
        id: genId(),
        name: "新活动",
        enName: "Custom",
        color,
        ideal: [1, 3],
        icon: "heart",
        blurb: "自定义时光",
      };
      // 在末尾插入一个新边界（从前一个扇区分一半时间）
      const n = state.activities.length;
      const prevStart = state.boundaries[n - 1] ?? 0;
      const prevEnd = state.boundaries[0] ?? 24;
      const mid = prevStart + ((((prevEnd - prevStart) % 24) + 24) % 24) / 2;
      const newBoundaries = [...state.boundaries, ((mid % 24) + 24) % 24];
      const next = { activities: [...state.activities, newAct], boundaries: newBoundaries };
      persist(state, next);
      return next;
    }),

  updateActivity: (id, patch) =>
    set((state) => {
      const next = {
        activities: state.activities.map((a) => (a.id === id ? { ...a, ...patch } : a)),
      };
      persist(state, next);
      return next;
    }),

  removeActivity: (id) =>
    set((state) => {
      if (state.activities.length <= 2) return state; // 至少保留 2 个
      const idx = state.activities.findIndex((a) => a.id === id);
      if (idx < 0) return state;
      // 删除该活动的边界，将其时段并入下一个活动
      const newActivities = state.activities.filter((a) => a.id !== id);
      const newBoundaries = state.boundaries.filter((_, i) => i !== idx);
      const next = { activities: newActivities, boundaries: newBoundaries };
      persist(state, next);
      return next;
    }),

  reorderActivity: (id, dir) =>
    set((state) => {
      const idx = state.activities.findIndex((a) => a.id === id);
      if (idx < 0) return state;
      const n = state.activities.length;
      const swapIdx = (idx + dir + n) % n;
      const newActivities = [...state.activities];
      [newActivities[idx], newActivities[swapIdx]] = [newActivities[swapIdx], newActivities[idx]];
      const newBoundaries = [...state.boundaries];
      [newBoundaries[idx], newBoundaries[swapIdx]] = [newBoundaries[swapIdx], newBoundaries[idx]];
      const next = { activities: newActivities, boundaries: newBoundaries };
      persist(state, next);
      return next;
    }),

  applyPreset: (preset) => {
    // 预设可能自带活动集合；若活动数量匹配则套用边界，否则同时替换活动
    set((state) => {
      if (preset.activities.length === state.activities.length) {
        const next = { boundaries: [...preset.boundaries] };
        persist(state, next);
        return next;
      }
      // 活动数量不匹配：替换活动集合 + 边界
      const next = {
        activities: preset.activities.map((a) => ({ ...a })),
        boundaries: [...preset.boundaries],
      };
      persist(state, next);
      return next;
    });
  },

  saveCurrentAsPreset: (name, tagline) =>
    set((state) => {
      const preset: Preset = {
        id: genId(),
        name,
        tagline,
        activities: state.activities.map((a) => ({ ...a })),
        boundaries: [...state.boundaries],
        builtin: false,
      };
      const next = { customPresets: [...state.customPresets, preset] };
      persist(state, next);
      return next;
    }),

  removePreset: (id) =>
    set((state) => {
      const next = { customPresets: state.customPresets.filter((p) => p.id !== id) };
      persist(state, next);
      return next;
    }),

  reset: () =>
    set((state) => {
      const next = {
        activities: DEFAULT_ACTIVITIES,
        boundaries: DEFAULT_BOUNDARIES,
      };
      persist(state, next);
      return next;
    }),

  setReviewStyle: (style) =>
    set((state) => {
      const next = { settings: { ...state.settings, reviewStyle: style } };
      persist(state, next);
      return next;
    }),

  setNotifications: (patch) =>
    set((state) => {
      const next = {
        settings: {
          ...state.settings,
          notifications: { ...state.settings.notifications, ...patch },
        },
      };
      persist(state, next);
      return next;
    }),

  snapshotToday: () => {
    const state = get();
    const hours = computeHours(state.boundaries, state.activities);
    const score = Math.round(
      state.activities.reduce((sum, act, i) => {
        const [lo, hi] = act.ideal;
        const h = hours[i];
        if (h >= lo && h <= hi) return sum + 25;
        const ref = h < lo ? lo : hi;
        return sum + Math.max(0, 25 - Math.min(25, Math.abs(h - ref) * 6));
      }, 0),
    );
    const snap: DailySnapshot = {
      date: todayStr(),
      activities: state.activities.map((a) => ({ ...a })),
      boundaries: [...state.boundaries],
      balanceScore: score,
      createdAt: Date.now(),
    };
    const next = saveSnapshot(snap);
    set({ history: next });
  },
}));

function persist(state: DialState, patch: Partial<PersistedState>) {
  persistState({
    activities: patch.activities ?? state.activities,
    boundaries: patch.boundaries ?? state.boundaries,
    customPresets: patch.customPresets ?? state.customPresets,
    settings: patch.settings ?? state.settings,
  });
}

/** 导出供历史页直接清理用 */
export function clearHistory() {
  persistHistory([]);
}
