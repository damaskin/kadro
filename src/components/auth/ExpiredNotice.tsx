"use client";
import { useSearchParams } from "next/navigation";

export function ExpiredNotice() {
  const params = useSearchParams();
  if (!params.get("expired")) return null;
  return (
    <p className="notice" role="status">
      Вы давно не заходили, вход закончился. Черновик промпта сохранён.
    </p>
  );
}
