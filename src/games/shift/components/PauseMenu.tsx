import { ChevronRight, Home, Lock, RotateCcw, SlidersHorizontal, X } from "lucide-react";
import type { ShiftLevel } from "../levels/types";
import { useShiftRuntime } from "../store/shiftRuntime";
import { usePlayerStore } from "@/store/playerStore";
import { formatClock } from "@/lib/format";
import { SHIFT_LEVELS } from "../levels/levels";

interface PauseMenuProps {
  level: ShiftLevel;
  onResume: () => void;
  onRestart: () => void;
  onSelect: (index: number) => void;
  onExit: () => void;
}

export function PauseMenu({ level, onResume, onRestart, onSelect, onExit }: PauseMenuProps) {
  const elapsedMs = useShiftRuntime((state) => state.elapsedMs);
  const deaths = useShiftRuntime((state) => state.deaths);
  const fragments = useShiftRuntime((state) => state.fragments);
  const totalFragments = useShiftRuntime((state) => state.totalFragments);
  const furthestUnlocked = usePlayerStore((state) => state.shift.furthestUnlocked);

  return (
    <div className="shift-overlay" role="dialog" aria-modal="true" aria-labelledby="shift-pause-title">
      <div className="shift-overlay__scan" aria-hidden="true" />

      <div className="shift-card shift-card--pause">
        <div className="shift-card__top">
          <span className="mono text-primary">SIMULATION SUSPENDED</span>
          <button type="button" className="shift-icon-btn" onClick={onResume} aria-label="Resume SHIFT">
            <X aria-hidden="true" />
          </button>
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
              const locked = entry.index > furthestUnlocked;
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
