import {
  Crosshair,
  Database,
  Gauge,
  Layers,
  Orbit,
  Sparkles,
  TimerReset,
  Zap,
  type LucideIcon,
} from "lucide-react";
import type { AchievementIconKey } from "@/lib/achievements";

const ICONS: Record<AchievementIconKey, LucideIcon> = {
  target: Crosshair,
  orbit: Orbit,
  sparkles: Sparkles,
  database: Database,
  timer: TimerReset,
  layers: Layers,
  gauge: Gauge,
  zap: Zap,
};

export function AchievementIcon({ icon }: { icon: AchievementIconKey }) {
  const Icon = ICONS[icon];
  return <Icon aria-hidden="true" />;
}
