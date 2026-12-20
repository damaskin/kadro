"use client";
import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { Corners } from "@/components/ui/Corners";
import { Icon } from "@/components/ui/Icon";
import { remainingSeconds } from "@/lib/studio/engine";
import { clock, etaText, plural, ratioValue, SIZE, SIZE_DRAFT, timecode } from "@/lib/studio/format";
import { plainText } from "@/lib/studio/mentions";
import { MODES } from "@/lib/studio/modes";
import { personOf } from "@/lib/studio/people";
import { SCENE_SECONDS } from "@/lib/studio/series";
import type { Ratio, SeriesWork, Work } from "@/lib/studio/types";
import { usePlayer } from "@/store/player";
import { currentWork, isSeries, useStudio } from "@/store/studio";
import { Actions, MoreMenu } from "./Actions";
import { useCalm, useNow, usePhone } from "./hooks";
import { Inspector } from "./Inspector";
import { Mentions } from "./Mentions";
import { NotifyButton } from "./NotifyButton";
import { Player, sceneAt } from "./Player";
import { developing, Picture, WorkPicture } from "./WorkPicture";

const SIZES = "(max-width: 899px) 94vw, 720px";
const DEVELOP_MS = 1300;

const ratioStyle = (ratio: Ratio) => ({ "--ar": ratioValue(ratio) }) as CSSProperties;

const durationOf = (w: Work) => (w.mode === "photo" ? undefined : w.duration);

export function Stage() {
  const work = useStudio(currentWork);
  const mode = useStudio((s) => s.mode);
  const params = useStudio((s) => s.params);
  const load = usePlayer((s) => s.load);
  const unload = usePlayer((s) => s.unload);

  const shown = mode === "series" && !isSeries(work) ? null : work;
  const playable = shown?.status === "done" && durationOf(shown) ? shown : null;
  const playId = playable?.id ?? null;
  const total = playable ? durationOf(playable)! : 0;
  useEffect(() => {
    if (playId) load(playId, total);
    else unload();
  }, [playId, total, load, unload]);

  const next = mode === "photo" || mode === "video" ? params[mode].ratio : null;
  const ratio = shown?.ratio ?? (mode === "face" ? "4:5" : params[mode].ratio);
  // Подробности на телефоне раскрываются из меню «•••» и закрываются при смене работы.
  const [details, setDetails] = useState<string | null>(null);
  const open = details !== null && details === (shown?.id ?? "");

  return (
    <div className="stage-wrap" data-details={open ? "" : undefined}>
      <section className="stage" aria-label="Просмотр результата">
        <ResultHead
          work={shown}
          onDetails={() => {
            setDetails(shown?.id ?? "");
            requestAnimationFrame(() =>
              window.document.querySelector(".insp")?.scrollIntoView({ block: "start", behavior: "smooth" }),
            );
          }}
        />
        <div className="vf" style={ratioStyle(ratio)}>
          <Readouts work={shown} ratio={ratio} />
          <div
            className={`frame${shown && shown.status !== "queued" ? "" : " guides"}`}
            style={ratioStyle(ratio)}
          >
            {shown ? <WorkFrame work={shown} key={shown.id} /> : <EmptyFrame />}
            <div className="thirds" aria-hidden="true" />
            <Corners />
          </div>
          {shown && next && (
            <div
              className={`guide${next === shown.ratio ? "" : " on"}`}
              style={ratioStyle(next)}
              aria-hidden="true"
            >
              <span>Следующий кадр {next}</span>
            </div>
          )}
        </div>
        {playable && <Player work={playable} />}
        {shown && <Variants work={shown} />}
        {shown && <PromptLine work={shown} />}
        <Actions work={shown} />
      </section>
      <Inspector work={shown} />
    </div>
  );
}

/** Шапка экрана результата на телефоне: назад к ленте и меню «•••». */
function ResultHead({ work, onDetails }: { work: Work | null; onDetails: () => void }) {
  const setResultView = useStudio((s) => s.setResultView);
  return (
    <div className="rhead">
      <button type="button" className="rback" onClick={() => setResultView("list")}>
        <Icon name="chevr" />
        Результаты
      </button>
      {work && <MoreMenu work={work} onDetails={onDetails} key={work.id} />}
    </div>
  );
}

