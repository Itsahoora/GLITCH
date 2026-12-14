import { ChevronRight, Home, Lock, RotateCcw, SlidersHorizontal, X, Timer, Layers, Target, Zap, HeartPulse, Heart, FlipHorizontal2, Compass } from "lucide-react";
import type { ShiftLevel } from "../levels/types";
import { useShiftRuntime } from "../store/shiftRuntime";
import { usePlayerStore } from "@/store/playerStore";
import { formatClock } from "@/lib/format";
import { SHIFT_LEVELS } from "../levels/levels";
import type { GameMode, Difficulty } from "../types/gameModes";

interface PauseMenuProps {
  level: ShiftLevel;
  mode: GameMode;
  difficulty: Difficulty;
  onResume: () => void;
  onRestart: () => void;
  onSelect: (index: number) => void;
  onExit: () => void;
}

const MODE_ICONS: Record<GameMode, typeof Layers> = {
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

export function PauseMenu({ level, mode, difficulty, onResume, onRestart, onSelect, onExit }: PauseMenuProps) {
  const elapsedMs = useShiftRuntime((state) => state.elapsedMs);
  const deaths = useShiftRuntime((state) => state.deaths);
  const fragments = useShiftRuntime((state) => state.fragments);
  const totalFragments = useShiftRuntime((state) => state.totalFragments);
  const gravity = useShiftRuntime((state) => state.gravity);
  const ModeIcon = MODE_ICONS[mode];

  // Get mode-specific furthest unlocked
  const modeProgress = usePlayerStore((state) => state.shift.modes[mode]);
  const furthestModeUnlocked = modeProgress?.furthestUnlocked ?? 0;

  return (
    <div className="shift-overlay" role="dialog" aria-modal="true" aria-labelledby="shift-pause-title">
      <div className="shift-overlay__scan" aria-hidden="true" />

      <div className="shift-card shift-card--pause" style={{ "--accent-color": `var(--${getModeAccent(mode)})` } as React.CSSProperties}>
        <div className="shift-card__top">
          <span className="mono text-primary">SIMULATION SUSPENDED</span>
          <button type="button" className="shift-icon-btn" onClick={onResume} aria-label="Resume SHIFT">
            <X aria-hidden="true" />
          </button>
        </div>

        <div className="shift-pause__mode-info">
          <ModeIcon className="shift-pause__mode-icon" aria-hidden="true" />
          <div>
            <span className="shift-pause__mode-name mono">{MODE_NAMES[mode]}</span>
            <span className="shift-pause__difficulty mono text-muted">{difficulty.toUpperCase()}</span>
          </div>
        </div>

        <h2 id="shift-pause-title" className="shift-card__title">
          PAUSED
        </h2>

        <p className="shift-card__copy">
          Chamber {String(level.index + 1).padStart(2, "0")} — {level.name}. Physics is frozen. Resume when ready.
        </p>

        <dl className="shift-readout">
          <div>
            <dt className="mono">Run time</dt>
            <dd>{formatClock(elapsedMs)}</dd>
          </div>
          <div>
            <dt className="mono">Resets</dt>
            <dd>{String(deaths).padStart(2, "0")}</dd>
          </div>
          <div>
            <dt className="mono">Fragments</dt>
            <dd>
              {fragments}
              <i>/{totalFragments}</i>
            </dd>
          </div>
          <div>
            <dt className="mono">Gravity</dt>
            <dd>{["DOWN", "LEFT", "UP", "RIGHT"][gravity]}</dd>
          </div>
        </dl>

        <div className="shift-card__actions">
          <button type="button" className="btn btn--primary btn--lg" onClick={onResume}>
            <ChevronRight aria-hidden="true" />
            Resume simulation
          </button>
          <button type="button" className="btn btn--ghost" onClick={onRestart}>
            <RotateCcw aria-hidden="true" />
            Restart chamber
          </button>
        </div>

        <div className="shift-card__section">
          <span className="mono shift-card__label">
            <SlidersHorizontal aria-hidden="true" />
            Chamber select
          </span>
          <div className="shift-chamber-list">
            {SHIFT_LEVELS.map((entry) => {
              const locked = entry.index > furthestModeUnlocked;
              return (
                <button
                  key={entry.id}
                  type="button"
                  disabled={locked}
                  className={`shift-chamber-list__item ${entry.id === level.id ? "is-active" : ""} ${
                    locked ? "is-locked" : ""
                  }`}
                  onClick={() => onSelect(entry.index)}
                >
                  <span className="mono">{String(entry.index + 1).padStart(2, "0")}</span>
                  <span>{entry.name}</span>
                  <i aria-hidden="true">
                    {entry.id === level.id ? "ACTIVE" : locked ? "LOCKED" : "JUMP"}
                  </i>
                  {locked ? <Lock aria-hidden="true" className="shift-chamber-list__lock" /> : null}
                </button>
              );
            })}
          </div>
        </div>

        <div className="shift-card__footer">
          <span className="shift-controls-inline">
            <kbd className="kbd">ESC</kbd> resume
          </span>
          <button type="button" className="btn btn--quiet btn--sm" onClick={onExit}>
            <Home aria-hidden="true" />
            Leave SHIFT
          </button>
        </div>
      </div>
    </div>
  );
}