"use client";
import { useRef, type PointerEvent } from "react";
import { Icon } from "@/components/ui/Icon";
import { clock } from "@/lib/studio/format";
import { SCENE_SECONDS } from "@/lib/studio/series";
import type { Work } from "@/lib/studio/types";
import { usePlayer } from "@/store/player";
import { isSeries } from "@/store/studio";

export const sceneAt = (time: number, count: number) => Math.min(count - 1, Math.floor(time / SCENE_SECONDS));

export function Player({ work }: { work: Work }) {
  const { time, total, playing, toggle, seek } = usePlayer();
  const dragging = useRef(false);
  const share = total ? (time / total) * 100 : 0;
  const scenes = isSeries(work) ? work.scenes : null;

  const seekTo = (e: PointerEvent<HTMLDivElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    seek(((e.clientX - box.left) / box.width) * total);
  };

  return (
    <div className="pbar">
      <button type="button" className="pb-play" aria-label={playing ? "Пауза" : "Смотреть"} onClick={toggle}>
        <Icon name={playing ? "pause" : "play"} className="fill" />
      </button>
      <span className="pb-t num">
        {clock(time)} / {clock(total)}
      </span>
      <div
        className="scrub"
        role="slider"
        tabIndex={0}
        aria-label="Перемотка"
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={Math.round(time)}
        aria-valuetext={`${clock(time)} из ${clock(total)}`}
        onPointerDown={(e) => {
          dragging.current = true;
          e.currentTarget.setPointerCapture(e.pointerId);
          seekTo(e);
        }}
        onPointerMove={(e) => dragging.current && seekTo(e)}
        onPointerUp={() => (dragging.current = false)}
        onPointerCancel={() => (dragging.current = false)}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") seek(time + 1);
          else if (e.key === "ArrowLeft") seek(time - 1);
          else if (e.key === "Home") seek(0);
          else if (e.key === "End") seek(total);
          else if (e.key === " ") toggle();
          else return;
          e.preventDefault();
        }}
      >
        <div className="scrub-segs">{scenes ? scenes.map((s) => <i key={s.id} />) : <i />}</div>
        <i className="scrub-fill" style={{ width: `${share}%` }} />
        <i className="scrub-head" style={{ left: `${share}%` }} />
      </div>
      <span className="pb-s">
        {scenes
          ? `Сцена ${sceneAt(time, scenes.length) + 1} из ${scenes.length}`
          : work.mode === "video" && `Камера: ${work.camera.toLowerCase()}`}
      </span>
    </div>
  );
}
