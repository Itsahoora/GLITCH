import { useState } from "react";
import { FlaskConical, Radio } from "lucide-react";
import { GAME_REGISTRY } from "@/games/registry";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import { GameCard } from "@/components/cards/GameCard";

type Filter = "all" | "playable" | "upcoming";

const FILTERS: { value: Filter; label: string }[] = [
  { value: "all", label: "All experiments" },
  { value: "playable", label: "Playable" },
  { value: "upcoming", label: "Upcoming" },
];

export function LibraryPage() {
  useDocumentTitle("Library — GLITCH");
  const [filter, setFilter] = useState<Filter>("all");

  const games = GAME_REGISTRY.filter((game) => filter === "all" || game.status === filter);
  const playableCount = GAME_REGISTRY.filter((game) => game.status === "playable").length;
  const upcomingCount = GAME_REGISTRY.filter((game) => game.status === "upcoming").length;

  return (
    <>
      <div className="page-head">
        <div className="page-head__copy">
          <span className="eyebrow">Experiment archive // 2026</span>
          <h1>Reality is editable</h1>
          <p>
            Three experiments, each built around one broken law. SHIFT bends gravity, REWIND edits time, and GLITCH RUN
            races through unstable space.
          </p>
        </div>
        <div className="page-head__aside">
          <span className="chip chip--primary">
            <FlaskConical size={11} aria-hidden="true" />
            {GAME_REGISTRY.length} registered
          </span>
          <span className="chip chip--playable">
            <span className="chip__dot" />
            {playableCount} playable
          </span>
          {upcomingCount > 0 ? (
            <span className="chip chip--upcoming">
              <Radio size={11} aria-hidden="true" />{upcomingCount} upcoming
            </span>
          ) : null}
        </div>
      </div>

      <div className="library-toolbar">
        <div className="library-filters" role="group" aria-label="Filter experiments">
          {FILTERS.map((entry) => (
            <button
              key={entry.value}
              type="button"
              className={`library-filter ${filter === entry.value ? "is-active" : ""}`}
              aria-pressed={filter === entry.value}
              onClick={() => setFilter(entry.value)}
            >
              {entry.label}
            </button>
          ))}
        </div>
        <span className="library-count">
          {String(games.length).padStart(2, "0")} / {String(GAME_REGISTRY.length).padStart(2, "0")} visible
        </span>
      </div>

      <div className="library-grid">
        {games.map((game) => (
          <GameCard key={game.id} game={game} />
        ))}
      </div>

      <div className="library-note">
        <div className="library-note__copy">
          <span className="eyebrow eyebrow--muted">New transmissions</span>
          <h3>Three games. Three separate rule sets.</h3>
          <p>
            REWIND builds puzzles from recorded movement and echoes. GLITCH RUN assembles seeded obstacle patterns
            with a fair route through every section. Each game keeps its own local records.
          </p>
        </div>
        <span className="chip chip--playable">
          <span className="chip__dot" />
          {playableCount} PLAYABLE
        </span>
      </div>
    </>
  );
}
