import { useState } from "react";
import { Bookmark, Trash2, X } from "lucide-react";
import { BUILTIN_PRESETS } from "@/lib/presets";
import { useDialStore } from "@/store/useDialStore";
import { cn } from "@/lib/utils";
import type { Preset } from "@/types";

interface Props {
  currentBoundaries: number[];
  currentActivities: { id: string }[];
}

/** 预设方案：内置 + 自定义，可保存当前为预设 */
export default function PresetBar({ currentBoundaries, currentActivities }: Props) {
  const customPresets = useDialStore((s) => s.customPresets);
  const applyPreset = useDialStore((s) => s.applyPreset);
  const removePreset = useDialStore((s) => s.removePreset);
  const saveCurrentAsPreset = useDialStore((s) => s.saveCurrentAsPreset);
  const reset = useDialStore((s) => s.reset);
  const [saving, setSaving] = useState(false);
  const [name, setName] = useState("");
  const [tagline, setTagline] = useState("");

  const allPresets: Preset[] = [...BUILTIN_PRESETS, ...customPresets];

  function handleSave() {
    if (!name.trim()) return;
    saveCurrentAsPreset(name.trim(), tagline.trim() || "我的节奏");
    setName("");
    setTagline("");
    setSaving(false);
  }

  function isPresetActive(p: Preset): boolean {
    if (p.boundaries.length !== currentBoundaries.length) return false;
    if (p.activities.length !== currentActivities.length) return false;
    return p.boundaries.every((b, i) => b === currentBoundaries[i]);
  }

  return (
    <div className="panel rounded-2xl p-4 sm:p-5">
      <header className="flex items-baseline justify-between mb-3">
        <h3 className="font-display text-base sm:text-lg text-gold-100">节奏预设</h3>
        <button
          type="button"
          onClick={() => setSaving((v) => !v)}
          className="text-[10px] text-gold-300 hover:text-gold-200 font-mono tracking-widest uppercase flex items-center gap-1 transition-colors"
        >
          <Bookmark size={11} /> 存为预设
        </button>
      </header>

      {saving && (
        <div className="mb-3 rounded-lg border border-gold-300/25 bg-midnight-900/50 p-3 space-y-2 animate-fade-up">
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="预设名称（如：周末模式）"
            className="w-full bg-transparent border-b border-gold-300/30 focus:border-gold-300/70 outline-none px-1 py-1 text-sm text-ink font-serif placeholder:text-muted/50"
            autoFocus
          />
          <input
            value={tagline}
            onChange={(e) => setTagline(e.target.value)}
            placeholder="一句话描述（可选）"
            className="w-full bg-transparent border-b border-gold-300/20 focus:border-gold-300/50 outline-none px-1 py-1 text-xs text-muted font-serif placeholder:text-muted/40"
          />
          <div className="flex gap-2 pt-1">
            <button
              type="button"
              onClick={handleSave}
              disabled={!name.trim()}
              className="btn-gold rounded px-3 py-1 text-xs font-mono disabled:opacity-40"
            >
              保存
            </button>
            <button
              type="button"
              onClick={() => setSaving(false)}
              className="text-xs text-muted hover:text-ink px-2 py-1 flex items-center gap-1"
            >
              <X size={11} /> 取消
            </button>
          </div>
        </div>
      )}

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {allPresets.map((p) => {
          const active = isPresetActive(p);
          return (
            <button
              key={p.id}
              type="button"
              onClick={() => applyPreset(p)}
              className={cn(
                "btn-gold group relative rounded-lg px-3 py-2.5 sm:py-3 text-left transition-all",
                active && "ring-1 ring-gold-300 shadow-glow",
              )}
            >
              <div className="font-serif text-sm text-gold-100 leading-tight">{p.name}</div>
              <div className="mt-1 text-[10px] text-muted font-serif italic leading-snug">{p.tagline}</div>
              {active && (
                <span className="absolute top-1.5 right-1.5 h-1.5 w-1.5 rounded-full bg-gold-300 shadow-glow" />
              )}
              {!p.builtin && (
                <span
                  role="button"
                  tabIndex={0}
                  onClick={(e) => {
                    e.stopPropagation();
                    removePreset(p.id);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.stopPropagation();
                      e.preventDefault();
                      removePreset(p.id);
                    }
                  }}
                  className="absolute bottom-1 right-1 opacity-0 group-hover:opacity-100 text-muted hover:text-activity-play transition-opacity p-1 cursor-pointer"
                  aria-label="删除预设"
                >
                  <Trash2 size={11} />
                </span>
              )}
            </button>
          );
        })}
      </div>
      <button
        type="button"
        onClick={reset}
        className="mt-3 w-full text-[11px] text-muted hover:text-gold-200 font-mono tracking-widest uppercase transition-colors"
      >
        ↺ 恢复默认
      </button>
    </div>
  );
}
