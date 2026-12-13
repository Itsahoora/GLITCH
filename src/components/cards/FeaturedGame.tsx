import { useState } from "react";
import { Play, ShieldCheck, Timer } from "lucide-react";
import type { GameMeta } from "@/types/game";
import { useLaunchGame } from "@/hooks/useLaunchGame";
import { usePlayerStore } from "@/store/playerStore";
import { formatSeconds } from "@/lib/format";
import { Button } from "@/components/ui/Button";
import { GameCover } from "./GameCover";
import { GameDetailsModal } from "./GameDetailsModal";

interface FeaturedGameProps {
  game: GameMeta;
}

export function FeaturedGame({ game }: FeaturedGameProps) {
  const [briefOpen, setBriefOpen] = useState(false);
  const launch = useLaunchGame();
  const shiftProgress = usePlayerStore((state) => state.shift);
  const chamberCount = game.chamberCount ?? 0;
  const completed = shiftProgress.completedLevels.length;
  const times = Object.values(shiftProgress.bestTimes).filter((time) => time > 0);
  const bestTime = times.length > 0 ? Math.min(...times) : undefined;

  return (
    <>
      <section className="hero" aria-labelledby="featured-title">
        <div className="hero__visual">
          <GameCover gameId={game.id} className="game-cover--hero" />
        </div>

        <div className="hero__topline">
          <span className="hero__index">
            BREAK THE RULES OF REALITY <b>//</b> FEATURED EXPERIMENT <b>{game.index}</b>
          </span>
          <span className="hero__status">Playable now</span>
        </div>

        <div className="hero__content">
          <span className="eyebrow eyebrow--primary">GLITCH UNIVERSE // ENTRY 001</span>
          <h1 id="featured-title" className="hero__title">
            {game.title}
          </h1>
          <p className="hero__tagline">{game.tagline}</p>
          <p className="hero__desc">{game.description}</p>

          <div className="hero__meta">
            <span className="chip chip--primary">{game.genre}</span>
            <span className="chip">{game.engine}</span>
            <span className="chip">{game.content}</span>
            <span className="chip">
              <ShieldCheck size={11} aria-hidden="true" />
              Keyboard + touch
            </span>
          </div>

          <div className="hero__actions">
            <Button variant="primary" size="lg" cut onClick={() => launch(game)}>
              <Play size={17} aria-hidden="true" />
              {completed > 0 ? `Resume chamber ${String(shiftProgress.furthestUnlocked + 1).padStart(2, "0")}` : "Enter chamber"}
            </Button>
            <Button variant="ghost" size="lg" onClick={() => setBriefOpen(true)}>
              Mission brief
            </Button>
          </div>

          <div className="hero__stats">
            <div className="hero__stat">
              <b>
                {completed}/{chamberCount}
              </b>
              <span>Chambers cleared</span>
            </div>
            <div className="hero__stat">
              <b>{formatSeconds(bestTime)}</b>
              <span>Best run</span>
            </div>
            <div className="hero__stat">
              <b>
                <Timer size={14} aria-hidden="true" style={{ display: "inline", verticalAlign: "-2px", marginRight: 4 }} />
                LOCAL SAVE
              </b>
              <span>No account required</span>
            </div>
          </div>
        </div>

        <span className="hero__side-label" aria-hidden="true">
          ANTI-GRAVITY PROTOCOL // 0.0G
        </span>
        <span className="hero__scroll-hint" aria-hidden="true">
          Scroll to archive
        </span>
      </section>

      <GameDetailsModal game={game} open={briefOpen} onClose={() => setBriefOpen(false)} />
    </>
  );
}
