import { useState } from "react";
import { ArrowLeft, Lock, Shield, Minus, AlertTriangle, Skull, ChevronRight } from "lucide-react";
import { DIFFICULTIES, getAvailableDifficulties, getGameModeDef, isDifficultyLockedForMode, type Difficulty, type GameMode } from "../types/gameModes";
import { usePlayerStore } from "@/store/playerStore";
import { formatClock } from "@/lib/format";
import { Button } from "@/components/ui/Button";

interface DifficultySelectScreenProps {
  mode: GameMode;
  onSelect: (difficulty: Difficulty) => void;
  onBack: () => void;
  onExit: () => void;
}

const DIFFICULTY_ICONS: Record<string, typeof Shield> = {
  shield: Shield,
  minus: Minus,
  "alert-triangle": AlertTriangle,
  skull: Skull,
};

export function DifficultySelectScreen({ mode, onSelect, onBack, onExit }: DifficultySelectScreenProps) {
  const [selectedDifficulty, setSelectedDifficulty] = useState<Difficulty>(() => {
    const available = getAvailableDifficulties(mode);
    return available.includes("normal") ? "normal" : (available[0] ?? "normal");
  });
  const modeDef = getGameModeDef(mode);

  return (
    <div className="shift-overlay shift-overlay--difficulty-select" role="dialog" aria-modal="true" aria-labelledby="shift-difficulty-title">
      <div className="shift-overlay__scan" aria-hidden="true" />

      <div className="shift-card shift-card--difficulty-select">
        <div className="shift-card__top">
          <span className="mono text-primary">GLITCH // SHIFT // {modeDef.name}</span>
          <button type="button" className="shift-icon-btn" onClick={onExit} aria-label="Leave SHIFT and return to library">
            <ArrowLeft aria-hidden="true" />
          </button>
        </div>

        <h2 id="shift-difficulty-title" className="shift-card__title shift-card__title--briefing">
          DIFFICULTY
        </h2>

        <p className="shift-card__copy">
          Select the simulation intensity. Higher difficulties unlock greater rewards but demand precision.
          Some difficulties are locked for certain modes.
        </p>

        <div className="shift-difficulty-grid" role="list" aria-label="Available difficulties">
          {DIFFICULTIES.map((diffDef) => {
            const Icon = DIFFICULTY_ICONS[diffDef.icon];
            const isSelected = selectedDifficulty === diffDef.id;
            const isLocked = isDifficultyLockedForMode(diffDef.id, mode);
            // Get best times for this difficulty
            const difficultyBestTimes = usePlayerStore((state) => state.shift.difficultyBestTimes[diffDef.id]);
            const bestTimesCount = Object.keys(difficultyBestTimes).length;
            const bestTime = bestTimesCount > 0
              ? Math.min(...Object.values(difficultyBestTimes).filter((t) => t > 0))
              : null;

            return (
              <button
                key={diffDef.id}
                type="button"
                className={`shift-difficulty-card ${isSelected ? "is-selected" : ""} ${isLocked ? "is-locked" : ""}`}
                onClick={() => !isLocked && setSelectedDifficulty(diffDef.id)}
                disabled={isLocked}
                role="listitem"
                aria-selected={isSelected}
                aria-disabled={isLocked}
              >
                <div className="shift-difficulty-card__icon" style={{ "--accent-color": `var(--${diffDef.accent})` } as React.CSSProperties}>
                  <Icon aria-hidden="true" />
                </div>
                <div className="shift-difficulty-card__content">
                  <div className="shift-difficulty-card__header">
                    <span className="shift-difficulty-card__name mono">{diffDef.name}</span>
                    {isLocked && <Lock className="shift-difficulty-card__lock" aria-hidden="true" />}
                  </div>
                  <p className="shift-difficulty-card__desc">{diffDef.description}</p>
                  <div className="shift-difficulty-card__modifiers">
                    <span className={`shift-modifier ${diffDef.modifier.hazardScale > 1 ? "mod-increased" : diffDef.modifier.hazardScale < 1 ? "mod-decreased" : ""}`}>
                      Hazards: {diffDef.modifier.hazardScale === 1 ? "Standard" : diffDef.modifier.hazardScale > 1 ? "+" + Math.round((diffDef.modifier.hazardScale - 1) * 100) + "%" : Math.round((1 - diffDef.modifier.hazardScale) * 100) + "%"}
                    </span>
                    <span className={`shift-modifier ${diffDef.modifier.platformScale < 1 ? "mod-increased" : diffDef.modifier.platformScale > 1 ? "mod-decreased" : ""}`}>
                      Platforms: {diffDef.modifier.platformScale === 1 ? "Standard" : diffDef.modifier.platformScale < 1 ? "-" + Math.round((1 - diffDef.modifier.platformScale) * 100) + "%" : "+" + Math.round((diffDef.modifier.platformScale - 1) * 100) + "%"}
                    </span>
                    <span className={`shift-modifier ${diffDef.modifier.extraCheckpoints !== 0 ? "mod-increased" : ""}`}>
                      Checkpoints: {diffDef.modifier.extraCheckpoints > 0 ? "+" + diffDef.modifier.extraCheckpoints : diffDef.modifier.extraCheckpoints < 0 ? diffDef.modifier.extraCheckpoints : "Standard"}
                    </span>
                  </div>
                  {bestTime && (
                    <div className="shift-difficulty-card__best">
                      <span className="mono">Personal best:</span> {formatClock(bestTime)}
                    </div>
                  )}
                  {bestTimesCount > 0 && !bestTime && (
                    <div className="shift-difficulty-card__best text-muted">
                      {bestTimesCount} level{bestTimesCount !== 1 ? "s" : ""} completed
                    </div>
                  )}
                  {!bestTimesCount && (
                    <div className="shift-difficulty-card__best text-muted">
                      Not attempted
                    </div>
                  )}
                </div>
              </button>
            );
          })}
        </div>

        <div className="shift-card__actions">
          <Button
            variant="primary"
            size="lg"
            onClick={() => onSelect(selectedDifficulty)}
            className="btn--wide"
          >
            <ChevronRight aria-hidden="true" />
            Start Simulation
          </Button>
          <Button variant="ghost" onClick={onBack} className="btn--wide">
            <ArrowLeft aria-hidden="true" />
            Change mode
          </Button>
          <Button variant="quiet" onClick={onExit} className="btn--wide">
            <ArrowLeft aria-hidden="true" />
            Back to library
          </Button>
        </div>

        <p className="shift-briefing__note mono">
          Difficulty affects hazard size, platform size, checkpoint count, and chaos modifiers.
          Records are tracked per difficulty.
        </p>
      </div>
    </div>
  );
}