/** Варианты одного заказа — полоской миниатюр под картинкой. */
function Variants({ work }: { work: Work }) {
  const works = useStudio((s) => s.works);
  const batch = work.batch ? works.filter((w) => w.batch === work.batch) : [];
  const select = useStudio((s) => s.select);
  if (batch.length < 2) return null;
  return (
    <div className="vars" role="group" aria-label="Варианты">
      {batch.map((w, i) => (
        <button
          type="button"
          key={w.id}
          className="var"
          aria-pressed={w.id === work.id}
          aria-label={`Вариант ${i + 1}${w.status === "done" ? "" : ", ещё не готов"}`}
          onClick={() => select(w.id)}
        >
          {w.status === "done" && <WorkPicture work={w} sizes="56px" />}
        </button>
      ))}
    </div>
  );
}

/** Промпт работы и быстрый повтор — без таблицы параметров. */
function PromptLine({ work }: { work: Work }) {
  const repeat = useStudio((s) => s.repeat);
  return (
    <div className="rprompt">
      <p>
        <Mentions text={work.prompt} />
      </p>
      <button type="button" className="lnk" onClick={() => repeat(work)}>
        Повторить
      </button>
    </div>
  );
}

/** Подписи в углах видоискателя. */
function Readouts({ work, ratio }: { work: Work | null; ratio: Ratio }) {
  const mode = useStudio((s) => s.mode);
  const draftSeries = useStudio((s) => s.series);
  const seriesDraft = useStudio((s) => s.params.series.quality === "draft");
  const time = usePlayer((s) => s.time);

  let size = SIZE[ratio];
  let right: ReactNode = <span>{MODES[mode].label}</span>;
  let left = "";
  let bottom = "";

  if (!work && mode === "series") {
    const n = draftSeries.scenes.length;
    if (seriesDraft) size = `${SIZE_DRAFT[ratio]}, черновик`;
    right = <span>Серия {draftSeries.episode}</span>;
    left = timecode(0);
    bottom = `${n} ${plural(n, "сцена", "сцены", "сцен")}`;
  } else if (work) {
    if (work.mode === "photo" && work.size) size = `${work.size[0]}×${work.size[1]}`;
    else if ((work.mode === "video" || work.mode === "series") && work.quality === "draft") {
      size = `${SIZE_DRAFT[ratio]}, черновик`;
    }
    if (isSeries(work)) {
      right = (
        <>
          <span>Серия {work.episode}</span>
          <span>{work.music}</span>
        </>
      );
      bottom = `${work.scenes.length} ${plural(work.scenes.length, "сцена", "сцены", "сцен")}`;
    } else {
      right = (
        <>
          <span>{MODES[work.mode].label}</span>
          {work.mode === "face" ? (
            <span>Лицо: {personOf(work.person)?.name}</span>
          ) : (
            work.origin === "demo" && <span>{work.model}</span>
          )}
        </>
      );
      if (work.seed) bottom = `Сид ${work.seed}`;
    }
    if (durationOf(work)) left = timecode(work.status === "done" ? time : 0);
    else if (work.mode === "photo" && work.style !== "Без стиля") left = `Стиль: ${work.style.toLowerCase()}`;
  }

  return (
    <>
      <span className="vf-r r-tl num">
        <span>{ratio}</span>
        <span>{size}</span>
      </span>
      <span className="vf-r r-tr">{right}</span>
      <span className="vf-r r-bl num">{left}</span>
      <span className="vf-r r-br num">{bottom}</span>
    </>
  );
}

function EmptyFrame() {
  const mode = useStudio((s) => s.mode);
  const scenes = useStudio((s) => s.series.scenes);
  const episode = useStudio((s) => s.series.episode);
  const phone = usePhone();
  if (mode === "series") {
    const started = scenes.some((s) => s.state !== "sketch");
    return (
      <>
        <div className="fm">
          {scenes[0] && (
            <Picture
              picture={{ kind: "demo", key: scenes[0].picture, variant: 0 }}
              sizes={SIZES}
              className="sc on sketch"
            />
          )}
        </div>
        <div className="fstate run">
          <b>Черновик серии {episode}</b>
          <span>
            {phone ? "Проверьте сцены в «Создать»" : "Проверьте сцены в раскадровке ниже"} и нажмите «
            {started ? "Пересобрать серию" : "Собрать серию"}»
          </span>
        </div>
      </>
    );
  }
  const where = phone ? "в «Создать»" : "слева";
  return (
    <div className="fstate">
      <b>Новый кадр</b>
      <span>
        {mode === "face"
          ? "Выберите лицо и кадр, куда его вставить"
          : `Опишите его ${where} или выберите готовую сцену`}
      </span>
    </div>
  );
}

