"use client";
import { Icon } from "@/components/ui/Icon";
import { plural, whenText } from "@/lib/studio/format";
import type { Work } from "@/lib/studio/types";
import { useStudio } from "@/store/studio";
import { statusText } from "./Feed";
import { usePhone } from "./hooks";
import { PhotosProblem } from "./PhotosProblem";
import { WorkPicture } from "./WorkPicture";

/** Все заказы фото из API, по страницам. */
export function Library() {
  const works = useStudio((s) => s.works);
  const photos = useStudio((s) => s.photos);
  const loadMore = useStudio((s) => s.loadMore);
  const total = Math.max(photos.total, works.length);
  return (
    <section className="lib" id="library" aria-labelledby="library-title">
      <div className="sec-h">
        <h2 id="library-title">Моя библиотека</h2>
        <span className="aux num">
          {photos.state === "ready" || works.length
            ? `${total} ${plural(total, "заказ", "заказа", "заказов")} в API`
            : photos.state === "error"
              ? "API не ответил"
              : "Загружаем…"}
        </span>
      </div>
      <PhotosProblem />
      <ul className="lib-list">
        {works.map((w) => (
          <Row work={w} key={w.id} />
        ))}
        {!works.length && photos.state === "ready" && <Empty />}
      </ul>
      {photos.nextPage !== null && (
        <div className="lib-more">
          <button
            type="button"
            className="btn"
            onClick={() => void loadMore()}
            disabled={photos.state === "loading"}
          >
            {photos.state === "loading" ? "Загружаем…" : "Показать ещё"}
          </button>
        </div>
      )}
    </section>
  );
}

function Empty() {
  const setScreen = useStudio((s) => s.setScreen);
  const lookAt = useStudio((s) => s.lookAt);
  const phone = usePhone();
  return (
    <li className="lib-empty">
      <b>Здесь пока пусто</b>
      Создайте первый кадр — заказ появится тут со статусом из API.
      <div>
        <button
          type="button"
          className="act"
          onClick={() => {
            if (phone) setScreen("create");
            lookAt("prompt");
          }}
        >
          <Icon name="image" />
          <span>Описать кадр</span>
        </button>
      </div>
    </li>
  );
}

function Row({ work }: { work: Work }) {
  const select = useStudio((s) => s.select);
  const setScreen = useStudio((s) => s.setScreen);
  const repeat = useStudio((s) => s.repeat);
  const phone = usePhone();
  const statusIcon = work.status === "done" ? "check" : work.status === "failed" ? "alert" : "clock";
  const meta = [`№ ${work.id}`, work.ratio, work.size?.join("×"), `API: ${work.apiStatus}`]
    .filter(Boolean)
    .join(", ");
  return (
    <li className="lr">
      <button
        type="button"
        className="lr-th"
        aria-label={`Открыть заказ № ${work.id}`}
        onClick={() => {
          select(work.id);
          if (phone) setScreen("results");
          else window.document.getElementById("canvas")?.scrollTo({ top: 0 });
        }}
      >
        {work.status === "done" && <WorkPicture work={work} />}
      </button>
      <div className="lr-main">
        <p className="lr-p">{work.prompt}</p>
        <p className="lr-meta num">{meta}</p>
      </div>
      <span className="lr-mode">
        <Icon name="image" />
        Фото
      </span>
      <span className={`lr-st ${work.status}`}>
        <Icon name={statusIcon} />
        <span className="num">{work.status === "failed" ? work.note : statusText(work)}</span>
      </span>
      <span className="lr-when">{whenText(work.createdAt)}</span>
      <span className="lr-acts">
        <button
          type="button"
          className="ibtn"
          aria-label="Повторить: подставить промпт и формат"
          title="Повторить"
          onClick={() => repeat(work)}
        >
          <Icon name="repeat" />
        </button>
      </span>
    </li>
  );
}
