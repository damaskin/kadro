"use client";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState, type FormEvent } from "react";
import { ApiSaid } from "@/components/studio/ProblemNote";
import { api } from "@/lib/api/client";
import type { ApiProblem } from "@/lib/api/contract";
import { problemOf } from "@/store/studio";

export function RecoverConfirmForm() {
  const params = useSearchParams();
  const uid = params.get("uid") ?? "";
  const token = params.get("token") ?? "";
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<ApiProblem | null>(null);

  if (!uid || !token) {
    return (
      <p className="form-err" role="alert">
        Ссылка для сброса пароля неполная: не хватает параметров uid или token. Запросите письмо ещё раз.
      </p>
    );
  }

  if (done) {
    return (
      <p className="notice" role="status">
        Пароль обновлён. Теперь можно <Link href="/login">войти с новым паролем</Link>.
      </p>
    );
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setError(null);
    if (password.length < 8) {
      setError({ code: "validation", message: "Пароль — не короче 8 символов." });
      return;
    }
    setBusy(true);
    try {
      await api.confirmRecover(uid, token, password);
      setDone(true);
    } catch (err) {
      setError(problemOf(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={(e) => void submit(e)} noValidate>
      <div className="field">
        <label htmlFor="recover-password">Новый пароль</label>
        <input
          id="recover-password"
          type="password"
          autoComplete="new-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          aria-invalid={error !== null}
        />
        <p className="hint">Не короче 8 символов.</p>
      </div>
      {error && (
        <p className="form-err" role="alert">
          {error.message}
          <ApiSaid problem={error} />
        </p>
      )}
      <button type="submit" className="create" disabled={busy}>
        {busy ? "Сохраняем…" : "Сохранить новый пароль"}
      </button>
    </form>
  );
}
