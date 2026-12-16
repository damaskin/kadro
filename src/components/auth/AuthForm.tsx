"use client";
import { useRef, useState, type ReactNode } from "react";
import { ApiError } from "@/lib/api/client";

interface FieldSpec {
  name: string;
  label: string;
  type: "email" | "password";
  autoComplete: string;
  hint?: string;
}

const FIELDS = {
  email: { name: "email", label: "Почта", type: "email", autoComplete: "username" },
  password: { name: "password", label: "Пароль", type: "password", autoComplete: "current-password" },
  newPassword: {
    name: "password",
    label: "Придумайте пароль",
    type: "password",
    autoComplete: "new-password",
    hint: "Не короче 8 символов.",
  },
} satisfies Record<string, FieldSpec>;

type Values = Record<"email" | "password", string>;

/** Общая форма входа, регистрации и восстановления: поля, ошибки, ожидание. */
export function AuthForm(props: {
  fields: (keyof typeof FIELDS)[];
  submit: string;
  busy: string;
  /** Возвращает true, если страница уходит дальше и кнопку отпускать не нужно. */
  onSubmit: (values: Values) => Promise<boolean | void>;
  children?: ReactNode;
}) {
  const form = useRef<HTMLFormElement>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [failure, setFailure] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const send = async (data: FormData) => {
    const values = {
      email: String(data.get("email") ?? "").trim(),
      password: String(data.get("password") ?? ""),
    };
    setBusy(true);
    setErrors({});
    setFailure(null);
    try {
      if (await props.onSubmit(values)) return;
    } catch (e) {
      if (!(e instanceof ApiError)) throw e;
      const fields = e.problem.fields ?? {};
      const known = props.fields.map((f) => FIELDS[f].name).filter((name) => fields[name]);
      setErrors(fields);
      if (!known.length) setFailure(e.problem.message);
      const first = known[0] ?? (props.fields.includes("password") ? "password" : "email");
      form.current?.querySelector<HTMLInputElement>(`[name=${first}]`)?.focus();
    }
    setBusy(false);
  };

  return (
    <form
      ref={form}
      noValidate
      // Пока скрипт не загрузился, пароль не должен попасть в адресную строку.
      method="post"
      onSubmit={(e) => {
        e.preventDefault();
        if (!busy) void send(new FormData(e.currentTarget));
      }}
    >
      {failure && (
        <p className="form-err" role="alert">
          {failure}
        </p>
      )}
      {props.fields.map((key) => {
        const field: FieldSpec = FIELDS[key];
        const error = errors[field.name];
        const note = error ? `${field.name}-error` : field.hint ? `${field.name}-hint` : undefined;
        return (
          <div className="field" key={key}>
            <label htmlFor={field.name}>{field.label}</label>
            <input
              id={field.name}
              name={field.name}
              type={field.type}
              autoComplete={field.autoComplete}
              autoCapitalize="none"
              spellCheck={false}
              aria-invalid={error ? true : undefined}
              aria-describedby={note}
            />
            {error ? (
              <p className="err" id={note} role="alert">
                {error}
              </p>
            ) : (
              field.hint && (
                <p className="hint" id={note}>
                  {field.hint}
                </p>
              )
            )}
          </div>
        );
      })}
      {props.children}
      <button className="create" aria-disabled={busy}>
        {busy && <span className="spin" aria-hidden="true" />}
        <span>{busy ? props.busy : props.submit}</span>
      </button>
    </form>
  );
}
