"use client";
import { useEffect, useRef, type ReactNode } from "react";

/** Нативный <dialog>: ловушка фокуса, Esc и затемнение достаются от браузера. */
export function Modal(props: {
  title: string;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (el && !el.open) el.showModal();
  }, []);
  return (
    <dialog
      ref={ref}
      className="modal"
      aria-labelledby="modal-title"
      onClose={props.onClose}
      onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}
    >
      <h2 id="modal-title">{props.title}</h2>
      {props.children}
      <div className="dlg-f">
        {props.footer ?? (
          <button type="button" className="btn pri" onClick={() => ref.current?.close()}>
            Понятно
          </button>
        )}
      </div>
    </dialog>
  );
}
