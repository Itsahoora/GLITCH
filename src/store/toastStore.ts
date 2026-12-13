import { create } from "zustand";

export type ToastKind = "info" | "achievement" | "error";

export interface Toast {
  id: number;
  kind: ToastKind;
  title: string;
  message: string;
  achievementId?: string;
}

interface ToastStore {
  toasts: Toast[];
  push: (toast: Omit<Toast, "id">) => void;
  dismiss: (id: number) => void;
  clear: () => void;
}

let nextToastId = 1;
const AUTO_DISMISS_MS = 4600;

export const useToastStore = create<ToastStore>((set) => ({
  toasts: [],
  push: (toast) => {
    const id = nextToastId++;
    set((state) => ({ toasts: [...state.toasts.slice(-3), { ...toast, id }] }));
    window.setTimeout(() => {
      set((state) => ({ toasts: state.toasts.filter((entry) => entry.id !== id) }));
    }, AUTO_DISMISS_MS);
  },
  dismiss: (id) => {
    set((state) => ({ toasts: state.toasts.filter((entry) => entry.id !== id) }));
  },
  clear: () => {
    set({ toasts: [] });
  },
}));

export function notify(title: string, message: string, kind: ToastKind = "info"): void {
  useToastStore.getState().push({ title, message, kind });
}
