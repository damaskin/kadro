"use client";
import { Icon } from "@/components/ui/Icon";
import { plural } from "@/lib/studio/format";
import { feedOf, isActive } from "@/lib/studio/live";
import type { Work } from "@/lib/studio/types";
import { useStudio } from "@/store/studio";
import { NotifyButton } from "./NotifyButton";
import { PhotosProblem } from "./PhotosProblem";
import { WorkPicture } from "./WorkPicture";

export function statusText(work: Work): string {
  if (work.status === "done") return "Готово";
  if (work.status === "failed") return "Не вышло";
  return work.stage;
}

export function Feed() {
  const works = useStudio((s) => s.works);
  const photos = useStudio((s) => s.photos.state);
  const { items, today } = feedOf(works);
  const loading = photos === "loading" && !works.length;
  return (
    <section className="feed" aria-labelledby="feed-title">
      <div className="sec-h">
        <h2 id="feed-title">Лента</h2>
        {items.length > 0 && (
          <span className="aux num">
            {today ? "Сегодня" : "Последние"}, {items.length}{" "}
            {plural(items.length, "заказ", "заказа", "заказов")}
          </span>
        )}
      </div>
      <PhotosProblem />
      {loading ? (
        <div className="grid" aria-busy="true" aria-label="Загружаем заказы">
          {[0, 1, 2, 3].map((i) => (
            <div className="ghost" key={i} />
          ))}
        </div>
      ) : items.length ? (
        <div className="grid">
          {items.map((w) => (
            <Card work={w} key={w.id} />
          ))}
        </div>
      ) : (
        photos === "ready" && (
          <div className="empty-feed">
            <b>Заказов пока нет</b>
            API вернул пустой список. Опишите первый кадр — заказ появится здесь.
          </div>
        )
      )}
    </section>
  );
}

function Card({ work }: { work: Work }) {
  const selected = useStudio((s) => s.selected === work.id);
  const select = useStudio((s) => s.select);
  const name = `Заказ № ${work.id}: ${work.prompt.slice(0, 60)}`;

  const hit = (
    <button
      type="button"
      className="card-hit"
      aria-pressed={selected}
      aria-label={work.status === "done" ? name : `${name}, ${statusText(work).toLowerCase()}`}
      onClick={() => select(work.id)}
    />
  );

  if (isActive(work)) {
    return (
      <div className={`card q${selected ? " sel" : ""}`}>
        {hit}
        <span className="qic">
          <Icon name="image" />
        </span>
        <span className="q-t num">{statusText(work)}</span>
        <span className="q-bar wait">
          <i />
        </span>
        {work.status === "queued" ? <NotifyButton work={work} /> : <span className="q-p">{work.prompt}</span>}
      </div>
    );
  }

  if (work.status === "failed") {
    return (
      <div className={`card failed${selected ? " sel" : ""}`}>
        {hit}
        <span className="qic">
          <Icon name="alert" />
        </span>
        <b>Не вышло</b>
        <span>{work.note}</span>
      </div>
    );
  }

  return (
    <div className={`card${selected ? " sel" : ""}`}>
      <WorkPicture work={work} />
      <span className="badge b-tl num">№ {work.id}</span>
      {hit}
    </div>
  );
}
