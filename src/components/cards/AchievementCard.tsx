import { Check } from "lucide-react";
import type { AchievementDef } from "@/lib/achievements";
import { AchievementIcon } from "@/components/ui/AchievementIcon";

interface AchievementCardProps {
  achievement: AchievementDef;
  unlockedAt?: number;
}

export function AchievementCard({ achievement, unlockedAt }: AchievementCardProps) {
  const unlocked = Boolean(unlockedAt);

  return (
    <article className={`achievement ${unlocked ? "is-unlocked" : ""}`}>
      <div className="achievement__icon">
        <AchievementIcon icon={achievement.icon} />
      </div>
      <div className="achievement__body">
        <h4 className="achievement__name">{achievement.name}</h4>
        <p className="achievement__desc">{achievement.description}</p>
        <span className="achievement__status">
          {unlocked ? (
            <>
              <Check size={9} aria-hidden="true" style={{ display: "inline", marginRight: 4 }} />
              UNLOCKED // {new Date(unlockedAt ?? 0).toLocaleDateString("en-US").toUpperCase()}
            </>
          ) : (
            <>LOCKED // {achievement.hint}</>
          )}
        </span>
      </div>
    </article>
  );
}
