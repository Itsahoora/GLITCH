import { useState, type CSSProperties } from "react";
import { ChevronRight, Cpu, FlaskConical, Gauge, Lock, Play, Timer, Layers } from "lucide-react";
import type { GameMeta } from "@/types/game";
import { useLaunchGame } from "@/hooks/useLaunchGame";
import { usePlayerStore } from "@/store/playerStore";
import { formatSeconds } from "@/lib/format";
import { Button } from "@/components/ui/Button";
import { GameCover } from "./GameCover";
import { GameDetailsModal } from "./GameDetailsModal";

const ACCENT_COLORS: Record<GameMeta["accent"], string> = {
  violet: "var(--primary)",
  cyan: "var(--secondary)",
  lime: "var(--accent)",
};

interface GameCardProps {
  game: GameMeta;
}

export function GameCard({ game }: GameCardProps) {
  const [briefOpen, setBriefOpen] = useState(false);
  const launch = useLaunchGame();
  const shiftProgress = usePlayerStore((state) => state.shift);
  const rewindProgress = usePlayerStore((state) => state.rewind);
  const runnerProgress = usePlayerStore((state) => state.glitchRun);
  const isPlayable = game.status === "playable";
  const chamberCount = game.chamberCount ?? 0;
  const completed = game.id === "shift" ? shiftProgress.completedLevels.length : 0;
  const bestTime =
    game.id === "shift"
      ? Object.values(shiftProgress.bestTimes).filter((time) => time > 0).sort((a, b) => a - b)[0]
      : game.id === "rewind"
        ? Object.values(rewindProgress.bestTimes).filter((time) => time > 0).sort((a, b) => a - b)[0]
        : undefined;
  const bestDistance = game.id === "glitch-run" ? runnerProgress.bestDistance : 0;
  const BestIcon = game.id === "glitch-run" ? Gauge : Timer;
  const bestLabel =
    game.id === "glitch-run"
      ? `BEST ${bestDistance > 0 ? `${Math.floor(bestDistance).toLocaleString()} M` : "—"}`
      : `BEST ${formatSeconds(bestTime)}`;

  return (
    <article
      className={`game-card ${isPlayable ? "" : "game-card--upcoming"}`}
      style={{ "--card-accent": ACCENT_COLORS[game.accent] } as CSSProperties}
    >
      <div className="game-card__cover">
        <button
          type="button"
          className="game-card__cover-btn"
          onClick={() => setBriefOpen(true)}
          aria-label={`Open ${game.title} briefing`}
        >
          <GameCover gameId={game.id} />
        </button>
        <div className="game-card__cover-badges">
          <span className="game-card__index mono">EXP_{game.index}</span>
          <div className="game-card__status-badges">
            {game.experimental ? (
              <span className="chip chip--experimental">
                <FlaskConical aria-hidden="true" />
                Experimental
              </span>
            ) : null}
            <span className={`chip ${isPlayable ? "chip--playable" : "chip--upcoming"}`}>
              {isPlayable ? <span className="chip__dot" /> : <Lock size={10} aria-hidden="true" />}
              {isPlayable ? "Playable" : "Upcoming"}
            </span>
          </div>
        </div>
      </div>

      <div className="game-card__body">
        <div className="game-card__title-row">
          <h3 className="game-card__title">{game.title}</h3>
          <span className="game-card__genre">{game.genre}</span>
        </div>

        <p className="game-card__desc">{game.description}</p>

        {isPlayable && chamberCount > 0 ? (
          <div className="game-card__progress">
            <div className="game-card__progress-label">
              <span>Chambers cleared</span>
              <span>
                {completed}/{chamberCount}
              </span>
            </div>
            <div className="progress progress--accent">
              <div className="progress__fill" style={{ width: `${(completed / chamberCount) * 100}%` }} />
            </div>
          </div>
        ) : null}

        <div className="game-card__meta">
          <span>
            <Cpu aria-hidden="true" />
            {game.engine}
          </span>
          <span>
            <Layers aria-hidden="true" />
            {game.content}
          </span>
          {isPlayable ? (
            <span>
              <BestIcon aria-hidden="true" />
              {bestLabel}
            </span>
          ) : (
            <span>
              <Lock aria-hidden="true" />
              {game.version}
            </span>
          )}
        </div>

        <div className="game-card__actions">
          {isPlayable ? (
            <Button variant="primary" size="sm" onClick={() => launch(game)}>
              <Play size={13} aria-hidden="true" />
              {completed > 0 ? "Continue" : "Play now"}
            </Button>
          ) : (
            <Button variant="ghost" size="sm" disabled>
              <Lock size={13} aria-hidden="true" />
              Not available
            </Button>
          )}
          <Button variant="quiet" size="sm" onClick={() => setBriefOpen(true)}>
            Brief
            <ChevronRight size={13} aria-hidden="true" />
          </Button>
        </div>
      </div>

      <GameDetailsModal game={game} open={briefOpen} onClose={() => setBriefOpen(false)} />
    </article>
  );
}
