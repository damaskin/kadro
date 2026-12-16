"use client";
import { useEffect, useRef, useSyncExternalStore, type RefObject } from "react";
import { PHONE, useStudio, type FocusTarget } from "@/store/studio";

function useMedia(query: string) {
  return useSyncExternalStore(
    (notify) => {
      const list = window.matchMedia(query);
      list.addEventListener("change", notify);
      return () => list.removeEventListener("change", notify);
    },
    () => window.matchMedia(query).matches,
    () => false,
  );
}

export const usePhone = () => useMedia(PHONE);
export const useCalm = () => useMedia("(prefers-reduced-motion: reduce)");

let handled = 0;

/** Поле, на которое указало действие: подсвечиваем, докручиваем, при просьбе ставим курсор. */
export function useAttention<T extends HTMLElement>(
  target: FocusTarget,
  field?: RefObject<HTMLElement | null>,
) {
  const ref = useRef<T>(null);
  const focus = useStudio((s) => (s.focus?.target === target ? s.focus : null));
  useEffect(() => {
    const el = ref.current;
    if (!focus || !el || focus.n <= handled) return;
    handled = focus.n;
    el.classList.remove("flash");
    void el.offsetWidth;
    el.classList.add("flash");
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const phone = window.matchMedia(PHONE).matches;
    el.scrollIntoView({ behavior: calm ? "auto" : "smooth", block: phone ? "start" : "nearest" });
    if (focus.caret) field?.current?.focus({ preventScroll: true });
  }, [focus, field]);
  return ref;
}

/** Раз в секунду перерисовывает компонент, пока `on`. */
export function useNow(on: boolean): number {
  return useSyncExternalStore(
    (notify) => {
      if (!on) return () => undefined;
      const timer = setInterval(notify, 1000);
      return () => clearInterval(timer);
    },
    () => Math.floor(Date.now() / 1000) * 1000,
    () => 0,
  );
}
