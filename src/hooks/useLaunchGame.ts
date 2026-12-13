import { useCallback } from "react";
import { useNavigate } from "react-router-dom";
import type { GameMeta } from "@/types/game";
import { audio } from "@/services/audio";
import { usePlayerStore } from "@/store/playerStore";
import { useToastStore } from "@/store/toastStore";

export function useLaunchGame(): (game: GameMeta) => void {
  const navigate = useNavigate();
  const registerLaunch = usePlayerStore((state) => state.registerLaunch);

  return useCallback(
    (game: GameMeta) => {
      audio.unlock();

      if (game.status !== "playable" || !game.route) {
        audio.sfx("denied");
        useToastStore.getState().push({
          kind: "info",
          title: "Experiment locked",
          message: `${game.title} is still in development. SHIFT is online now.`,
        });
        return;
      }

      audio.sfx("click");
      registerLaunch(game.id);
      navigate(game.route);
    },
    [navigate, registerLaunch],
  );
}
