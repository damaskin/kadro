"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Choice } from "@/components/ui/Choice";
import { Icon } from "@/components/ui/Icon";
import { ratioValue } from "@/lib/studio/format";
import {
  CAMERAS,
  COUNTS,
  DURATIONS,
  FACE_QUALITIES,
  PHOTO_MODELS,
  PHOTO_RATIOS,
  SERIES_RATIOS,
  STYLES,
  VIDEO_MODELS,
  VIDEO_RATIOS,
} from "@/lib/studio/params";
import type { Ratio } from "@/lib/studio/types";
import { useStudio } from "@/store/studio";

const ratioOptions = (list: Ratio[]) =>
  list.map((value) => {
    const r = ratioValue(value);
    const [w, h] = r >= 1 ? [14, 14 / r] : [14 * r, 14];
    return {
      value,
      label: (
        <>
          <i className="arg" style={{ width: Math.round(w), height: Math.round(h) }} />
          {value}
        </>
      ),
    };
  });

function Row({ id, label, children }: { id: string; label: string; children: ReactNode }) {
  return (
    <div className="prm">
      <span className="prm-l" id={id}>
        {label}
      </span>
      {children}
    </div>
  );
}

function Select(props: {
  labelledBy: string;
  options: { value: string; label: string }[];
  value: string;
  onChange: (value: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const current = props.options.find((o) => o.value === props.value) ?? props.options[0];

  useEffect(() => {
    if (!open) return;
    const onPointer = (e: PointerEvent) => {
      if (!wrapRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div className="dd" ref={wrapRef}>
      <button
        type="button"
        className="dd-btn"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-labelledby={props.labelledBy}
        onClick={() => setOpen((v) => !v)}
      >
        <span>{current?.label ?? props.value}</span>
        <Icon name="chev" />
      </button>
      {open && (
        <div className="dd-menu" role="listbox" aria-labelledby={props.labelledBy}>
          {props.options.map((o) => {
            const active = o.value === props.value;
            return (
              <button
                type="button"
                role="option"
                key={o.value}
                className="dd-opt"
                aria-selected={active}
                onClick={() => {
                  props.onChange(o.value);
                  setOpen(false);
                }}
              >
                <span>{o.label}</span>
                {active && <Icon name="check" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

function Switch(props: {
  labelledBy: string;
  text: string;
  value: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <label className="switch">
      <input
        type="checkbox"
        role="switch"
        aria-labelledby={props.labelledBy}
        checked={props.value}
        onChange={(e) => props.onChange(e.target.checked)}
      />
      <span>{props.text}</span>
    </label>
  );
}

export function Params() {
  const mode = useStudio((s) => s.mode);
  return (
    <div className="params">
      {mode === "photo" && <PhotoParams />}
      {mode === "video" && <VideoParams />}
      {mode === "face" && <FaceParams />}
      {mode === "series" && <SeriesParams />}
    </div>
  );
}

function PhotoParams() {
  const p = useStudio((s) => s.params.photo);
  const set = useStudio((s) => s.setParam);
  return (
    <>
      <Row id="p-model" label="Модель">
        <Select
          labelledBy="p-model"
          options={PHOTO_MODELS}
          value={p.model}
          onChange={(model) => set("photo", { model })}
        />
      </Row>
      <Row id="p-ratio" label="Формат">
        <Choice
          name="p-ratio"
          labelledBy="p-ratio"
          options={ratioOptions(PHOTO_RATIOS)}
          value={p.ratio}
          onChange={(ratio) => set("photo", { ratio })}
        />
      </Row>
      <Row id="p-count" label="Количество">
        <Choice
          name="p-count"
          labelledBy="p-count"
          options={COUNTS}
          value={p.count}
          onChange={(count) => set("photo", { count })}
        />
      </Row>
      <Row id="p-style" label="Стиль">
        <Choice
          name="p-style"
          labelledBy="p-style"
          options={STYLES.map((s) => s.name)}
          value={p.style}
          onChange={(style) => set("photo", { style })}
        />
      </Row>
    </>
  );
}

function VideoParams() {
  const p = useStudio((s) => s.params.video);
  const set = useStudio((s) => s.setParam);
  return (
    <>
      <Row id="v-model" label="Модель">
        <Select
          labelledBy="v-model"
          options={VIDEO_MODELS}
          value={p.model}
          onChange={(model) => set("video", { model })}
        />
      </Row>
      <Row id="v-ratio" label="Формат">
        <Choice
          name="v-ratio"
          labelledBy="v-ratio"
          options={ratioOptions(VIDEO_RATIOS)}
          value={p.ratio}
          onChange={(ratio) => set("video", { ratio })}
        />
      </Row>
      <Row id="v-duration" label="Длительность">
        <Choice
          name="v-duration"
          labelledBy="v-duration"
          options={DURATIONS.map((value) => ({ value, label: `${value} с` }))}
          value={p.duration}
          onChange={(duration) => set("video", { duration })}
        />
      </Row>
      <Row id="v-camera" label="Движение камеры">
        <Choice
          name="v-camera"
          labelledBy="v-camera"
          options={CAMERAS}
          value={p.camera}
          onChange={(camera) => set("video", { camera })}
        />
      </Row>
      <Row id="v-sound" label="Звук">
        <Switch
          labelledBy="v-sound"
          text="Звук и шумы"
          value={p.sound}
          onChange={(sound) => set("video", { sound })}
        />
      </Row>
    </>
  );
}

function FaceParams() {
  const p = useStudio((s) => s.params.face);
  const set = useStudio((s) => s.setParam);
  return (
    <>
      <Row id="f-quality" label="Качество">
        <Choice
          name="f-quality"
          labelledBy="f-quality"
          options={FACE_QUALITIES}
          value={p.faceQuality}
          onChange={(faceQuality) => set("face", { faceQuality })}
        />
      </Row>
      <Row id="f-expression" label="Мимика">
        <Switch
          labelledBy="f-expression"
          text="Сохранить мимику кадра"
          value={p.keepExpression}
          onChange={(keepExpression) => set("face", { keepExpression })}
        />
      </Row>
    </>
  );
}

function SeriesParams() {
  const p = useStudio((s) => s.params.series);
  const set = useStudio((s) => s.setParam);
  return (
    <>
      <Row id="s-ratio" label="Формат">
        <Choice
          name="s-ratio"
          labelledBy="s-ratio"
          options={ratioOptions(SERIES_RATIOS)}
          value={p.ratio}
          onChange={(ratio) => set("series", { ratio })}
        />
      </Row>
      <Row id="s-subtitles" label="Субтитры">
        <Switch
          labelledBy="s-subtitles"
          text="Показывать в серии"
          value={p.subtitles}
          onChange={(subtitles) => set("series", { subtitles })}
        />
      </Row>
    </>
  );
}
