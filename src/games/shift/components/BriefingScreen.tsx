import React from "react";
import { ArrowLeft, ArrowRight, Check, Lock, Sparkles, Timer, Target, Zap, Layers, HeartPulse, Heart, FlipHorizontal2, Compass } from "lucide-react";
import type { ShiftLevel } from "../levels/types";
import { SHIFT_LEVELS } from "../levels/levels";
import { usePlayerStore } from "@/store/playerStore";
import { formatClock } from "@/lib/format";
import { getAvailableDifficulties, getGameModeDef, type GameMode, type Difficulty } from "../types/gameModes";

interface BriefingScreenProps {
  level: ShiftLevel;
  mode: GameMode;
  difficulty: Difficulty;
  onSelect: (index: number) => void;
  onStart: () => void;
  onExit: () => void;
}

const MODE_ICONS: Record<GameMode, typeof Timer> = {
  campaign: Layers,
  "time-attack": Timer,
  precision: Target,
  chaos: Zap,
  survival: HeartPulse,
  speedrun: Timer,
  "one-life": Heart,
  mirror: FlipHorizontal2,
  exploration: Compass,
};

const MODE_NAMES: Record<GameMode, string> = {
  campaign: "CAMPAIGN",
  "time-attack": "TIME ATTACK",
  precision: "PRECISION",
  chaos: "CHAOS",
  survival: "SURVIVAL",
  speedrun: "SPEEDRUN",
  "one-life": "ONE LIFE",
  mirror: "MIRROR",
  exploration: "EXPLORATION",
};

