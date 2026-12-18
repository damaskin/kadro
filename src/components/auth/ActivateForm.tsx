"use client";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { ApiSaid } from "@/components/studio/ProblemNote";
import { api } from "@/lib/api/client";
import type { ApiProblem } from "@/lib/api/contract";
import { problemOf } from "@/store/studio";

export function ActivateForm() {
  const params = useSearchParams();
  const uid = params.get("uid") ?? "";
  const token = params.get("token") ?? "";
  const [state, setState] = useState<"loading" | "done" | "error">(uid && token ? "loading" : "error");
  const [error, setError] = useState<ApiProblem | null>(
    uid && token
      ? null
      : { code: "validation", message: "Ссылка подтверждения неполная: нет uid или token." },
  );

  useEffect(() => {
    if (!uid || !token) return;
    let active = true;
    api
      .activate(uid, token)
      .then(() => {
        if (active) setState("done");
      })
      .catch((err) => {
        if (!active) return;
        setError(problemOf(err));
        setState("error");
      });
    return () => {
      active = false;
    };
  }, [uid, token]);

  if (state === "loading") {
    return (
      <p className="notice" role="status">
        Подтверждаем почту…
      </p>
    );
  }

  if (state === "done") {
    return (
      <p className="notice" role="status">
        Почта подтверждена. <Link href="/login">Перейти ко входу</Link>.
      </p>
    );
  }

  return (
    <p className="form-err" role="alert">
      {error?.message ?? "Не получилось подтвердить почту."}
      {error && <ApiSaid problem={error} />}
    </p>
  );
}
