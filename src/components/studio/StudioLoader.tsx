"use client";
import dynamic from "next/dynamic";
import { StudioSkeleton } from "./StudioSkeleton";

/**
 * Студия живёт только в браузере: лента зависит от часов посетителя, черновик — от его
 * хранилища. На сервере рисуем каркас той же разметки, чтобы ничего не прыгало.
 */
const Studio = dynamic(() => import("./Studio"), { ssr: false, loading: () => <StudioSkeleton /> });

export function StudioLoader({ live }: { live: boolean }) {
  return <Studio live={live} />;
}
