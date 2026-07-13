import { useState } from "react";
import { Plus, Trash2, ChevronUp, ChevronDown, Bell, BellOff } from "lucide-react";
import { useDialStore } from "@/store/useDialStore";
import { requestNotificationPermission } from "@/hooks/useReminders";
import { ICON_KEYS, COLOR_OPTIONS } from "@/lib/activities";
import { getIcon } from "@/lib/icons";
import type { ActivityConfig, ReviewStyle } from "@/types";

const STYLE_OPTIONS: { value: ReviewStyle; label: string; desc: string }[] = [
  { value: "philosophical", label: "哲思", desc: "格言体，衬线沉思" },
  { value: "playful", label: "吐槽", desc: "口语化，幽默直白" },
  { value: "minimal", label: "极简", desc: "纯数据，一目了然" },
];

/** 设置面板：活动编辑器 + 复盘风格 + 通知 */
export default function SettingsPanel() {
  const activities = useDialStore((s) => s.activities);
  const addActivity = useDialStore((s) => s.addActivity);
  const updateActivity = useDialStore((s) => s.updateActivity);
  const removeActivity = useDialStore((s) => s.removeActivity);
  const reorderActivity = useDialStore((s) => s.reorderActivity);
  const settings = useDialStore((s) => s.settings);
  const setReviewStyle = useDialStore((s) => s.setReviewStyle);
  const setNotifications = useDialStore((s) => s.setNotifications);
  const [permissionStatus, setPermissionStatus] = useState<NotificationPermission | "unsupported">(
    typeof Notification !== "undefined" ? Notification.permission : "unsupported",
  );

  async function toggleNotifications(enabled: boolean) {
    if (enabled && typeof Notification !== "undefined" && Notification.permission !== "granted") {
      const granted = await requestNotificationPermission();
      setPermissionStatus(granted ? "granted" : Notification.permission);
      if (!granted) {
        setNotifications({ enabled: false });
        return;
      }
    }
    setNotifications({ enabled });
  }

  return (
    <div className="space-y-6">
      {/* 活动编辑器 */}
      <div className="panel rounded-2xl p-4 sm:p-6">
        <header className="flex items-center justify-between mb-4">
          <div>
            <h2 className="font-display text-xl text-gold-100">活动设置</h2>
            <p className="text-[10px] text-muted font-mono tracking-widest uppercase mt-0.5">
              Activity Editor · {activities.length}/8
            </p>
          </div>
          <button
            type="button"
            onClick={addActivity}
            disabled={activities.length >= 8}
            className="btn-gold rounded-md px-3 py-1.5 text-xs font-mono flex items-center gap-1 disabled:opacity-40"
          >
            <Plus size={13} /> 新增
          </button>
        </header>

        <p className="text-[11px] text-muted/80 font-serif italic mb-4 leading-relaxed">
          活动按顺时针绕盘排列。调整顺序、改名、改色、改理想区间，拨盘即时响应。
        </p>

        <ul className="space-y-3">
          {activities.map((act, i) => (
            <ActivityEditor
              key={act.id}
              act={act}
              index={i}
              total={activities.length}
              canRemove={activities.length > 2}
              onUpdate={(patch) => updateActivity(act.id, patch)}
              onRemove={() => removeActivity(act.id)}
              onReorder={(dir) => reorderActivity(act.id, dir)}
            />
          ))}
        </ul>
      </div>

      {/* 复盘风格 */}
      <div className="panel rounded-2xl p-4 sm:p-6">
        <header className="mb-4">
          <h2 className="font-display text-xl text-gold-100">复盘风格</h2>
          <p className="text-[10px] text-muted font-mono tracking-widest uppercase mt-0.5">
            Stylus Recensionis
          </p>
        </header>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          {STYLE_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => setReviewStyle(opt.value)}
              className={`rounded-lg border px-4 py-3 text-left transition-all ${
                settings.reviewStyle === opt.value
                  ? "border-gold-300/60 bg-gold-300/10 shadow-glow"
                  : "border-gold-300/15 hover:border-gold-300/35"
              }`}
            >
              <div className="font-serif text-base text-gold-100">{opt.label}</div>
              <div className="mt-1 text-[11px] text-muted font-serif italic">{opt.desc}</div>
            </button>
          ))}
        </div>
      </div>

      {/* 通知设置 */}
      <div className="panel rounded-2xl p-4 sm:p-6">
        <header className="mb-4">
          <h2 className="font-display text-xl text-gold-100">智能提醒</h2>
          <p className="text-[10px] text-muted font-mono tracking-widest uppercase mt-0.5">
            Monitio · Intelligentia
          </p>
        </header>

        <ToggleRow
          icon={settings.notifications.enabled ? <Bell size={16} /> : <BellOff size={16} />}
          label="开启时段提醒"
          desc="在活动切换时刻推送浏览器通知"
          checked={settings.notifications.enabled}
          onChange={toggleNotifications}
        />

        {permissionStatus === "denied" && (
          <p className="mt-2 text-[11px] text-activity-play font-serif">
            浏览器通知权限已被拒绝，请在浏览器设置中重新允许本站通知。
          </p>
        )}

        {settings.notifications.enabled && (
          <div className="mt-3 space-y-2 pl-2 border-l border-gold-300/20">
            <ToggleRow
              label="时段切换通知"
              desc="跨过边界时提示当前进入的活动"
              checked={settings.notifications.transitionAlerts}
              onChange={(v) => setNotifications({ transitionAlerts: v })}
              compact
            />
            <ToggleRow
              label="连续偏离警告"
              desc="某活动连续 3 天偏离理想区间时额外提示"
              checked={settings.notifications.deviationAlerts}
              onChange={(v) => setNotifications({ deviationAlerts: v })}
              compact
            />
          </div>
        )}

        <p className="mt-3 text-[11px] text-muted/70 font-serif italic leading-relaxed">
          提醒需保持本页签打开。通知权限仅用于本地提醒，不上传任何数据。
        </p>
      </div>
    </div>
  );
}

