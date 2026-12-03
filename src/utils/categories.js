import {
  CalendarDays,
  Music2,
  Sparkles,
  Briefcase,
  Cpu,
  Palette,
  Trophy,
  Coffee,
  HeartHandshake,
  GraduationCap,
} from "lucide-react";

const CATEGORY_ICONS = {
  music: Music2,
  nightlife: Sparkles,
  business: Briefcase,
  technology: Cpu,
  arts: Palette,
  sports: Trophy,
  food: Coffee,
  community: HeartHandshake,
  education: GraduationCap,
  other: CalendarDays,
};

export function categoryIcon(category) {
  return CATEGORY_ICONS[String(category || "").toLowerCase()] || CalendarDays;
}
