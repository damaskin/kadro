"use client";
import { Icon } from "@/components/ui/Icon";
import type { Work } from "@/lib/studio/types";
import { useStudio } from "@/store/studio";

export function NotifyButton({ work, className = "" }: { work: Work; className?: string }) {
  const toggle = useStudio((s) => s.toggleNotify);
  return (
    <button
      type="button"
      className={`notify ${className}`.trim()}
      aria-pressed={Boolean(work.notify)}
      onClick={() => void toggle(work)}
    >
      <Icon name="bell" />
      {work.notify ? "Сообщим, когда готово" : "Сообщить, когда готово"}
    </button>
  );
}
