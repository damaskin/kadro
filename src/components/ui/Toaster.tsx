"use client";
import { useToast } from "@/store/toast";
import { useState } from "react";

export function Toaster() {
  const toast = useToast((s) => s.toast);
  const hide = useToast((s) => s.hide);
  // Пока сообщение уезжает, его текст должен остаться на месте.
  const [shown, setShown] = useState(toast);
  if (toast && toast !== shown) setShown(toast);
  return (
    <div className={`toast${toast ? " on" : ""}`} role="status" aria-live="polite">
      <span>
        {shown?.text}
        {shown?.detail && <code className="api-said">Ответ API: {shown.detail}</code>}
      </span>
      {shown?.action && (
        <button
          type="button"
          tabIndex={toast ? 0 : -1}
          onClick={() => {
            hide();
            shown.action?.run();
          }}
        >
          {shown.action.label}
        </button>
      )}
    </div>
  );
}
