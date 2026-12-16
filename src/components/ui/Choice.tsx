import type { ReactNode } from "react";

interface Option<T> {
  value: T;
  label: ReactNode;
}

/** Ряд взаимоисключающих кнопок: обычные radio, стрелки и Tab работают сами. */
export function Choice<T extends string | number>(props: {
  name: string;
  options: readonly (T | Option<T>)[];
  value: T;
  onChange: (value: T) => void;
  labelledBy?: string;
  label?: string;
  className?: string;
}) {
  return (
    <div
      className={props.className ?? "segs"}
      role="radiogroup"
      aria-labelledby={props.labelledBy}
      aria-label={props.label}
    >
      {props.options.map((o) => {
        const option = typeof o === "object" ? o : { value: o, label: o };
        return (
          <label className="seg" key={option.value}>
            <input
              type="radio"
              className="vh"
              name={props.name}
              checked={option.value === props.value}
              onChange={() => props.onChange(option.value)}
            />
            <span>{option.label}</span>
          </label>
        );
      })}
    </div>
  );
}
