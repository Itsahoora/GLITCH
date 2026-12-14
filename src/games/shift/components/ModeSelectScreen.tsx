import { useState } from "react";
import { ArrowLeft, Check, Lock, Timer, Target, Zap, Layers, ChevronRight, HeartPulse, Heart, FlipHorizontal2, Compass } from "lucide-react";
import { DIFFICULTIES, GAME_MODES, getAvailableDifficulties, type GameMode } from "../types/gameModes";
import { usePlayerStore } from "@/store/playerStore";
import { formatClock } from "@/lib/format";
import { Button } from "@/components/ui/Button";

interface ModeSelectScreenProps {
  onSelect: (mode: GameMode) => void;
  onExit: () => void;
}

const MODE_ICONS: Record<string, typeof Timer> = {
  timer: Timer,
  target: Target,
  zap: Zap,
  layers: Layers,
  "heart-pulse": HeartPulse,
  heart: Heart,
  "flip-horizontal": FlipHorizontal2,
  compass: Compass,
};

const MODE_SUMMARIES: Record<GameMode, string> = {
  campaign: "Clear chambers in sequence and unlock the full route.",
  "time-attack": "Beat the clock and set a personal best per chamber.",
  precision: "Earn medals for clean, controlled runs.",
  chaos: "Adapt to changing gravity and hazard conditions.",
  survival: "Outlast hazards as they intensify.",
  speedrun: "Clear all 12 chambers on one continuous clock.",
  "one-life": "Reach the exit without checkpoints or retries.",
  mirror: "Navigate altered movement and gravity.",
  exploration: "Find every fragment before opening the portal.",
};

export function ModeSelectScreen({ onSelect, onExit }: ModeSelectScreenProps) {
  const [selectedMode, setSelectedMode] = useState<GameMode>("campaign");
  const modes = GAME_MODES;
  const selectedDef = modes.find((mode) => mode.id === selectedMode) ?? modes[0];
  const selectedProgress = usePlayerStore((state) => state.shift.modes[selectedMode]);
  const speedrunBestTime = usePlayerStore((state) => state.shift.speedrunBestTime);
  const selectedBestTimes = Object.values(selectedProgress?.bestTimes ?? {}).filter((time) => time > 0);
  const selectedBest =
    selectedMode === "speedrun"
      ? speedrunBestTime > 0 ? speedrunBestTime : null
      : selectedBestTimes.length > 0 ? Math.min(...selectedBestTimes) : null;
  const availableDifficulties = getAvailableDifficulties(selectedMode);

  return (
    <div className="shift-overlay shift-overlay--mode-select" role="dialog" aria-modal="true" aria-labelledby="shift-mode-title">
      <div className="shift-overlay__scan" aria-hidden="true" />

      <div className="shift-card shift-card--mode-select">
        <div className="shift-card__top">
          <span className="mono text-primary">GLITCH // SHIFT // MODE SELECT</span>
          <button type="button" className="shift-icon-btn" onClick={onExit} aria-label="Leave SHIFT and return to library">
            <ArrowLeft aria-hidden="true" />
          </button>
        </div>

        <h2 id="shift-mode-title" className="shift-card__title shift-card__title--briefing">
          SELECT PROTOCOL
        </h2>

        <p className="shift-card__copy">
          Select a protocol, inspect its rules, then choose a difficulty.
        </p>

        <div className="shift-mode-layout">
          <div className="shift-mode-grid" role="list" aria-label="Available protocols">
            {modes.map((modeDef, index) => {
              const Icon = MODE_ICONS[modeDef.icon];
              const isSelected = selectedMode === modeDef.id;
              const modeProgress = usePlayerStore((state) => state.shift.modes[modeDef.id]);
              const completed = modeProgress?.completedLevels.length ?? 0;
              const bestTime = Object.values(modeProgress?.bestTimes ?? {})
                .filter((time) => time > 0)
                .sort((a, b) => a - b)[0];

              return (
                <button
                  key={modeDef.id}
                  type="button"
                  className={`shift-mode-card ${isSelected ? "is-selected" : ""}`}
                  onClick={() => setSelectedMode(modeDef.id)}
                  role="listitem"
                  aria-selected={isSelected}
                  style={{ "--accent-color": `var(--${modeDef.accent})` } as React.CSSProperties}
                >
                  <div className="shift-mode-card__topline">
                    <span className="shift-mode-card__index mono">{String(index + 1).padStart(2, "0")}</span>
                    <span className="shift-mode-card__category mono">{modeDef.category}</span>
                  </div>
                  <div className="shift-mode-card__identity">
                    <div className="shift-mode-card__icon">
                      <Icon aria-hidden="true" />
                    </div>
                    <span className="shift-mode-card__name mono">{modeDef.name}</span>
                  </div>
                  <p className="shift-mode-card__desc">{MODE_SUMMARIES[modeDef.id]}</p>
                  <div className="shift-mode-card__stats">
                    {completed > 0 ? (
                      <span className="shift-mode-card__stat">
                        <Check aria-hidden="true" /> {completed}/12 cleared
                      </span>
                    ) : (
                      <span className="shift-mode-card__stat text-muted">Not started</span>
                    )}
                    {bestTime ? (
                      <span className="shift-mode-card__stat">
                        <Timer aria-hidden="true" /> {formatClock(bestTime)}
                      </span>
                    ) : null}
                  </div>
                </button>
              );
            })}
          </div>

          <aside
            className="shift-mode-detail"
            style={{ "--accent-color": `var(--${selectedDef.accent})` } as React.CSSProperties}
            aria-live="polite"
          >
            <div className="shift-mode-detail__top">
              <span className="mono text-muted">Selected protocol</span>
              <span className="shift-mode-detail__category mono">{selectedDef.category}</span>
            </div>
            <div className="shift-mode-detail__identity">
              {(() => {
                const Icon = MODE_ICONS[selectedDef.icon];
                return <Icon aria-hidden="true" />;
              })()}
              <h3>{selectedDef.name}</h3>
            </div>
            <p className="shift-mode-detail__description">{selectedDef.description}</p>
            <div className="shift-mode-detail__blocks">
              <div>
                <span className="mono">Objective</span>
                <p>{selectedDef.objective}</p>
              </div>
              <div>
                <span className="mono">Special rule</span>
                <p>{selectedDef.rule}</p>
              </div>
            </div>
            <div className="shift-mode-detail__compatibility">
              <span className="mono">Difficulties</span>
              <div>
                {DIFFICULTIES.map((difficulty) =>
                  availableDifficulties.includes(difficulty.id) ? (
                    <span key={difficulty.id} className="shift-mode-detail__difficulty">
                      {difficulty.name}
                    </span>
                  ) : (
                    <span key={difficulty.id} className="shift-mode-detail__difficulty is-disabled">
                      <Lock aria-hidden="true" /> {difficulty.name}
                    </span>
                  ),
                )}
              </div>
            </div>
            <div className="shift-mode-detail__progress">
              <span className="mono">Personal record</span>
              <strong>{selectedBest ? formatClock(selectedBest) : "Not set"}</strong>
              <small>{selectedProgress?.completedLevels.length ?? 0} of 12 chambers cleared</small>
            </div>
            <Button variant="primary" size="lg" block onClick={() => onSelect(selectedMode)}>
              Configure {selectedDef.name}
              <ChevronRight aria-hidden="true" />
            </Button>
          </aside>
        </div>

        <div className="shift-card__actions shift-mode-footer">
          <Button variant="quiet" onClick={onExit}>
            <ArrowLeft aria-hidden="true" />
            Back to library
          </Button>
        </div>
      </div>
    </div>
  );
}