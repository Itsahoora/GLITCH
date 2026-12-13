import { ArrowLeft, ArrowRight, Check, Lock, Sparkles, Timer } from "lucide-react";
import type { ShiftLevel } from "../levels/types";
import { SHIFT_LEVELS } from "../levels/levels";
import { usePlayerStore } from "@/store/playerStore";
import { formatClock } from "@/lib/format";

interface BriefingScreenProps {
  level: ShiftLevel;
  onSelect: (index: number) => void;
  onStart: () => void;
  onExit: () => void;
}

export function BriefingScreen({ level, onSelect, onStart, onExit }: BriefingScreenProps) {
  const completedLevels = usePlayerStore((state) => state.shift.completedLevels);
  const bestTimes = usePlayerStore((state) => state.shift.bestTimes);
  const furthestUnlocked = usePlayerStore((state) => state.shift.furthestUnlocked);
  const best = bestTimes[level.id];
  const cleared = completedLevels.includes(level.id);

  return (
    <div className="shift-overlay shift-overlay--briefing" role="dialog" aria-modal="true" aria-labelledby="shift-briefing-title">
      <div className="shift-overlay__scan" aria-hidden="true" />

      <div className="shift-card shift-card--briefing">
        <div className="shift-card__top">
          <span className="mono text-primary">
            GLITCH // SHIFT // SIMULATION BUILD 0.1
          </span>
          <button type="button" className="shift-icon-btn" onClick={onExit} aria-label="Leave SHIFT and return to library">
            <ArrowLeft aria-hidden="true" />
          </button>
        </div>

        <div className="shift-briefing__grid">
          <div className="shift-briefing__main">
            <span className="shift-briefing__index mono">
              CHAMBER {String(level.index + 1).padStart(2, "0")} / {String(SHIFT_LEVELS.length).padStart(2, "0")}
            </span>

            <h2 id="shift-briefing-title" className="shift-card__title shift-card__title--briefing">
              {level.name}
            </h2>

            <span className="shift-briefing__codename mono">{level.codename}</span>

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
                  Best time
                </dt>
                <dd>{best && best > 0 ? formatClock(best) : "—"}</dd>
              </div>
            </dl>

            <div className="shift-card__actions">
              <button type="button" className="btn btn--primary btn--lg" onClick={onStart} autoFocus>
                {cleared ? "Re-enter chamber" : "Enter chamber"}
                <ArrowRight aria-hidden="true" />
              </button>
              <button type="button" className="btn btn--quiet" onClick={onExit}>
                <ArrowLeft aria-hidden="true" />
                Back to library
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
                const unlocked = entry.index <= furthestUnlocked;
                const done = completedLevels.includes(entry.id);
                const entryBest = bestTimes[entry.id];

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
                          formatClock(entryBest)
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
              <span className="mono text-accent">Milestone 01</span>
              <p>
                Four test chambers are wired end to end. Clear one chamber to unlock the next. This is a vertical slice,
                not a fake storefront.
              </p>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
