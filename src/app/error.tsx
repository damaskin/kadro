"use client";
import { useEffect } from "react";
import { AuthBox } from "@/components/auth/AuthBox";

export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => console.error(error), [error]);
  return (
    <AuthBox title="Студия сломалась" lead="Готовые работы не пропали. Попробуйте открыть её ещё раз.">
      <form action={retry}>
        <button className="create">Открыть заново</button>
      </form>
    </AuthBox>
  );
}
