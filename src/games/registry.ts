import type { GameId, GameMeta } from "@/types/game";

export const GAME_REGISTRY: GameMeta[] = [
  {
    id: "shift",
    index: "001",
    title: "SHIFT",
    tagline: "GRAVITY IS A SUGGESTION.",
    description:
      "Rotate gravity to walk on walls and ceilings. Read the chamber, invert your vector, and reach the exit portal before the simulation resets.",
    genre: "Physics Puzzle",
    status: "playable",
    accent: "violet",
    engine: "RAPIER PHYSICS",
    content: "12 CHAMBERS",
    version: "v0.1",
    chamberCount: 12,
    supportedModes: [
      "campaign",
      "time-attack",
      "precision",
      "chaos",
      "survival",
      "speedrun",
      "one-life",
      "mirror",
      "exploration",
    ],
    supportedDifficulties: ["easy", "normal", "hard", "nightmare"],
    features: [
      "Real dynamic gravity switching",
      "12 hand-built chambers",
      "Checkpoint recovery",
      "Per-chamber best times",
    ],
    controls: [
      { keys: ["W", "A", "S", "D"], action: "Move" },
      { keys: ["SPACE"], action: "Jump" },
      { keys: ["Q"], action: "Shift gravity" },
      { keys: ["ESC"], action: "Pause" },
      { keys: ["R"], action: "Restart" },
    ],
    route: "/play/shift",
  },
  {
    id: "rewind",
    index: "002",
    title: "REWIND",
    tagline: "TIME IS YOUR TOOL.",
    description:
      "Record your movement, then pull the timeline backwards. Rewind switches, platforms, and mistakes to solve rooms that punish forward thinking.",
    genre: "Time Puzzle",
    status: "upcoming",
    accent: "cyan",
    engine: "STATE HISTORY",
    content: "IN DESIGN",
    version: "v0.2",
    features: [
      "Controlled gameplay-state history",
      "Rewind timeline HUD",
      "Switch and platform puzzles",
      "Deterministic replays",
    ],
    controls: [
      { keys: ["HOLD R"], action: "Rewind time" },
      { keys: ["W", "A", "S", "D"], action: "Move" },
      { keys: ["SPACE"], action: "Jump" },
    ],
  },
  {
    id: "glitch-run",
    index: "003",
    title: "GLITCH RUN",
    tagline: "REALITY IS UNSTABLE.",
    description:
      "Three lanes. Escalating corruption. Jump, slide, and collect data fragments while the environment tears itself apart around you.",
    genre: "Endless Runner",
    status: "upcoming",
    accent: "lime",
    engine: "PROCEDURAL",
    content: "IN DESIGN",
    version: "v0.3",
    features: [
      "Procedural obstacle patterns",
      "Speed-based difficulty curve",
      "Fragment scoring",
      "Local distance records",
    ],
    controls: [
      { keys: ["A", "D"], action: "Change lane" },
      { keys: ["W"], action: "Jump" },
      { keys: ["S"], action: "Slide" },
    ],
  },
];

export const GAME_BY_ID: Record<GameId, GameMeta> = {
  shift: GAME_REGISTRY[0],
  rewind: GAME_REGISTRY[1],
  "glitch-run": GAME_REGISTRY[2],
};

export const PLAYABLE_GAMES = GAME_REGISTRY.filter((game) => game.status === "playable");
export const UPCOMING_GAMES = GAME_REGISTRY.filter((game) => game.status === "upcoming");
