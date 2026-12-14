import { ArrowRight, Hexagon, Home, RotateCcw, Skull, Sparkles, Timer, Award, Star, TrendingUp } from "lucide-react";
import type { ShiftLevel } from "../levels/types";
import type { ModeRunResult } from "../types/gameModes";
import { formatClock } from "@/lib/format";
import type { GameMode } from "../types/gameModes";

interface ResultScreenProps {
  level: ShiftLevel;
  result: ModeRunResult;
  isBest: boolean;
  previousBest: number | undefined;
  hasNext: boolean;
  campaignComplete: boolean;
  onNext: () => void;
  onRetry: () => void;
  onExit: () => void;
}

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

const MEDAL_ICONS = {
  gold: Star,
  silver: Star,
  bronze: Star,
  none: Award,
};

const MEDAL_COLORS = {
  gold: "#ffd700",
  silver: "#c0c0c0",
  bronze: "#cd7f32",
  none: "#a855f7",
};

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
  const effectiveMedal = result.medal ?? "none";
  const MedalIcon = MEDAL_ICONS[effectiveMedal];
  const medalColor = MEDAL_COLORS[effectiveMedal];
  const stars = result.stars ?? (clean && result.fragments === totalFragments ? 3 : result.deaths <= 2 ? 2 : 1);
  const failed = !result.completed;

  return (
    <div className="shift-overlay" role="dialog" aria-modal="true" aria-labelledby="shift-result-title">
      <div className="shift-overlay__scan" aria-hidden="true" />

      <div className={`shift-card shift-card--result ${campaignComplete ? "is-final" : ""}`}>
        <div className="shift-card__top">
          <span className="mono text-accent" style={{ "--accent-color": `var(--${getModeAccent(result.mode)})` } as React.CSSProperties}>
            {failed ? "RUN TERMINATED" : campaignComplete ? "CAMPAIGN COMPLETE" : "CHAMBER CLEARED"}
          </span>
          <span className="mono shift-card__stamp">{level.codename}</span>
        </div>

        <h2 id="shift-result-title" className="shift-card__title">
          {failed ? "ONE LIFE LOST" : campaignComplete ? "INVERSION PROTOCOL COMPLETE" : "SIGNAL RECOVERED"}
        </h2>

        <div className="shift-result__mode-tag" style={{ "--accent-color": `var(--${getModeAccent(result.mode)})` } as React.CSSProperties}>
          <span className="mono">{MODE_NAMES[result.mode]}</span>
          <span className="mono text-muted">{result.difficulty.toUpperCase()}</span>
        </div>

        <p className="shift-card__copy">
          {failed
            ? "The run ended on the first reset. Restart from chamber 01 to attempt it again."
            : campaignComplete
            ? "All 12 chambers are stable. The simulation is holding — for now."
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
          {(result.mode !== "campaign" || result.score) && (
            <div>
              <dt className="mono">
                <TrendingUp aria-hidden="true" />
                Score
              </dt>
              <dd className="text-accent">{(result.score ?? 0).toLocaleString()}</dd>
            </div>
          )}
        </dl>

        {effectiveMedal !== "none" && (
          <div className="shift-medal-display" style={{ "--medal-color": medalColor } as React.CSSProperties}>
            <MedalIcon className="shift-medal-icon" aria-hidden="true" />
            <span className="shift-medal-label mono">MEDAL: {effectiveMedal.toUpperCase()}</span>
          </div>
        )}

        <div className="shift-badges">
          <span className="shift-badge shift-badge--rating" aria-label={`${stars} out of 3 stars`}>
            <Star aria-hidden="true" /> {stars}/3
          </span>
          {clean ? <span className="shift-badge shift-badge--clean">CLEAN CLEAR</span> : null}
          {result.fragments === totalFragments ? (
            <span className="shift-badge shift-badge--data">FULL DATA SET</span>
          ) : null}
          {result.timeMs < 60_000 ? <span className="shift-badge shift-badge--time">SUB-60</span> : null}
        </div>

        <div className="shift-card__actions">
          {hasNext && !failed ? (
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

          {hasNext && !failed ? (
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