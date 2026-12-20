"use client";
import { useState } from "react";
import { Icon } from "@/components/ui/Icon";
import { clock, etaText, plural } from "@/lib/studio/format";
import { remainingSeconds } from "@/lib/studio/engine";
import { plainText } from "@/lib/studio/mentions";
import { MODES } from "@/lib/studio/modes";
import type { Work } from "@/lib/studio/types";
import { usePlayer } from "@/store/player";
import { feedOf, isActive, isSeries, useStudio } from "@/store/studio";
import { NotifyButton } from "./NotifyButton";
import { PhotosProblem } from "./PhotosProblem";
import { developing, WorkPicture } from "./WorkPicture";

export function statusText(work: Work): string {
  if (work.status === "done") return "Готово";
  if (work.status === "failed") return "Не вышло";
  if (work.status === "queued") return work.sim ? `В очереди · ${etaText(work.sim.eta)}` : "В очереди";
  if (work.progress === null) return work.stage ?? "Создаём";
  const left = remainingSeconds(work);
  return `${Math.floor(work.progress)}%${left === null ? "" : ` · ${etaText(left)}`}`;
}

/** Варианты одного заказа — одной карточкой: первая работа и сколько их всего. */
export function byOrder(list: Work[]): { work: Work; count: number }[] {
  const groups = new Map<string, { work: Work; count: number }>();
  const out: { work: Work; count: number }[] = [];
  for (const work of list) {
    const group = work.batch ? groups.get(work.batch) : undefined;
    if (group) {
      group.count += 1;
      continue;
    }
    const item = { work, count: 1 };
    if (work.batch) groups.set(work.batch, item);
    out.push(item);
  }
  return out;
}

export function Feed() {
  const works = useStudio((s) => s.works);
  const photos = useStudio((s) => s.photos.state);
  const feed = feedOf(works);
  const items = byOrder(feed.items);
  const today = feed.today;
  const loading = photos === "loading" && !works.length;
  return (
    <section className="feed" aria-labelledby="feed-title">
      <div className="sec-h">
        <h2 id="feed-title">Лента</h2>
        {items.length > 0 && (
          <span className="aux num">
            {today ? "Сегодня" : "Последние"}, {items.length}{" "}
            {plural(items.length, "работа", "работы", "работ")}
          </span>
        )}
      </div>
      <HowTo />
      <PhotosProblem />
      {loading ? (
        <div className="grid" aria-busy="true" aria-label="Загружаем работы">
          {[0, 1, 2, 3].map((i) => (
            <div className="ghost" key={i} />
          ))}
        </div>
      ) : items.length ? (
        <div className="grid">
          {items.map(({ work, count }) => (
            <Card work={work} count={count} key={work.id} />
          ))}
        </div>
      ) : (
        photos !== "error" && (
          <div className="empty-feed">
            <b>Здесь появятся ваши кадры</b>
            Опишите первый кадр или возьмите готовую сцену — результат придёт сюда.
          </div>
        )
      )}
    </section>
  );
}

const HOWTO_KEY = "kadro.howto";

function HowTo() {
  const [open, setOpen] = useState(() => {
    try {
      return localStorage.getItem(HOWTO_KEY) !== "done";
    } catch {
      return true;
    }
  });
  const live = useStudio((s) => s.live);
  if (!open) return null;
  return (
    <div className="howto">
      <ol>
        <li>
          <i>1</i>
          <span>Выберите режим и сцену — или опишите кадр сами.</span>
        </li>
        <li>
          <i>2</i>
          <span>
            {live
              ? "Задайте формат, стиль и число вариантов."
              : "Добавьте своё фото или позовите персонажа через @."}
          </span>
        </li>
        <li>
          <i>3</i>
          <span>Нажмите «Создать». Результат появится здесь, копия — в библиотеке.</span>
        </li>
      </ol>
      <button
        type="button"
        className="lnk"
        onClick={() => {
          setOpen(false);
          try {
            localStorage.setItem(HOWTO_KEY, "done");
          } catch {
            /* хранилище закрыто — подсказка вернётся при следующем заходе */
          }
        }}
      >
        Понятно
      </button>
    </div>
  );
}

const SIZES = "(max-width: 899px) 48vw, 240px";

export function Card({ work, count = 1 }: { work: Work; count?: number }) {
  // Карточка заказа выделена, если открыт любой из его вариантов.
  const selected = useStudio(
    (s) =>
      s.selected === work.id ||
      (count > 1 && !!work.batch && s.works.find((w) => w.id === s.selected)?.batch === work.batch),
  );
  const signedIn = useStudio((s) => s.live);
  const openResult = useStudio((s) => s.openResult);
  const { label, icon } = MODES[work.mode];
  const active = isActive(work);
  const variants = count > 1 ? `, ${count} ${plural(count, "вариант", "варианта", "вариантов")}` : "";
  const name = `${label}: ${plainText(work.prompt).slice(0, 60)}${variants}`;

  const hit = (
    <button
      type="button"
      className="card-hit"
      aria-pressed={selected}
      aria-label={work.status === "done" ? name : `${name}, ${statusText(work).toLowerCase()}`}
      onClick={() => {
        openResult(work.id);
        if (isSeries(work) && work.status === "done")
          requestAnimationFrame(() => usePlayer.getState().play());
      }}
    />
  );

  if (active) {
    return (
      <div className={`card q${selected ? " sel" : ""}`}>
        {work.status === "running" && work.progress !== null && (
          <WorkPicture work={work} sizes={SIZES} style={developing(work.progress * 0.6)} />
        )}
        {hit}
        <span className="qic">
          <Icon name={icon} />
        </span>
        <span className="q-t num">{statusText(work)}</span>
        <span className={`q-bar${work.status === "running" && work.progress === null ? " wait" : ""}`}>
          <i
            style={
              work.progress === null
                ? undefined
                : { width: `${work.status === "running" ? work.progress : 0}%` }
            }
          />
        </span>
        {work.status === "queued" ? (
          <NotifyButton work={work} />
        ) : (
          <span className="q-p">{plainText(work.prompt)}</span>
        )}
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

  const duration = work.mode === "photo" ? undefined : work.duration;
  const draft = (work.mode === "video" || work.mode === "series") && work.quality === "draft";
  return (
    <div className={`card${selected ? " sel" : ""}`}>
      <WorkPicture work={work} sizes={SIZES} />
      <span className="badge b-tl">
        <Icon name={icon} />
        {isSeries(work) && "Серия"}
      </span>
      {duration && <span className="badge b-br num">{clock(duration)}</span>}
      {work.mode === "face" ? (
        <span className="badge b-bl ai2">Создано ИИ</span>
      ) : (
        signedIn && work.origin === "demo" && <span className="badge b-bl">Пример</span>
      )}
      {draft ? (
        <span className="badge b-tr dr">Черновик</span>
      ) : (
        (work.mode === "photo" && work.upscaled && <span className="badge b-tr">×2</span>) ||
        (count > 1 && (
          <span className="badge b-tr num" aria-hidden="true">
            <Icon name="cols" />
            {count}
          </span>
        ))
      )}
      {hit}
    </div>
  );
}
