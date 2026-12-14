import type { Difficulty, GameMode } from "./gameModes";

export type GameId = "shift" | "rewind" | "glitch-run";

export type GameStatus = "playable" | "upcoming";

export type GameAccent = "violet" | "cyan" | "lime";

export type GameControl = {
  keys: string[];
  action: string;
};

export interface GameMeta {
  id: GameId;
  index: string;
  title: string;
  tagline: string;
  description: string;
  genre: string;
  status: GameStatus;
  experimental?: boolean;
  accent: GameAccent;
  engine: string;
  content: string;
  version: string;
  chamberCount?: number;
  supportedModes?: readonly GameMode[];
  supportedDifficulties?: readonly Difficulty[];
  features: string[];
  controls: GameControl[];
  route?: string;
}