function ActivityEditor({
  act,
  index,
  total,
  canRemove,
  onUpdate,
  onRemove,
  onReorder,
}: {
  act: ActivityConfig;
  index: number;
  total: number;
  canRemove: boolean;
  onUpdate: (patch: Partial<ActivityConfig>) => void;
  onRemove: () => void;
  onReorder: (dir: -1 | 1) => void;
}) {
  const Icon = getIcon(act.icon);
  const [iconOpen, setIconOpen] = useState(false);
  const [colorOpen, setColorOpen] = useState(false);

  return (
    <li className="rounded-lg border border-gold-300/15 bg-midnight-900/30 p-3">
      <div className="flex items-center gap-3">
        {/* 图标选择 */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setIconOpen((v) => !v)}
            className="flex h-9 w-9 items-center justify-center rounded-lg"
            style={{ background: act.color + "22", border: `1px solid ${act.color}66` }}
          >
            <Icon size={16} color={act.color} strokeWidth={1.6} />
          </button>
          {iconOpen && (
            <div className="absolute z-20 mt-1 grid grid-cols-5 gap-1 p-2 rounded-lg border border-gold-300/25 bg-midnight-950 shadow-xl">
              {ICON_KEYS.map((k) => {
                const I = getIcon(k);
                return (
                  <button
                    key={k}
                    type="button"
                    onClick={() => {
                      onUpdate({ icon: k });
                      setIconOpen(false);
                    }}
                    className={`flex h-7 w-7 items-center justify-center rounded ${act.icon === k ? "bg-gold-300/20" : "hover:bg-midnight-900/60"}`}
                  >
                    <I size={14} color={act.icon === k ? act.color : "#9AA3C7"} strokeWidth={1.6} />
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* 名称 */}
        <div className="flex-1 min-w-0 grid grid-cols-2 gap-2">
          <input
            value={act.name}
            onChange={(e) => onUpdate({ name: e.target.value })}
            className="bg-transparent border-b border-gold-300/20 focus:border-gold-300/60 outline-none px-1 py-0.5 text-sm text-ink font-serif"
            placeholder="名称"
          />
          <input
            value={act.enName}
            onChange={(e) => onUpdate({ enName: e.target.value })}
            className="bg-transparent border-b border-gold-300/15 focus:border-gold-300/40 outline-none px-1 py-0.5 text-xs text-muted font-mono"
            placeholder="Latin"
          />
        </div>

        {/* 颜色 */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setColorOpen((v) => !v)}
            className="h-6 w-6 rounded-full border border-gold-300/40"
            style={{ background: act.color }}
            aria-label="选择颜色"
          />
          {colorOpen && (
            <div className="absolute right-0 z-20 mt-1 grid grid-cols-6 gap-1 p-2 rounded-lg border border-gold-300/25 bg-midnight-950 shadow-xl">
              {COLOR_OPTIONS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => {
                    onUpdate({ color: c });
                    setColorOpen(false);
                  }}
                  className={`h-5 w-5 rounded-full ${act.color === c ? "ring-2 ring-gold-300" : ""}`}
                  style={{ background: c }}
                />
              ))}
            </div>
          )}
        </div>

        {/* 排序 */}
        <div className="flex flex-col">
          <button
            type="button"
            onClick={() => onReorder(-1)}
            disabled={index === 0}
            className="text-muted hover:text-gold-200 disabled:opacity-20 transition-colors"
            aria-label="上移"
          >
            <ChevronUp size={14} />
          </button>
          <button
            type="button"
            onClick={() => onReorder(1)}
            disabled={index === total - 1}
            className="text-muted hover:text-gold-200 disabled:opacity-20 transition-colors"
            aria-label="下移"
          >
            <ChevronDown size={14} />
          </button>
        </div>

        {/* 删除 */}
        <button
          type="button"
          onClick={onRemove}
          disabled={!canRemove}
          className="text-muted hover:text-activity-play disabled:opacity-20 transition-colors"
          aria-label="删除活动"
        >
          <Trash2 size={14} />
        </button>
      </div>

      {/* 理想区间 */}
      <div className="mt-3 flex items-center gap-2 pl-12">
        <span className="text-[10px] text-muted font-mono tracking-widest uppercase">理想区间</span>
        <input
          type="number"
          inputMode="decimal"
          step={0.5}
          min={0}
          max={24}
          value={act.ideal[0]}
          onChange={(e) => {
            const v = parseFloat(e.target.value);
            if (!isNaN(v)) onUpdate({ ideal: [Math.min(v, act.ideal[1]), act.ideal[1]] });
          }}
          className="w-12 bg-transparent border-b border-gold-300/20 focus:border-gold-300/60 outline-none px-1 py-0.5 text-xs text-gold-100 font-mono text-center"
        />
        <span className="text-xs text-muted">—</span>
        <input
          type="number"
          inputMode="decimal"
          step={0.5}
          min={0}
          max={24}
          value={act.ideal[1]}
          onChange={(e) => {
            const v = parseFloat(e.target.value);
            if (!isNaN(v)) onUpdate({ ideal: [act.ideal[0], Math.max(v, act.ideal[0])] });
          }}
          className="w-12 bg-transparent border-b border-gold-300/20 focus:border-gold-300/60 outline-none px-1 py-0.5 text-xs text-gold-100 font-mono text-center"
        />
        <span className="text-xs text-muted">h</span>
        <input
          value={act.blurb}
          onChange={(e) => onUpdate({ blurb: e.target.value })}
          className="flex-1 bg-transparent border-b border-gold-300/10 focus:border-gold-300/30 outline-none px-1 py-0.5 text-xs text-muted font-serif italic ml-2"
          placeholder="一句话注解"
        />
      </div>
    </li>
  );
}

function ToggleRow({
  icon,
  label,
  desc,
  checked,
  onChange,
  compact,
}: {
  icon?: React.ReactNode;
  label: string;
  desc: string;
  checked: boolean;
  onChange: (v: boolean) => void;
  compact?: boolean;
}) {
  return (
    <label className={`flex items-center gap-3 ${compact ? "py-1" : "py-2"} cursor-pointer`}>
      {icon && <span className="text-gold-300">{icon}</span>}
      <div className="flex-1 min-w-0">
        <div className={`font-serif ${compact ? "text-sm" : "text-base"} text-ink`}>{label}</div>
        <div className="text-[11px] text-muted font-serif">{desc}</div>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative h-6 w-11 rounded-full transition-colors ${checked ? "bg-gold-300/40" : "bg-midnight-900/80"}`}
      >
        <span
          className={`absolute top-0.5 h-5 w-5 rounded-full transition-all ${checked ? "left-[22px] bg-gold-300" : "left-0.5 bg-muted"}`}
        />
      </button>
    </label>
  );
}
