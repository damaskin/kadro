import { create } from "zustand";
import { clamp } from "@/lib/studio/list";

interface PlayerState {
  workId: string | null;
  time: number;
  total: number;
  playing: boolean;
  load: (workId: string, total: number) => void;
  unload: () => void;
  play: () => void;
  pause: () => void;
  toggle: () => void;
  seek: (time: number) => void;
}

let timer: ReturnType<typeof setInterval> | undefined;
let last = 0;

/** Общий плеер: им управляют и просмотр, и раскадровка. */
export const usePlayer = create<PlayerState>((set, get) => {
  const stop = () => {
    clearInterval(timer);
    timer = undefined;
  };
  return {
    workId: null,
    time: 0,
    total: 0,
    playing: false,
    load: (workId, total) => {
      const s = get();
      if (s.workId === workId && s.total === total) return;
      stop();
      set({ workId, total, time: 0, playing: false });
    },
    unload: () => {
      stop();
      set({ workId: null, time: 0, total: 0, playing: false });
    },
    play: () => {
      const s = get();
      if (!s.workId || s.playing) return;
      set({ playing: true, time: s.time >= s.total - 0.05 ? 0 : s.time });
      last = performance.now();
      stop();
      timer = setInterval(() => {
        const now = performance.now();
        const time = get().time + (now - last) / 1000;
        last = now;
        if (time >= get().total) {
          stop();
          set({ time: get().total, playing: false });
        } else set({ time });
      }, 50);
    },
    pause: () => {
      stop();
      set({ playing: false });
    },
    toggle: () => (get().playing ? get().pause() : get().play()),
    seek: (time) => set((s) => ({ time: clamp(time, 0, s.total) })),
  };
});
