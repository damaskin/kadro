import { create } from "zustand";

export interface Toast {
  id: number;
  text: string;
  action?: { label: string; run: () => void };
  /** Ответ бэкенда как есть — мелко под сообщением. */
  detail?: string;
}

interface ToastState {
  toast: Toast | null;
  show: (text: string, action?: Toast["action"], detail?: string) => void;
  hide: () => void;
}

let timer: ReturnType<typeof setTimeout> | undefined;
let id = 0;

export const useToast = create<ToastState>((set) => ({
  toast: null,
  show: (text, action, detail) => {
    clearTimeout(timer);
    set({ toast: { id: ++id, text, action, detail } });
    // Ответ бэкенда надо успеть прочитать и скопировать.
    timer = setTimeout(() => set({ toast: null }), detail ? 15000 : action ? 6000 : 3600);
  },
  hide: () => {
    clearTimeout(timer);
    set({ toast: null });
  },
}));

export const toast = (text: string, action?: Toast["action"], detail?: string) =>
  useToast.getState().show(text, action, detail);
