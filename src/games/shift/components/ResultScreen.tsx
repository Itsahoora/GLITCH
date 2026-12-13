import { ArrowRight, Hexagon, Home, RotateCcw, Skull, Sparkles, Timer } from "lucide-react";
import type { ShiftLevel } from "../levels/types";
import type { ShiftChamberResult } from "@/types/player";
import { formatClock } from "@/lib/format";

interface ResultScreenProps {
  level: ShiftLevel;
  result: ShiftChamberResult;
  isBest: boolean;
  previousBest: number | undefined;
  hasNext: boolean;
  campaignComplete: boolean;
  onNext: () => void;
  onRetry: () => void;
  onExit: () => void;
}

export function ResultScreen({
  level,
  result,
  isBest,
  previousBest,
  hasNext,
  campaignComplete,
  onNext,
  onRetry,
  onExit,
}: ResultScreenProps) {
  const totalFragments = level.fragments.length;
  const clean = result.deaths === 0;

  return (
    <div className="shift-overlay" role="dialog" aria-modal="true" aria-labelledby="shift-result-title">
      <div className="shift-overlay__scan" aria-hidden="true" />

      <div className={`shift-card shift-card--result ${campaignComplete ? "is-final" : ""}`}>
        <div className="shift-card__top">
          <span className="mono text-accent">
            {campaignComplete ? "CAMPAIGN COMPLETE" : "CHAMBER CLEARED"}
          </span>
          <span className="mono shift-card__stamp">{level.codename}</span>
        </div>

        <h2 id="shift-result-title" className="shift-card__title">
          {campaignComplete ? "INVERSION PROTOCOL COMPLETE" : "SIGNAL RECOVERED"}
        </h2>

        <p className="shift-card__copy">
          {campaignComplete
            ? "All four chambers are stable. The simulation is holding — for now."
            : `Chamber ${String(level.index + 1).padStart(2, "0")} — ${level.name} closed. The next chamber is now unlocked.`}
        </p>

        {isBest ? (
          <div className="shift-best">
            <Sparkles aria-hidden="true" />
            <div>
              <strong>NEW PERSONAL BEST</strong>
              <span>
                {previousBest && previousBest > 0
                  ? `Previous record ${formatClock(previousBest)}`
                  : "First recorded clear for this chamber"}
              </span>
            </div>
          </div>
        ) : null}

        <dl className="shift-readout shift-readout--result">
          <div>
            <dt className="mono">
              <Timer aria-hidden="true" />
              Clear time
            </dt>
            <dd>{formatClock(result.timeMs)}</dd>
          </div>
          <div>
            <dt className="mono">
              <Skull aria-hidden="true" />
              Resets
            </dt>
            <dd>{String(result.deaths).padStart(2, "0")}</dd>
          </div>
          <div>
            <dt className="mono">
              <Hexagon aria-hidden="true" />
              Fragments
            </dt>
            <dd>
              {result.fragments}
              <i>/{totalFragments}</i>
            </dd>
          </div>
        </dl>

        <div className="shift-badges">
          {clean ? <span className="shift-badge shift-badge--clean">CLEAN CLEAR</span> : null}
          {result.fragments === totalFragments ? (
            <span className="shift-badge shift-badge--data">FULL DATA SET</span>
          ) : null}
          {result.timeMs < 60_000 ? <span className="shift-badge shift-badge--time">SUB-60</span> : null}
        </div>

        <div className="shift-card__actions">
          {hasNext ? (
            <button type="button" className="btn btn--primary btn--lg" onClick={onNext}>
              Next chamber
              <ArrowRight aria-hidden="true" />
            </button>
          ) : (
            <button type="button" className="btn btn--accent btn--lg" onClick={onRetry}>
              <RotateCcw aria-hidden="true" />
              Run it again
            </button>
          )}

          {hasNext ? (
            <button type="button" className="btn btn--ghost" onClick={onRetry}>
              <RotateCcw aria-hidden="true" />
              Replay chamber
            </button>
          ) : null}

          <button type="button" className="btn btn--quiet" onClick={onExit}>
            <Home aria-hidden="true" />
            Return to library
          </button>
        </div>
      </div>
    </div>
  );
}
