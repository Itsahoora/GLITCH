import { useState } from "react";
import { FlaskConical, Radio, Sparkles } from "lucide-react";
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

  return (
    <>
      <div className="page-head">
        <div className="page-head__copy">
          <span className="eyebrow">Experiment archive // 2026</span>
          <h1>Reality is editable</h1>
          <p>
            Three registered experiments, each built around one broken law. SHIFT is online. REWIND and GLITCH RUN
            are listed openly as in-development — never as playable fakes.
          </p>
        </div>
        <div className="page-head__aside">
          <span className="chip chip--primary">
            <FlaskConical size={11} aria-hidden="true" />
            {GAME_REGISTRY.length} registered
          </span>
          <span className="chip chip--playable">
            <span className="chip__dot" />
            1 playable
          </span>
          <span className="chip chip--upcoming">
            <Radio size={11} aria-hidden="true" />2 upcoming
          </span>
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
          <span className="eyebrow eyebrow--muted">Next transmission</span>
          <h3>REWIND — causal buffer test</h3>
          <p>
            A controlled gameplay-state history, not a reversed physics engine. The next milestone adds a rewind
            timeline, switches, and five deterministic puzzle rooms.
          </p>
        </div>
        <span className="chip chip--upcoming">
          <Sparkles size={11} aria-hidden="true" />
          Milestone 03
        </span>
      </div>
    </>
  );
}
