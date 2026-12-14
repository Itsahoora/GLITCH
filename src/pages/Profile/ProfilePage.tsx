import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import {
  Clock3,
  Gamepad2,
  Gauge,
  Hexagon,
  Layers,
  Orbit,
  Pencil,
  Play,
  Shield,
  TimerReset,
  Trophy,
} from "lucide-react";
import { ACHIEVEMENTS } from "@/lib/achievements";
import { formatCount, formatJoinDate, formatRelativeTime, formatSeconds, initialsOf } from "@/lib/format";
import { GAME_BY_ID } from "@/games/registry";
import { audio } from "@/services/audio";
import { useLaunchGame } from "@/hooks/useLaunchGame";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import { usePlayerStore } from "@/store/playerStore";
import { notify } from "@/store/toastStore";
import { AchievementCard } from "@/components/cards/AchievementCard";
import { StatCard } from "@/components/cards/StatCard";
import { GameCover } from "@/components/cards/GameCover";
import { Button } from "@/components/ui/Button";

const CHAMBER_COUNT = GAME_BY_ID.shift.chamberCount ?? 4;

export function ProfilePage() {
  useDocumentTitle("Profile — GLITCH");
  const launch = useLaunchGame();
  const displayName = usePlayerStore((state) => state.displayName);
  const createdAt = usePlayerStore((state) => state.createdAt);
  const stats = usePlayerStore((state) => state.stats);
  const shift = usePlayerStore((state) => state.shift);
  const rewind = usePlayerStore((state) => state.rewind);
  const glitchRun = usePlayerStore((state) => state.glitchRun);
  const achievements = usePlayerStore((state) => state.achievements);
  const recent = usePlayerStore((state) => state.recent);
  const setDisplayName = usePlayerStore((state) => state.setDisplayName);

  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(displayName);
  const [error, setError] = useState("");

  const unlockedCount = Object.keys(achievements).length;
  const bestTime = Object.values(shift.bestTimes)
    .filter((time) => time > 0)
    .sort((a, b) => a - b)[0];
  const rewindBestTime = Object.values(rewind.bestTimes)
    .filter((time) => time > 0)
    .sort((a, b) => a - b)[0];

  const beginEdit = () => {
    setDraft(displayName);
    setError("");
    setEditing(true);
  };

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const cleaned = draft.trim();
    if (!cleaned) {
      setError("Call sign cannot be empty.");
      return;
    }
    setDisplayName(cleaned);
    setEditing(false);
    audio.sfx("click");
    notify("Identity updated", `Local call sign set to ${cleaned.toUpperCase()}.`);
  };

  const recentGames = recent.map((entry) => ({ entry, game: GAME_BY_ID[entry.gameId] }));

  return (
    <>
      <div className="page-head">
        <div className="page-head__copy">
          <span className="eyebrow">Operator file // local only</span>
          <h1>Profile</h1>
          <p>
            Everything here lives in this browser. No account, no server, no tracking — clear the data and the
            profile is gone.
          </p>
        </div>
        <div className="page-head__aside">
          <span className="chip chip--primary">
            <Shield size={11} aria-hidden="true" />
            Local profile
          </span>
          <span className="chip">
            <Trophy size={11} aria-hidden="true" />
            {unlockedCount} / {ACHIEVEMENTS.length} unlocked
          </span>
        </div>
      </div>

      <section className="panel profile-hero" aria-label="Player identity">
        <div className="profile-avatar" aria-hidden="true">
          <span style={{ fontFamily: "var(--font-display)", fontSize: 30, fontWeight: 700, color: "var(--text)" }}>
            {initialsOf(displayName)}
          </span>
          <span className="profile-avatar__level">LOCAL</span>
        </div>

        <div className="profile-hero__copy">
          {editing ? (
            <form className="name-form" onSubmit={submit}>
              <label htmlFor="display-name" className="visually-hidden">
                Display name
              </label>
              <input
                id="display-name"
                className="name-input"
                value={draft}
                onChange={(event) => {
                  setDraft(event.target.value);
                  setError("");
                }}
                maxLength={18}
                autoFocus
                placeholder="CALL SIGN"
              />
              <Button variant="primary" size="sm" type="submit">
                Save
              </Button>
              <Button
                variant="quiet"
                size="sm"
                onClick={() => {
                  setEditing(false);
                  setError("");
                }}
              >
                Cancel
              </Button>
              {error ? <span className="text-danger mono">{error}</span> : null}
            </form>
          ) : (
            <h2 className="profile-hero__name">
              {displayName}
              <span className="chip chip--playable">
                <span className="chip__dot" />
                Signal stable
              </span>
            </h2>
          )}

          <div className="profile-hero__handle">
            <span>
              <Clock3 size={11} aria-hidden="true" />
              Joined {formatJoinDate(createdAt)}
            </span>
            <span>
              <Gamepad2 size={11} aria-hidden="true" />
              {formatCount(stats.launches)} sessions
            </span>
            <span>
              <Hexagon size={11} aria-hidden="true" />
              {formatCount(stats.fragments)} fragments
            </span>
          </div>
        </div>

        <div className="profile-hero__actions">
          {!editing ? (
            <Button variant="ghost" size="sm" onClick={beginEdit}>
              <Pencil size={13} aria-hidden="true" />
              Edit call sign
            </Button>
          ) : null}
          <Link to="/settings" className="btn btn--quiet btn--sm">
            Settings
          </Link>
        </div>
      </section>

      <div className="stats-strip">
        <StatCard
          label="Chambers cleared"
          value={formatCount(stats.chambersCleared)}
          note={`${shift.completedLevels.length} of ${CHAMBER_COUNT} unique`}
          icon={Layers}
          accent="violet"
        />
        <StatCard
          label="Best chamber time"
          value={formatSeconds(bestTime)}
          note={bestTime ? "Personal record" : "Clear a chamber to set one"}
          icon={TimerReset}
          accent="cyan"
        />
        <StatCard
          label="Gravity shifts"
          value={formatCount(stats.gravityShifts)}
          note="Reality inversions"
          icon={Orbit}
          accent="lime"
        />
        <StatCard
          label="Resets"
          value={formatCount(stats.deaths)}
          note="Signal losses across runs"
          icon={Gauge}
          accent="danger"
        />
      </div>

      <div className="profile-grid">
        <section className="panel profile-panel" aria-labelledby="progress-heading">
          <div className="panel__heading">
            <h3 id="progress-heading">Experiment progress</h3>
            <span className="mono">Local records</span>
          </div>

          <div className="game-progress">
            <div className="game-progress__row">
              <div className="game-progress__head">
                <span className="game-progress__title">
                  <Orbit aria-hidden="true" />
                  SHIFT
                </span>
                <span className="game-progress__value">
                  {shift.completedLevels.length} / {CHAMBER_COUNT} chambers
                </span>
              </div>
              <div className="progress progress--accent">
                <div
                  className="progress__fill"
                  style={{ width: `${(shift.completedLevels.length / CHAMBER_COUNT) * 100}%` }}
                />
              </div>
              <span className="game-progress__note">
                {bestTime ? `Best run ${formatSeconds(bestTime)}` : "No completion yet"} ·{" "}
                {shift.cleanClears} clean clears
              </span>
            </div>

            <div className="game-progress__row">
              <div className="game-progress__head">
                <span className="game-progress__title">
                  <TimerReset aria-hidden="true" />
                  REWIND
                </span>
                <span className="game-progress__value">
                  {rewind.campaignCompletedLevels.length} / 8 rooms
                </span>
              </div>
              <div className="progress">
                <div
                  className="progress__fill"
                  style={{ width: `${(rewind.campaignCompletedLevels.length / 8) * 100}%` }}
                />
              </div>
              <span className="game-progress__note">
                {rewind.campaignCompletedLevels.length} / 8 rooms restored ·{" "}
                {rewindBestTime ? `best ${formatSeconds(rewindBestTime)}` : "no clear yet"}
              </span>
            </div>

            <div className="game-progress__row">
              <div className="game-progress__head">
                <span className="game-progress__title">
                  <Gauge aria-hidden="true" />
                  GLITCH RUN
                </span>
                <span className="game-progress__value">
                  {glitchRun.bestDistance > 0 ? `${Math.floor(glitchRun.bestDistance).toLocaleString()} m` : "No record"}
                </span>
              </div>
              <span className="game-progress__note">
                {glitchRun.totalRuns} runs · {glitchRun.totalFragments.toLocaleString()} fragments collected
              </span>
            </div>
          </div>

          <div className="profile-launches">
            <Button variant="ghost" size="sm" onClick={() => launch(GAME_BY_ID.shift)}>
              <Play size={13} aria-hidden="true" />
              {shift.completedLevels.length > 0 ? "Continue SHIFT" : "Start SHIFT"}
            </Button>
            <Button variant="ghost" size="sm" onClick={() => launch(GAME_BY_ID.rewind)}>
              <Play size={13} aria-hidden="true" />
              REWIND
            </Button>
            <Button variant="ghost" size="sm" onClick={() => launch(GAME_BY_ID["glitch-run"])}>
              <Play size={13} aria-hidden="true" />
              GLITCH RUN
            </Button>
          </div>
        </section>

        <section className="panel profile-panel" aria-labelledby="achievements-heading">
          <div className="panel__heading">
            <h3 id="achievements-heading">Achievements</h3>
            <span className="mono">
              {unlockedCount} / {ACHIEVEMENTS.length}
            </span>
          </div>

          <div className="achievements-grid">
            {ACHIEVEMENTS.map((achievement) => (
              <AchievementCard
                key={achievement.id}
                achievement={achievement}
                unlockedAt={achievements[achievement.id]}
              />
            ))}
          </div>
        </section>
      </div>

      <section className="panel profile-panel profile-recent" aria-labelledby="recent-heading">
        <div className="panel__heading">
          <h3 id="recent-heading">Session history</h3>
          <span className="mono">Most recent first</span>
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
                    {formatRelativeTime(entry.at)} · {game.status === "playable" ? "Playable" : "Upcoming"}
                  </span>
                </div>
                <Button
                  variant="quiet"
                  size="sm"
                  onClick={() => launch(game)}
                  disabled={game.status !== "playable"}
                >
                  {game.status === "playable" ? "Replay" : "Locked"}
                </Button>
              </div>
            ))}
          </div>
        ) : (
          <div className="empty-state">
            <div className="empty-state__icon">
              <Play aria-hidden="true" />
            </div>
            <h3>No recorded sessions</h3>
            <p>Your first game launch will appear here with a timestamp.</p>
            <Button variant="accent" size="sm" onClick={() => launch(GAME_BY_ID.shift)}>
              <Play size={13} aria-hidden="true" />
              Launch SHIFT
            </Button>
          </div>
        )}
      </section>
    </>
  );
}
