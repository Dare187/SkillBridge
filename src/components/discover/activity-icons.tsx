import {
  CalendarDays,
  ChartColumn,
  Clapperboard,
  Code,
  GraduationCap,
  HandHeart,
  Megaphone,
  Palette,
  ShoppingBag,
  Sparkles,
  Wrench,
  type LucideIcon,
} from "lucide-react";

export const activityIcons: Record<string, LucideIcon> = {
  selling: ShoppingBag,
  content: Clapperboard,
  design: Palette,
  events: CalendarDays,
  teaching: GraduationCap,
  software: Code,
  social: Megaphone,
  volunteer: HandHeart,
  data: ChartColumn,
  repair: Wrench,
  other: Sparkles,
};
