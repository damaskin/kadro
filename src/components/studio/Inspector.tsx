"use client";
import type { ReactNode } from "react";
import { Bolt, Icon } from "@/components/ui/Icon";
import { whenText } from "@/lib/studio/format";
import type { Work } from "@/lib/studio/types";
import { useStudio } from "@/store/studio";

function Rows({ rows }: { rows: ([string, ReactNode] | false)[] }) {
  return (
    <dl>
      {rows.map(
        (row) =>
          row && (
            <div key={row[0]}>
              <dt>{row[0]}</dt>
              <dd>{row[1]}</dd>
            </div>
          ),
      )}
    </dl>
  );
}

export function Inspector({ work }: { work: Work | null }) {
  return (
    <aside className="insp" aria-label="Подробности">
      {work ? (
        <WorkDetails work={work} />
      ) : (
        <>
          <h2>
            <Icon name="image" />
            Новый кадр
          </h2>
          <p className="empty">Здесь появятся промпт и данные заказа из API.</p>
        </>
      )}
    </aside>
  );
}

/** Всё, что API вернул о заказе. */
function WorkDetails({ work }: { work: Work }) {
  const repeat = useStudio((s) => s.repeat);
  return (
    <>
      <h2>
        <Icon name="image" />
        Заказ № {work.id}
      </h2>
      <p className="when">{whenText(work.createdAt)}</p>
      <p className="ip">{work.prompt}</p>
      <Rows
        rows={[
          [
            "Статус в API",
            <span className="num" key="s">
              {work.apiStatus}
            </span>,
          ],
          ["Формат", work.ratio],
          !!work.size && [
            "Размер",
            <span className="num" key="z">
              {work.size?.join("×")}
            </span>,
          ],
          [
            "Стоимость",
            work.cost === null ? (
              "API не отдал"
            ) : (
              <>
                {work.cost} <Bolt />
              </>
            ),
          ],
          ["Файл", work.src ? "есть" : "ещё нет"],
        ]}
      />
      <div className="ib">
        <button type="button" className="act" onClick={() => repeat(work)}>
          <Icon name="repeat" />
          <span>Повторить</span>
        </button>
      </div>
    </>
  );
}
