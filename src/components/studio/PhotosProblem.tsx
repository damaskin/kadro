"use client";
import { useStudio } from "@/store/studio";
import { ApiSaid } from "./ProblemNote";

/** API не отдал список заказов или давно не отвечает на вопрос о статусе. */
export function PhotosProblem() {
  const { state, stale, problem } = useStudio((s) => s.photos);
  const reload = useStudio((s) => s.loadPhotos);
  if (state !== "error" && !stale) return null;
  return (
    <div className="works-note" role="status">
      <span>
        <b>{state === "error" ? "Не удалось загрузить заказы." : "Статусы давно не обновлялись."}</b>{" "}
        {problem?.message}
        <ApiSaid problem={problem} />
      </span>
      <button type="button" className="lnk" onClick={() => void reload()}>
        Повторить
      </button>
    </div>
  );
}
