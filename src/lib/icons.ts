import {
  Moon,
  Hammer,
  BookOpen,
  Sparkles,
  Heart,
  Dumbbell,
  Coffee,
  Music,
  Camera,
  Plane,
  Utensils,
  Brain,
  Palette,
  Gamepad2,
  Bike,
  Tv,
  Footprints,
  Briefcase,
  PenTool,
  Sun,
  type LucideIcon,
} from "lucide-react";

/** 图标注册表：key → lucide 组件 */
export const ICON_REGISTRY: Record<string, LucideIcon> = {
  moon: Moon,
  hammer: Hammer,
  book: BookOpen,
  sparkles: Sparkles,
  heart: Heart,
  dumbbell: Dumbbell,
  coffee: Coffee,
  music: Music,
  camera: Camera,
  plane: Plane,
  utensils: Utensils,
  brain: Brain,
  palette: Palette,
  gamepad: Gamepad2,
  bike: Bike,
  tv: Tv,
  footprints: Footprints,
  briefcase: Briefcase,
  pen: PenTool,
  sun: Sun,
};

export function getIcon(key: string): LucideIcon {
  return ICON_REGISTRY[key] ?? Sparkles;
}
