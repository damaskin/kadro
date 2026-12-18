"use client";
import { useLayoutEffect, type RefObject } from "react";

const MIN = 112;
const MAX = 240;

/** Поле промпта, которое растёт вместе с текстом. */
export function PromptField(props: {
  id: string;
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  fieldRef: RefObject<HTMLTextAreaElement | null>;
  limit?: number;
  describedBy?: string;
  invalid?: boolean;
}) {
  const { value, onChange, fieldRef } = props;

  useLayoutEffect(() => {
    const el = fieldRef.current;
    if (!el) return;
    el.style.height = "0";
    el.style.height = `${Math.min(MAX, Math.max(MIN, el.scrollHeight))}px`;
  }, [value, fieldRef]);

  return (
    <div className="pf-wrap">
      <textarea
        ref={fieldRef}
        className="pf-in"
        id={props.id}
        value={value}
        rows={4}
        maxLength={props.limit}
        placeholder={props.placeholder}
        autoComplete="off"
        aria-describedby={props.describedBy}
        aria-invalid={props.invalid || undefined}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  );
}
