"use client";
import type { ReactNode } from "react";
import { Avatar } from "@/components/ui/Avatar";
import { Bolt, Icon } from "@/components/ui/Icon";
import { clock, SIZE, whenText } from "@/lib/studio/format";
import { peopleIn } from "@/lib/studio/mentions";
import { MODES } from "@/lib/studio/modes";
import { personOf } from "@/lib/studio/people";
import { SCENE_SECONDS } from "@/lib/studio/series";
import type { Quality, Work } from "@/lib/studio/types";
import { isSeries, useStudio } from "@/store/studio";
import { Mentions } from "./Mentions";

const qualityText = (q: Quality) => (q === "draft" ? "черновик, 480p" : "финал, 1080p");

type Row = [string, ReactNode] | false | null | undefined | 0 | "";

function Rows({ rows }: { rows: Row[] }) {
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
  const mode = useStudio((s) => s.mode);
  return (
    <aside className="insp" aria-label="Подробности">
      {work ? (
        <WorkDetails work={work} />
      ) : mode === "series" ? (
        <DraftSeries />
      ) : (
        <>
          <h2>
            <Icon name={MODES[mode].icon} />
            Новый кадр
          </h2>
          <p className="empty">Здесь появятся промпт и параметры выбранного результата.</p>
        </>
      )}
    </aside>
  );
}

function DraftSeries() {
  const series = useStudio((s) => s.series);
  const idea = useStudio((s) => s.prompts.series);
  const { ratio, quality } = useStudio((s) => s.params.series);
  return (
    <>
      <h2>
        <Icon name="film" />
        Серия {series.episode}, черновик
      </h2>
      <p className="when">Ещё не собрана</p>
      <p className="ip">{idea ? <Mentions text={idea} /> : "Идея пока не написана"}</p>
      <div className="cast">
        {peopleIn(idea).map((p) => (
          <span key={p.key}>
            <Avatar kind={p.avatar} />
            {p.short}
          </span>
        ))}
      </div>
      <Rows
        rows={[
          ["Сцен", series.scenes.length],
          ["Длительность", clock(series.scenes.length * SCENE_SECONDS)],
          ["Голос", series.voice],
          ["Музыка", series.music],
          ["Формат", ratio],
          ["Качество", qualityText(quality)],
        ]}
      />
    </>
  );
}

function sizeOf(work: Work) {
  if (work.mode !== "photo") return SIZE[work.ratio];
  if (work.size) return `${work.size[0]}×${work.size[1]}`;
  return work.upscaled ? SIZE[work.ratio].replace(/\d+/g, (d) => String(Number(d) * 2)) : SIZE[work.ratio];
}

function WorkDetails({ work }: { work: Work }) {
  const favorite = useStudio((s) => s.favorites.includes(work.id));
  const toggleFavorite = useStudio((s) => s.toggleFavorite);
  const repeat = useStudio((s) => s.repeat);
  const title = isSeries(work) ? `Серия ${work.episode}. ${work.title}` : MODES[work.mode].label;
  const filmed = work.mode === "video" || work.mode === "series" ? work : null;
  return (
    <>
      <h2>
        <Icon name={MODES[work.mode].icon} />
        {title}
        {work.mode === "photo" && work.upscaled && ", улучшено"}
      </h2>
      <p className="when">
        {whenText(work.createdAt)}
        {work.project && `, ${work.project}`}
      </p>
      <p className="ip">
        <Mentions text={work.prompt} />
      </p>
      <Rows
        rows={[
          ["Режим", MODES[work.mode].label],
          isSeries(work) && ["Сцен", work.scenes.length],
          isSeries(work) && ["Длительность", clock(work.duration)],
          isSeries(work) && ["Голос", work.voice],
          isSeries(work) && ["Музыка", work.music],
          (work.mode === "video" || (work.mode === "photo" && work.origin === "demo")) && [
            "Модель",
            work.model,
          ],
          ["Формат", work.ratio],
          filmed ? ["Качество", qualityText(filmed.quality)] : ["Размер", sizeOf(work)],
          work.mode === "video" && ["Длительность", `${work.duration} с`],
          work.mode === "video" && ["Камера", work.camera],
          work.mode === "face" && ["Лицо", personOf(work.person)?.name],
          work.mode === "face" && ["Метка", "Создано ИИ"],
          work.mode === "photo" && work.style !== "Без стиля" && ["Стиль", work.style],
          work.seed !== null && !isSeries(work) && ["Сид", work.seed],
          work.cost !== null && [
            "Стоимость",
            <>
              {work.status === "failed" && "0, вернули "}
              {work.cost} <Bolt />
            </>,
          ],
        ]}
      />
      <div className="ib">
        <button type="button" className="act" onClick={() => repeat(work)}>
          <Icon name="repeat" />
          <span>Повторить</span>
        </button>
        <button type="button" className="act" aria-pressed={favorite} onClick={() => toggleFavorite(work.id)}>
          <Icon name="star" />
          <span>{favorite ? "В избранном" : "В избранное"}</span>
        </button>
      </div>
    </>
  );
}
