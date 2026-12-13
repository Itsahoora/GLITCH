import { useCallback, useEffect, useState } from "react";
import { notify } from "@/store/toastStore";

export function useFullscreen(): {
  isFullscreen: boolean;
  isSupported: boolean;
  toggleFullscreen: () => Promise<void>;
} {
  const [isFullscreen, setIsFullscreen] = useState(() =>
    typeof document === "undefined" ? false : document.fullscreenElement !== null,
  );

  const isSupported =
    typeof document !== "undefined" && document.documentElement.requestFullscreen !== undefined;

  useEffect(() => {
    const onChange = () => {
      setIsFullscreen(document.fullscreenElement !== null);
    };
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);

  const toggleFullscreen = useCallback(async () => {
    if (!isSupported) {
      notify("Fullscreen unavailable", "This browser does not expose the Fullscreen API.", "error");
      return;
    }

    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else {
        await document.documentElement.requestFullscreen();
      }
    } catch {
      notify("Fullscreen blocked", "The browser refused the request. Try again from a direct interaction.", "error");
    }
  }, [isSupported]);

  return { isFullscreen, isSupported, toggleFullscreen };
}
