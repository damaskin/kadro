"use client";
import { useStudio } from "@/store/studio";

/** Сервер не отдал работы или давно не отвечает на вопрос о статусе. */
export function PhotosProblem() {
  const { state, stale } = useStudio((s) => s.photos);
  const reload = useStudio((s) => s.loadPhotos);
  if (state !== "error" && !stale) return null;
  return (
    <div className="works-note" role="status">
      <span>
        <b>{state === "error" ? "Не удалось загрузить работы." : "Статусы давно не обновлялись."}</b>{" "}
        {state === "error" ? "Они на месте, сервер не отвечает." : "Генерация идёт, но сервер не отвечает."}
      </span>
      <button type="button" className="lnk" onClick={() => void reload()}>
        Повторить
      </button>
    </div>
  );
}
