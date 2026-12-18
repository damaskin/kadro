"use client";
import Image from "next/image";
import { useEffect, useRef, type CSSProperties } from "react";
import { Bolt, Icon } from "@/components/ui/Icon";
import { assetUrl } from "@/lib/navigation";
import { clock, plural } from "@/lib/studio/format";
import { scenePrice } from "@/lib/studio/pricing";
import { MAX_SCENES, MIN_SCENES, SCENE_SECONDS } from "@/lib/studio/series";
import type { Scene } from "@/lib/studio/types";
import { usePlayer } from "@/store/player";
import { creditCount, isBuilding, useStudio } from "@/store/studio";
import { useAttention } from "./hooks";
import { Mentions } from "./Mentions";
import { sceneAt } from "./Player";

const STATE_LABEL = { sketch: "Эскиз", draft: "480p", final: "Финал" } as const;

export function Storyboard() {
  const series = useStudio((s) => s.series);
  const building = useStudio(isBuilding);
  const add = useStudio((s) => s.sceneAdd);
  const box = useAttention<HTMLDivElement>("storyboard");
  const n = series.scenes.length;
  const total = n * SCENE_SECONDS;
  return (
    <div className="sb" ref={box}>
      <div className="sb-h">
        <h2>Раскадровка</h2>
        <span className="aux num">
          Серия {series.episode}: {n} {plural(n, "сцена", "сцены", "сцен")}, {clock(total)}
        </span>
        <div className="sb-tools">
          <button type="button" className="mini" onClick={add} disabled={n >= MAX_SCENES || building}>
            <Icon name="plus" />
            Сцена
          </button>
        </div>
      </div>
      <div className="sb-body">
        <div className="sb-labels" aria-hidden="true">
          <span />
          <span>
            <Icon name="film" />
            Сцены
          </span>
          <span>
            <Icon name="mic" />
            Голос
          </span>
          <span>
            <Icon name="music" />
            Музыка
          </span>
        </div>
        <div className="lanes" style={{ "--n": n, "--secs": total } as CSSProperties}>
          <div className="ruler" aria-hidden="true">
            {series.scenes.map((s, i) => (
              <span key={s.id} style={{ left: `${(i / n) * 100}%` }}>
                {clock(i * SCENE_SECONDS)}
              </span>
            ))}
          </div>
          <div className="clips">
            {series.scenes.map((s, i) => (
              <Clip key={s.id} scene={s} index={i} count={n} building={building} />
            ))}
          </div>
          <VoiceLane voice={series.voice} count={n} />
          <MusicLane music={series.music} />
          <Playhead />
        </div>
      </div>
    </div>
  );
}

function Clip({
  scene,
  index,
  count,
  building,
}: {
  scene: Scene;
  index: number;
  count: number;
  building: boolean;
}) {
  const editing = useStudio((s) => s.series.editing === scene.id);
  const built = useStudio((s) => s.series.builtId);
  const price = useStudio((s) => scenePrice(s.params.series.quality));
  const edit = useStudio((s) => s.editSceneStart);
  const save = useStudio((s) => s.editSceneSave);
  const remove = useStudio((s) => s.sceneRemove);
  const reshoot = useStudio((s) => s.sceneReshoot);
  const now = usePlayer(
    (s) => built !== null && s.workId === built && s.playing && sceneAt(s.time, count) === index,
  );
  const seek = usePlayer((s) => s.seek);
  const busy = scene.progress !== null;
  const locked = building || busy;
  const number = index + 1;
  const className = ["clip", scene.state === "sketch" ? "sketchy" : scene.state, now && "now"]
    .filter(Boolean)
    .join(" ");
  const picture = (
    <Image
      src={assetUrl(`/demo/${scene.picture}.webp`)}
      alt=""
      fill
      sizes="(max-width: 899px) 170px, 260px"
    />
  );
  const marks = (
    <>
      <span className="clip-n">{number}</span>
      <span className="clip-q">{busy ? "Снимаем" : STATE_LABEL[scene.state]}</span>
      <span className="clip-p">
        <i style={{ width: `${scene.progress ?? 0}%` }} />
      </span>
    </>
  );

  return (
    <div className={className}>
      {built ? (
        <button
          type="button"
          className="clip-th"
          aria-label={`Перейти к сцене ${number}`}
          onClick={() => seek(index * SCENE_SECONDS + 0.01)}
        >
          {picture}
          {marks}
        </button>
      ) : (
        <div className="clip-th">
          {picture}
          {marks}
        </div>
      )}
      {editing ? (
        <SceneEditor scene={scene} number={number} onSave={(text) => save(scene.id, text)} />
      ) : (
        <>
          <p className="clip-txt">
            <Mentions text={scene.text} />
          </p>
          <div className="clip-tools">
            <button
              type="button"
              className="mini"
              onClick={() => edit(scene.id)}
              disabled={locked}
              aria-label={`Править сцену ${number}`}
            >
              <Icon name="pen" />
              Править
            </button>
            {(scene.state !== "sketch" || built) && (
              <button
                type="button"
                className={`mini${scene.state === "sketch" ? " hot" : ""}`}
                onClick={() => reshoot(scene.id)}
                disabled={locked}
                aria-label={`Переснять только сцену ${number}, ${creditCount(price)}`}
              >
                <Icon name="refresh" />
                <span>
                  Переснять · {price}&nbsp;
                  <Bolt />
                </span>
              </button>
            )}
            <button
              type="button"
              className="mini icon"
              onClick={() => remove(scene.id)}
              disabled={locked || count <= MIN_SCENES}
              aria-label={`Убрать сцену ${number}`}
            >
              <Icon name="trash" />
            </button>
          </div>
        </>
      )}
    </div>
  );
}

