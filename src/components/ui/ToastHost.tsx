import { AlertTriangle, Info, X } from "lucide-react";
import { ACHIEVEMENT_BY_ID } from "@/lib/achievements";
import { useToastStore } from "@/store/toastStore";
import { AchievementIcon } from "./AchievementIcon";

export function ToastHost() {
  const toasts = useToastStore((state) => state.toasts);
  const dismiss = useToastStore((state) => state.dismiss);

  return (
    <div className="toast-host" role="region" aria-live="polite" aria-label="Notifications">
      {toasts.map((toast) => {
        const achievement = toast.achievementId ? ACHIEVEMENT_BY_ID.get(toast.achievementId) : undefined;

        return (
          <div key={toast.id} className={`toast ${toast.kind === "error" ? "toast--error" : ""}`}>
            <div className="toast__icon">
              {achievement ? (
                <AchievementIcon icon={achievement.icon} />
              ) : toast.kind === "error" ? (
                <AlertTriangle aria-hidden="true" />
              ) : (
                <Info aria-hidden="true" />
              )}
            </div>
            <div className="toast__body">
              <span className="toast__title">{toast.title}</span>
              <span className="toast__message">{toast.message}</span>
            </div>
            <button
              type="button"
              className="toast__close"
              onClick={() => dismiss(toast.id)}
              aria-label="Dismiss notification"
            >
              <X size={14} aria-hidden="true" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
