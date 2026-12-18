import { create } from "zustand";

export interface Toast {
  id: number;
  text: string;
  action?: { label: string; run: () => void };
}

interface ToastState {
  toast: Toast | null;
  show: (text: string, action?: Toast["action"]) => void;
  hide: () => void;
}

let timer: ReturnType<typeof setTimeout> | undefined;
let id = 0;

export const useToast = create<ToastState>((set) => ({
  toast: null,
  show: (text, action) => {
    clearTimeout(timer);
    set({ toast: { id: ++id, text, action } });
    timer = setTimeout(() => set({ toast: null }), action ? 6000 : 3600);
  },
  hide: () => {
    clearTimeout(timer);
    set({ toast: null });
  },
}));

export const toast = (text: string, action?: Toast["action"]) => useToast.getState().show(text, action);
