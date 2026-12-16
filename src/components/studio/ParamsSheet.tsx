"use client";
import { useEffect, useRef, type PointerEvent } from "react";
import { useStudio } from "@/store/studio";
import { Params } from "./Params";

/** Параметры на телефоне: лист снизу, закрывается смахиванием вниз. */
export function ParamsSheet() {
  const open = useStudio((s) => s.sheet);
  const close = useStudio((s) => s.closeSheet);
  const ref = useRef<HTMLDialogElement>(null);
  const drag = useRef<{ id: number; y: number; at: number } | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (open && !el.open) el.showModal();
    if (!open && el.open) el.close();
  }, [open]);

  const handlers = {
    onPointerDown: (e: PointerEvent<HTMLElement>) => {
      if (drag.current || (e.target as HTMLElement).closest("button")) return;
      drag.current = { id: e.pointerId, y: e.clientY, at: e.timeStamp };
      e.currentTarget.setPointerCapture(e.pointerId);
      ref.current?.classList.add("dragging");
    },
    onPointerMove: (e: PointerEvent<HTMLElement>) => {
      if (drag.current?.id !== e.pointerId || !ref.current) return;
      const dy = e.clientY - drag.current.y;
      // Вверх лист не тянется — сопротивляется.
      ref.current.style.transform = `translateY(${dy > 0 ? dy : dy * 0.12}px)`;
    },
    onPointerUp: (e: PointerEvent<HTMLElement>) => finish(e),
    onPointerCancel: (e: PointerEvent<HTMLElement>) => finish(e),
  };

  const finish = (e: PointerEvent<HTMLElement>) => {
    const el = ref.current;
    if (drag.current?.id !== e.pointerId || !el) return;
    const dy = e.clientY - drag.current.y;
    const speed = dy / Math.max(1, e.timeStamp - drag.current.at);
    drag.current = null;
    el.classList.remove("dragging");
    void el.offsetWidth;
    el.style.transform = "";
    if (e.type === "pointerup" && (dy > el.clientHeight * 0.35 || (dy > 24 && speed > 0.5))) close();
  };

  return (
    <dialog
      ref={ref}
      className="sheet"
      aria-labelledby="sheet-title"
      onClose={close}
      onClick={(e) => e.target === e.currentTarget && close()}
    >
      <div className="sheet-grab" {...handlers}>
        <span />
      </div>
      <div className="sheet-h" {...handlers}>
        <h2 id="sheet-title">Параметры</h2>
        <button type="button" className="sheet-done" onClick={close}>
          Готово
        </button>
      </div>
      <div className="sheet-b">{open && <Params />}</div>
    </dialog>
  );
}
