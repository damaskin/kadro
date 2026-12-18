"use client";
import { useEffect, type CSSProperties } from "react";
import { Corners } from "@/components/ui/Corners";
import { Icon } from "@/components/ui/Icon";
import { clock, ratioValue } from "@/lib/studio/format";
import { PHOTO_SIZE } from "@/lib/studio/params";
import type { Ratio, Work } from "@/lib/studio/types";
import { currentWork, useStudio } from "@/store/studio";
import { Actions } from "./Actions";
import { useNow, usePhone } from "./hooks";
import { Inspector } from "./Inspector";
import { NotifyButton } from "./NotifyButton";
import { WorkPicture } from "./WorkPicture";

const DEVELOP_MS = 1300;

const ratioStyle = (ratio: Ratio) => ({ "--ar": ratioValue(ratio) }) as CSSProperties;

export function Stage() {
  const work = useStudio(currentWork);
  const next = useStudio((s) => s.params.ratio);
  const ratio = work?.ratio ?? next;
  return (
    <div className="stage-wrap">
      <section className="stage" aria-label="Просмотр результата">
        <div className="vf">
          <Readouts work={work} ratio={ratio} />
          <div
            className={`frame${work && work.status !== "queued" ? "" : " guides"}`}
            style={ratioStyle(ratio)}
          >
            {work ? <WorkFrame work={work} key={work.id} /> : <EmptyFrame />}
            <div className="thirds" aria-hidden="true" />
            <Corners />
          </div>
          {work && (
            <div
              className={`guide${next === work.ratio ? "" : " on"}`}
              style={ratioStyle(next)}
              aria-hidden="true"
            >
              <span>Следующий кадр {next}</span>
            </div>
          )}
        </div>
        <Actions work={work} />
      </section>
      <Inspector work={work} />
    </div>
  );
}

/** Подписи в углах видоискателя: формат, размер, номер и статус заказа в API. */
function Readouts({ work, ratio }: { work: Work | null; ratio: Ratio }) {
  const [w, h] = work?.size ?? PHOTO_SIZE[ratio];
  return (
    <>
      <span className="vf-r r-tl num">
        <span>{ratio}</span>
        <span>
          {w}×{h}
        </span>
      </span>
      <span className="vf-r r-tr">
        {work ? <span className="num">Заказ № {work.id}</span> : <span>Фото</span>}
      </span>
      <span className="vf-r r-bl num">{work && `API: ${work.apiStatus}`}</span>
      <span className="vf-r r-br num" />
    </>
  );
}

function EmptyFrame() {
  const phone = usePhone();
  return (
    <div className="fstate">
      <b>Новый кадр</b>
      <span>Опишите его {phone ? "в «Создать»" : "слева"} и нажмите «Создать»</span>
    </div>
  );
}

function WorkFrame({ work }: { work: Work }) {
  if (work.status === "queued") {
    return (
      <div className="fstate q">
        <Icon name="clock" />
        <b>В очереди</b>
        <span>Можно уйти: заказ останется в библиотеке.</span>
        <NotifyButton work={work} className="act-in" />
      </div>
    );
  }
  if (work.status === "failed") {
    return (
      <>
        <div className="fm" />
        <div className="fstate">
          <Icon name="alert" />
          <b>Не вышло</b>
          <span>{work.note}</span>
        </div>
      </>
    );
  }
  if (work.status === "running") return <RunningFrame work={work} />;
  return <DoneFrame work={work} />;
}

function RunningFrame({ work }: { work: Work }) {
  const now = useNow(true);
  return (
    <>
      <div className="fm" />
      <div className="fstate run q">
        <b>{work.stage}</b>
        <span className="num">Прошло {clock(Math.max(0, (now - work.createdAt) / 1000))}</span>
        <NotifyButton work={work} className="act-in" />
        <div className="fbar wait">
          <i />
        </div>
      </div>
    </>
  );
}

function DoneFrame({ work }: { work: Work }) {
  const settle = useStudio((s) => s.settle);
  const { fresh, id } = work;
  useEffect(() => {
    if (!fresh) return;
    const timer = setTimeout(() => settle(id), DEVELOP_MS);
    return () => clearTimeout(timer);
  }, [fresh, id, settle]);
  return (
    <div className="fm">
      <WorkPicture work={work} describe eager />
      {fresh && <div className="devmask" />}
    </div>
  );
}