function SceneEditor({
  scene,
  number,
  onSave,
}: {
  scene: Scene;
  number: number;
  onSave: (text: string) => void;
}) {
  const ref = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    const el = ref.current;
    el?.focus();
    el?.setSelectionRange(el.value.length, el.value.length);
  }, []);
  const save = () => onSave(ref.current?.value ?? scene.text);
  return (
    <>
      <textarea
        ref={ref}
        className="clip-ed"
        aria-label={`Текст сцены ${number}`}
        defaultValue={scene.text}
        maxLength={300}
        onKeyDown={(e) => {
          if (e.key === "Escape") onSave(scene.text);
          else if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) save();
          else return;
          e.preventDefault();
        }}
      />
      <div className="clip-tools">
        <button type="button" className="mini hot" onClick={save}>
          <Icon name="check" />
          Готово
        </button>
      </div>
    </>
  );
}

/** Форма волны: псевдослучайная, но одна и та же для одной сцены. */
function bars(seed: number) {
  let x = seed * 9301 + 49297;
  return Array.from({ length: 18 }, (_, i) => {
    x = (x * 9301 + 49297) % 233280;
    const height = 4 + (x / 233280) * 16;
    return <rect key={i} x={i * 4} y={12 - height / 2} width={2.2} height={height} rx={0.6} />;
  });
}

function VoiceLane({ voice, count }: { voice: string; count: number }) {
  const off = voice === "Без голоса";
  return (
    <div className={`lane lane-v${off ? " off" : ""}`}>
      {!off &&
        Array.from({ length: count }, (_, i) => (
          <div className="lseg" key={i}>
            <svg viewBox="0 0 100 24" preserveAspectRatio="none" aria-hidden="true">
              {bars(i + 3)}
            </svg>
          </div>
        ))}
      <span className="lane-tag">{off ? voice : `Голос: ${voice.toLowerCase()}`}</span>
    </div>
  );
}

const swell = (i: number) => 4 + 3 * Math.abs(Math.sin(i * 0.7));
const STEPS = Array.from({ length: 80 }, (_, i) => i);
const MUSIC_PATH =
  `M0 12 ${STEPS.map((i) => `L${i * 5} ${(12 - swell(i)).toFixed(1)}`).join(" ")} L400 12 ` +
  `${STEPS.map((i) => `L${400 - i * 5} ${(12 + swell(i)).toFixed(1)}`).join(" ")}Z`;

function MusicLane({ music }: { music: string }) {
  const off = music === "Без музыки";
  return (
    <div className={`lane lane-m${off ? " off" : ""}`}>
      {!off && (
        <svg viewBox="0 0 400 24" preserveAspectRatio="none" aria-hidden="true">
          <path d={MUSIC_PATH} />
        </svg>
      )}
      <span className="lane-tag">{off ? music : `Музыка: ${music.toLowerCase()}`}</span>
    </div>
  );
}

function Playhead() {
  const built = useStudio((s) => s.series.builtId);
  const share = usePlayer((s) => (s.workId === built && s.total ? (s.time / s.total) * 100 : 0));
  if (!built) return null;
  return <i className="ph" style={{ left: `${share}%` }} aria-hidden="true" />;
}