export function BriefingScreen({ level, mode, difficulty, onSelect, onStart, onExit }: BriefingScreenProps) {
  const modeProgress = usePlayerStore((state) => state.shift.modes[mode]);
  const difficultyBestTimes = usePlayerStore((state) => state.shift.difficultyBestTimes[difficulty]);
  const furthestModeUnlocked = modeProgress?.furthestUnlocked ?? 0;
  const best = modeProgress?.bestTimes[level.id];
  const diffBest = difficultyBestTimes[level.id];
  const cleared = modeProgress?.completedLevels.includes(level.id) ?? false;
  const medal = modeProgress?.medals[level.id];
  const score = modeProgress?.bestScores[level.id];
  const modeDef = getGameModeDef(mode);
  const availableDifficulties = getAvailableDifficulties(mode);

  return (
    <div className="shift-overlay shift-overlay--briefing" role="dialog" aria-modal="true" aria-labelledby="shift-briefing-title">
      <div className="shift-overlay__scan" aria-hidden="true" />

      <div className="shift-card shift-card--briefing">
        <div className="shift-card__top">
          <span className="mono text-primary">
            GLITCH // SHIFT // {MODE_NAMES[mode]} // {difficulty.toUpperCase()}
          </span>
          <button type="button" className="shift-icon-btn" onClick={onExit} aria-label="Change difficulty">
            <ArrowLeft aria-hidden="true" />
          </button>
        </div>

        <div className="shift-briefing__grid">
          <div className="shift-briefing__main">
            <div className="shift-briefing__header">
              <span className="shift-briefing__index mono">
                CHAMBER {String(level.index + 1).padStart(2, "0")} / {String(SHIFT_LEVELS.length).padStart(2, "0")}
              </span>

              <h2 id="shift-briefing-title" className="shift-card__title shift-card__title--briefing">
                {level.name}
              </h2>

              <span className="shift-briefing__codename mono">{level.codename}</span>

              <div className="shift-briefing__mode-badge" style={{ "--accent-color": `var(--${getModeAccent(mode)})` } as React.CSSProperties}>
                {React.createElement(MODE_ICONS[mode], { "aria-hidden": "true" })}
                <span className="mono">{MODE_NAMES[mode]}</span>
                <span className="mono text-muted">{difficulty}</span>
              </div>
            </div>

            <p className="shift-card__copy">{level.brief}</p>

            <div className="shift-hint">
              <Sparkles aria-hidden="true" />
              <div>
                <span className="mono">Protocol hint</span>
                <p>{level.hint}</p>
              </div>
            </div>

            <dl className="shift-briefing__meta">
              <div>
                <dt className="mono">Fragments</dt>
                <dd>{level.fragments.length}</dd>
              </div>
              <div>
                <dt className="mono">Checkpoints</dt>
                <dd>{level.checkpoints.length}</dd>
              </div>
              <div>
                <dt className="mono">
                  <Timer aria-hidden="true" />
                  Best ({difficulty})
                </dt>
                <dd>{diffBest && diffBest > 0 ? formatClock(diffBest) : best && best > 0 ? formatClock(best) : "—"}</dd>
              </div>
            </dl>

            {score && mode !== "campaign" && (
              <div className="shift-briefing__score">
                <span className="mono">Best Score</span>
                <span className="mono text-accent">{score.toLocaleString()}</span>
              </div>
            )}

            {medal && medal !== "none" && (
              <div className={`shift-medal shift-medal--${medal}`}>
                <span className="mono">Medal: {medal.toUpperCase()}</span>
              </div>
            )}

            <div className="shift-card__actions">
              <button type="button" className="btn btn--primary btn--lg" onClick={onStart} autoFocus>
                {cleared ? "Re-enter chamber" : "Enter chamber"}
                <ArrowRight aria-hidden="true" />
              </button>
              <button type="button" className="btn btn--quiet" onClick={onExit}>
                <ArrowLeft aria-hidden="true" />
                Change difficulty
              </button>
            </div>

            <div className="shift-briefing__controls">
              <span>
                <kbd className="kbd">W</kbd>
                <kbd className="kbd">A</kbd>
                <kbd className="kbd">S</kbd>
                <kbd className="kbd">D</kbd>
                move
              </span>
              <span>
                <kbd className="kbd">SPACE</kbd>
                jump
              </span>
              <span>
                <kbd className="kbd">Q</kbd>
                gravity
              </span>
              <span>
                <kbd className="kbd">R</kbd>
                restart
              </span>
              <span>
                <kbd className="kbd">ESC</kbd>
                pause
              </span>
            </div>

            <p className="shift-briefing__note mono">
              Progress, best times and settings are stored locally in this browser. No account, no network.
            </p>
          </div>

          <aside className="shift-briefing__aside" aria-label="Chamber manifest">
            <span className="mono shift-card__label">Chamber manifest</span>

            <div className="shift-briefing__list">
              {SHIFT_LEVELS.map((entry) => {
                const unlocked = entry.index <= furthestModeUnlocked;
                const done = modeProgress?.completedLevels.includes(entry.id) ?? false;
                const entryBest = modeProgress?.bestTimes[entry.id];
                const entryMedal = modeProgress?.medals[entry.id];
                const entryStars = modeProgress?.stars?.[entry.id];

                return (
                  <button
                    key={entry.id}
                    type="button"
                    className={`shift-manifest ${entry.id === level.id ? "is-active" : ""} ${
                      unlocked ? "" : "is-locked"
                    }`}
                    onClick={() => unlocked && onSelect(entry.index)}
                    disabled={!unlocked}
                  >
                    <span className="shift-manifest__index mono">
                      {String(entry.index + 1).padStart(2, "0")}
                    </span>
                    <span className="shift-manifest__name">
                      {entry.name}
                      <i>{entry.codename}</i>
                    </span>
                    <span className="shift-manifest__state mono">
                      {!unlocked ? (
                        <>
                          <Lock aria-hidden="true" />
                          Locked
                        </>
                      ) : done ? (
                        entryBest && entryBest > 0 ? (
                          <>
                            {formatClock(entryBest)}
                            {entryMedal && entryMedal !== "none" && <span className="text-accent"> • {entryMedal}</span>}
                            {entryStars ? <span className="text-accent"> • {entryStars}/3</span> : null}
                          </>
                        ) : (
                          <>
                            <Check aria-hidden="true" />
                            Cleared
                          </>
                        )
                      ) : entry.index === level.index ? (
                        "Selected"
                      ) : (
                        "Open"
                      )}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="shift-briefing__aside-note">
              <span className="mono text-accent">Mode: {MODE_NAMES[mode]}</span>
              <p>
                {mode === "campaign" && "Clear chambers sequentially to unlock the next. Progress tracked globally."}
                {mode === "time-attack" && "Race the clock. Best times saved per difficulty. Par time: 60s."}
                {mode === "precision" && "Deaths count against you. Earn gold/silver/bronze medals for clean runs."}
                {mode === "chaos" && "Dynamic modifiers each run. Adapt to gravity locks, moving platforms, and more."}
                {mode === "survival" && "Stay alive while hazards intensify. Reach the survival target, then use the exit."}
                {mode === "speedrun" && "Clear all 12 chambers on one continuous clock. Your complete-run best is tracked separately."}
                {mode === "one-life" && "Any reset terminates the run. Checkpoints are disabled, so every gravity shift matters."}
                {mode === "mirror" && "Horizontal movement and gravity selection are mirrored. Relearn each route through the reflected axis."}
                {mode === "exploration" && "The portal remains sealed until every fragment in the chamber is collected."}
              </p>
              <div className="shift-briefing__mode-rules">
                <div>
                  <span className="mono">Objective</span>
                  <p>{modeDef.objective}</p>
                </div>
                <div>
                  <span className="mono">Special rule</span>
                  <p>{modeDef.rule}</p>
                </div>
                <div>
                  <span className="mono">Available difficulties</span>
                  <p>{availableDifficulties.map((entry) => entry.toUpperCase()).join(" / ")}</p>
                </div>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}

function getModeAccent(mode: GameMode): "violet" | "cyan" | "lime" | "danger" {
  switch (mode) {
    case "campaign": return "violet";
    case "time-attack": return "cyan";
    case "precision": return "lime";
    case "chaos": return "danger";
    case "survival": return "danger";
    case "speedrun": return "cyan";
    case "one-life": return "danger";
    case "mirror": return "violet";
    case "exploration": return "lime";
  }
}