function WorkFrame({ work }: { work: Work }) {
  const demo = work.origin === "demo";
  if (work.status === "queued") {
    const eta = work.sim?.eta;
    return (
      <div className="fstate q">
        <Icon name="clock" />
        <b>В очереди{eta ? ` · ${etaText(eta)}` : ""}</b>
        <span>
          {demo
            ? "Результат появится здесь и в библиотеке."
            : "Можно уйти: результат сохранится в библиотеке."}
        </span>
        <NotifyButton work={work} className="act-in" />
      </div>
    );
  }
  if (work.status === "failed") {
    return (
      <>
        <div className="fm">
          {work.picture.kind !== "none" && (
            <WorkPicture work={work} sizes={SIZES} style={{ filter: "grayscale(1) brightness(.35)" }} />
          )}
        </div>
        <div className="fstate">
          <Icon name="alert" />
          <b>Не вышло</b>
          <span>{work.note}</span>
        </div>
      </>
    );
  }
  if (work.status === "running") return <RunningFrame work={work} />;
  return isSeries(work) ? <SeriesFrame work={work} /> : <DoneFrame work={work} />;
}

function RunningFrame({ work }: { work: Work }) {
  const now = useNow(work.progress === null);
  const left = remainingSeconds(work);
  const title = isSeries(work) ? "Собираем серию" : (work.stage ?? "Создаём");
  if (work.progress === null) {
    return (
      <>
        <div className="fm" />
        <div className="fstate run q">
          <b>{title}</b>
          <span className="num">Идёт {clock(Math.max(0, (now - work.createdAt) / 1000))}</span>
          <NotifyButton work={work} className="act-in" />
          <div className="fbar wait">
            <i />
          </div>
        </div>
      </>
    );
  }
  const current = isSeries(work)
    ? work.scenes[
        work.todo[Math.min(work.todo.length - 1, Math.floor((work.progress / 90) * work.todo.length))] ?? 0
      ]
    : null;
  return (
    <>
      <div className="fm">
        {current ? (
          <Picture
            key={current.id}
            picture={{ kind: "demo", key: current.picture, variant: 0 }}
            sizes={SIZES}
            className="sc on sketch"
            eager
          />
        ) : (
          <WorkPicture work={work} sizes={SIZES} style={developing(work.progress)} eager />
        )}
      </div>
      <div className="fstate run">
        <b className="num">
          {title} · {Math.floor(work.progress)}%
        </b>
        {left !== null && <span className="num">{etaText(left)}</span>}
        <div className="fbar">
          <i style={{ width: `${work.progress}%` }} />
        </div>
      </div>
    </>
  );
}

function DoneFrame({ work }: { work: Work }) {
  const settle = useStudio((s) => s.settle);
  const time = usePlayer((s) => (s.workId === work.id ? s.time : 0));
  const total = usePlayer((s) => s.total);
  const calm = useCalm();
  const { fresh, id } = work;
  useEffect(() => {
    if (!fresh) return;
    const timer = setTimeout(() => settle(id), DEVELOP_MS);
    return () => clearTimeout(timer);
  }, [fresh, id, settle]);

  const k = durationOf(work) && total && !calm ? time / total : 0;
  const style = k
    ? { transform: `scale(${1.02 + 0.1 * k}) translate(${-2 * k}%, ${-1.4 * k}%)`, transition: "none" }
    : undefined;
  return (
    <div className="fm">
      <WorkPicture work={work} sizes={SIZES} style={style} describe eager />
      {work.mode === "face" && <span className="ai">Создано ИИ</span>}
      {fresh && <div className="devmask" />}
    </div>
  );
}

function SeriesFrame({ work }: { work: SeriesWork }) {
  const time = usePlayer((s) => (s.workId === work.id ? s.time : 0));
  const calm = useCalm();
  const index = sceneAt(time, work.scenes.length);
  const k = (time - index * SCENE_SECONDS) / SCENE_SECONDS;
  return (
    <div className="fm">
      {work.scenes.map((s, i) => (
        <Picture
          key={s.id}
          picture={{ kind: "demo", key: s.picture, variant: 0 }}
          sizes={SIZES}
          alt={i === index ? plainText(s.text) : ""}
          className={`sc${s.state === "sketch" ? " sketch" : ""}${i === index ? " on" : ""}`}
          style={
            i === index && !calm
              ? { transform: `scale(${1 + 0.06 * k}) translate(${-1.5 * k}%, ${-k}%)` }
              : undefined
          }
          eager
        />
      ))}
      {work.subtitles && <p className="subt">{plainText(work.scenes[index].text)}</p>}
    </div>
  );
}
