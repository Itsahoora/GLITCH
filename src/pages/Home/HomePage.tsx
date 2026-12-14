import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import {
  ArrowUpRight,
  ChevronRight,
  Gamepad2,
  Hexagon,
  History,
  Layers,
  Play,
  Trophy,
} from "lucide-react";
import { ACHIEVEMENTS } from "@/lib/achievements";
import { formatCount, formatRelativeTime, formatSeconds } from "@/lib/format";
import { GAME_BY_ID, GAME_REGISTRY } from "@/games/registry";
import { usePlayerStore } from "@/store/playerStore";
import { useLaunchGame } from "@/hooks/useLaunchGame";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import { FeaturedGame } from "@/components/cards/FeaturedGame";
import { GameCard } from "@/components/cards/GameCard";
import { StatCard } from "@/components/cards/StatCard";
import { GameCover } from "@/components/cards/GameCover";
import { AchievementIcon } from "@/components/ui/AchievementIcon";
import { Button } from "@/components/ui/Button";

function SectionHead({
  eyebrow,
  title,
  aside,
}: {
  eyebrow: string;
  title: string;
  aside?: ReactNode;
}) {
  return (
    <div className="section__head">
      <div className="section__head-main">
        <span className="eyebrow">{eyebrow}</span>
        <h2 className="h-section">{title}</h2>
      </div>
      {aside ? <div className="section__head-aside">{aside}</div> : null}
    </div>
  );
}

export function HomePage() {
  useDocumentTitle("GLITCH — BREAK THE RULES OF REALITY");
  const launch = useLaunchGame();
  const stats = usePlayerStore((state) => state.stats);
  const shiftProgress = usePlayerStore((state) => state.shift);
  const achievements = usePlayerStore((state) => state.achievements);
  const recent = usePlayerStore((state) => state.recent);
  const unlockedCount = Object.keys(achievements).length;
  const bestTime = Object.values(shiftProgress.bestTimes)
    .filter((time) => time > 0)
    .sort((a, b) => a - b)[0];

  const recentGames = recent.map((entry) => ({ entry, game: GAME_BY_ID[entry.gameId] }));

  const shift = GAME_BY_ID.shift;

  return (
    <>
      <FeaturedGame game={shift} />

      <div className="stats-strip">
        <StatCard
          label="Sessions launched"
          value={formatCount(stats.launches)}
          note="All-time local plays"
          icon={Gamepad2}
          accent="cyan"
        />
        <StatCard
          label="Chambers cleared"
          value={formatCount(stats.chambersCleared)}
          note={`${shiftProgress.completedLevels.length} of 12 unique chambers`}
          icon={Layers}
          accent="violet"
        />
        <StatCard
          label="Data fragments"
          value={formatCount(stats.fragments)}
          suffix="/ 100"
          note="Collected in SHIFT"
          icon={Hexagon}
          accent="lime"
        />
        <StatCard
          label="Achievements"
          value={`${unlockedCount}`}
          suffix={`/ ${ACHIEVEMENTS.length}`}
          note={bestTime ? `Best chamber ${formatSeconds(bestTime)}` : "Unlock by playing"}
          icon={Trophy}
          accent="danger"
        />
      </div>

      <div className="manifesto">
        <span className="mono">Manifesto //</span>
        <p>
          Every experiment breaks one rule of reality. Real physics. No accounts. No fabricated rankings. Just
          playable worlds.
        </p>
        <span className="mono">EST. 2026</span>
      </div>

      <section className="section" aria-labelledby="library-heading">
        <SectionHead
          eyebrow="The archive"
          title="Experiment library"
          aside={
            <Link to="/library" className="btn btn--quiet">
              All experiments
              <ChevronRight size={14} aria-hidden="true" />
            </Link>
          }
        />
        <div className="home-library">
          {GAME_REGISTRY.map((game) => (
            <GameCard key={game.id} game={game} />
          ))}
        </div>
      </section>

      <section className="section">
        <div className="home-split">
          <div className="panel">
            <div className="panel__heading">
              <h3>Recent signals</h3>
              <span className="mono">{recentGames.length}/4</span>
            </div>

            {recentGames.length > 0 ? (
              <div className="recent-list">
                {recentGames.map(({ entry, game }) => (
                  <div className="recent-row" key={game.id}>
                    <div className="recent-row__thumb">
                      <GameCover gameId={game.id} />
                    </div>
                    <div className="recent-row__body">
                      <span className="recent-row__title">{game.title}</span>
                      <span className="recent-row__meta">
                        {formatRelativeTime(entry.at)} · {game.content}
                        {game.id === "shift"
                          ? ` · ${shiftProgress.completedLevels.length}/12 cleared`
                          : !game.route
                            ? " · upcoming"
                            : ""}
                      </span>
                    </div>
                    <button
                      type="button"
                      className="recent-row__play"
                      onClick={() => launch(game)}
                      aria-label={`Play ${game.title}`}
                      disabled={game.status !== "playable"}
                    >
                      <Play aria-hidden="true" />
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <div className="empty-state">
                <div className="empty-state__icon">
                  <History aria-hidden="true" />
                </div>
                <h3>No sessions logged</h3>
                <p>Launch SHIFT and the platform will start tracking your local play history here.</p>
                <Button variant="accent" size="sm" onClick={() => launch(shift)}>
                  <Play size={13} aria-hidden="true" />
                  Start first session
                </Button>
              </div>
            )}

            <Link to="/profile" className="panel__more">
              View full profile
              <ArrowUpRight aria-hidden="true" />
            </Link>
          </div>

          <div className="panel">
            <div className="panel__heading">
              <h3>Achievement signals</h3>
              <span className="mono">LOCKED / UNLOCKED</span>
            </div>

            <div className="ach-preview">
              {ACHIEVEMENTS.slice(0, 4).map((achievement) => {
                const unlockedAt = achievements[achievement.id];
                return (
                  <div
                    className={`ach-preview__row ${unlockedAt ? "is-unlocked" : ""}`}
                    key={achievement.id}
                  >
                    <div className="ach-preview__icon">
                      <AchievementIcon icon={achievement.icon} />
                    </div>
                    <div className="ach-preview__body">
                      <span className="ach-preview__name">{achievement.name}</span>
                      <span className="ach-preview__meta">{achievement.description}</span>
                    </div>
                    <span className="ach-preview__state">
                      {unlockedAt ? "UNLOCKED" : "LOCKED"}
                    </span>
                  </div>
                );
              })}
            </div>

            <Link to="/profile" className="panel__more">
              All {ACHIEVEMENTS.length} achievements
              <ArrowUpRight aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
