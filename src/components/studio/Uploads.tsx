"use client";
import { useRef } from "react";
import { Icon, type IconName } from "@/components/ui/Icon";
import { megabytes, nearestRatio } from "@/lib/studio/format";
import type { UploadSlot } from "@/lib/studio/types";
import { useStudio } from "@/store/studio";
import { toast } from "@/store/toast";
import { useAttention, usePhone } from "./hooks";
import { Picture } from "./WorkPicture";

const MAX_PHOTO = 10;
const MAX_VIDEO = 50;

/** Фото подходит для загрузки; иначе объясняет, что не так. */
function photoProblem(file: File): string | null {
  if (!file.type.startsWith("image/")) return "Нужно фото: JPG, PNG или WebP.";
  const size = megabytes(file.size);
  if (size > MAX_PHOTO) {
    return `Файл ${Math.ceil(size)} МБ — больше лимита ${MAX_PHOTO} МБ. Сожмите его или выберите другой.`;
  }
  return null;
}

/** Настоящие пропорции файла: кадр просмотра подстроится под них. */
async function photoRatio(src: string) {
  const img = new window.Image();
  img.src = src;
  await img.decode();
  return nearestRatio(img.naturalWidth, img.naturalHeight);
}

function UploadSlotView(props: {
  slot: UploadSlot;
  icon: IconName;
  title: string;
  hint: string;
  video?: boolean;
}) {
  const upload = useStudio((s) => s.uploads[props.slot]);
  const live = useStudio((s) => s.live);
  const setUpload = useStudio((s) => s.setUpload);
  const uploadFile = useStudio((s) => s.uploadFile);
  const attachReferenceFile = useStudio((s) => s.attachReferenceFile);
  const ref = useAttention<HTMLDivElement>(props.slot);

  const pick = async (file: File) => {
    const isVideo = file.type.startsWith("video/");
    if (!isVideo && !file.type.startsWith("image/")) {
      toast(props.video ? "Нужно фото или видео." : "Нужно фото: JPG, PNG или WebP.");
      return;
    }
    const max = isVideo ? MAX_VIDEO : MAX_PHOTO;
    const size = megabytes(file.size);
    if (size > max) {
      toast(`Файл ${Math.ceil(size)} МБ — больше лимита ${max} МБ. Сожмите его или выберите другой.`);
      return;
    }
    if (isVideo) {
      setUpload(props.slot, { name: file.name, kind: "video", picture: { kind: "none" }, ratio: "9:16" });
      toast("Видео добавлено");
      return;
    }
    if (props.slot === "photo-ref") {
      // Референс сразу попадает в «Ранее загруженные» — его можно будет выбрать снова.
      const saved = await uploadFile(file);
      if (saved) {
        attachReferenceFile(saved);
        toast(live ? "Референс загружен и сохранён" : "Референс добавлен");
        return;
      }
    }
    const src = URL.createObjectURL(file);
    try {
      const ratio = await photoRatio(src);
      if (live && props.slot === "photo-own") {
        const saved = await uploadFile(file);
        if (saved) {
          URL.revokeObjectURL(src);
          setUpload(props.slot, {
            name: file.name,
            kind: "photo",
            picture: { kind: "url", src: saved.url },
            ratio,
            fileId: saved.id,
          });
          toast("Фото загружено и сохранено");
          return;
        }
      }
      setUpload(props.slot, { name: file.name, kind: "photo", picture: { kind: "url", src }, ratio });
      toast("Фото добавлено");
    } catch {
      URL.revokeObjectURL(src);
      toast("Этот файл не открылся. Сохраните фото как JPG или PNG и попробуйте снова.");
    }
  };

  return (
    <div className="slotw" data-slot={props.slot} ref={ref}>
      <label className="slot">
        <input
          type="file"
          className="vh"
          accept={props.video ? "image/*,video/*" : "image/*"}
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = "";
            if (file) void pick(file);
          }}
        />
        <Icon name={props.icon} />
        <b>{props.title}</b>
        <small>{props.hint}</small>
      </label>
      {upload && (
        <div className="slot-fill">
          <span className="sf-th">
            {upload.kind === "video" && upload.picture.kind === "none" ? (
              <span className="sf-vid">
                <Icon name="video" />
              </span>
            ) : (
              <Picture picture={upload.picture} sizes="180px" />
            )}
          </span>
          <span className="sf-t">
            <b>{props.slot === "photo-ref" ? "Референс" : props.title}</b>
            <small>{props.slot === "photo-ref" ? "выбран" : upload.name}</small>
          </span>
          <button
            type="button"
            className="slot-x"
            aria-label={`Убрать: ${upload.name}`}
            onClick={() => setUpload(props.slot, null)}
          >
            <Icon name="x" />
          </button>
        </div>
      )}
    </div>
  );
}

function FromWorks({ slot }: { slot: UploadSlot }) {
  const take = useStudio((s) => s.uploadFromWorks);
  return (
    <div className="slotw">
      <button type="button" className="slot" onClick={() => take(slot)}>
        <Icon name="grid" />
        <b>Из моих генераций</b>
        <small>возьмём выбранный кадр</small>
      </button>
    </div>
  );
}

function RulesLink() {
  const open = useStudio((s) => s.openDialog);
  return (
    <button type="button" className="lnk" onClick={() => open("rules")}>
      Правила загрузки
    </button>
  );
}

export function PhotoUploads() {
  const hasFiles = useStudio((s) => s.files.items.length > 0);
  return (
    <div className="blk">
      <div className="blk-h">
        <h2>Своё фото и референсы</h2>
        <RulesLink />
      </div>
      <div className="slots">
        <UploadSlotView slot="photo-own" icon="upload" title="Своё фото" hint="до 10 МБ" />
        <UploadSlotView slot="photo-ref" icon="image" title="Референс стиля" hint="до 10 МБ" />
      </div>
      {hasFiles && <SavedRefs />}
    </div>
  );
}

const SHOWN_REFS = 12;

/** Ранее загруженные картинки: нажатие делает картинку референсом стиля, повторное — убирает. */
function SavedRefs() {
  const files = useStudio((s) => s.files.items);
  const selectedFileId = useStudio((s) => s.selectedFileId);
  const uploading = useStudio((s) => s.uploadingFile);
  const attachReferenceFile = useStudio((s) => s.attachReferenceFile);
  const uploadFile = useStudio((s) => s.uploadFile);
  const setScreen = useStudio((s) => s.setScreen);
  const phone = usePhone();
  const input = useRef<HTMLInputElement>(null);

  const add = async (file: File) => {
    const why = photoProblem(file);
    if (why) return toast(why);
    const saved = await uploadFile(file);
    if (saved) attachReferenceFile(saved);
  };

  const showAll = () => {
    if (phone) setScreen("library");
    requestAnimationFrame(() =>
      window.document.getElementById("saved-files")?.scrollIntoView({ block: "start" }),
    );
  };

  return (
    <div className="refs">
      <div className="refs-h">
        <span id="refs-title">Ранее загруженные</span>
        <button type="button" className="lnk refs-all" onClick={showAll}>
          Все <span className="num">{files.length}</span>
        </button>
      </div>
      <div className="refs-row" role="group" aria-labelledby="refs-title">
        <button
          type="button"
          className="ref-add"
          aria-label="Загрузить новую картинку"
          disabled={uploading}
          onClick={() => input.current?.click()}
        >
          {uploading ? <span className="spin" aria-hidden="true" /> : <Icon name="plus" />}
        </button>
        <input
          ref={input}
          type="file"
          className="vh"
          tabIndex={-1}
          accept="image/jpeg,image/png,image/webp"
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = "";
            if (file) void add(file);
          }}
        />
        {files.slice(0, SHOWN_REFS).map((f, i) => {
          const on = selectedFileId === f.id;
          return (
            <button
              type="button"
              key={f.id}
              className="ref"
              aria-pressed={on}
              aria-label={on ? `Референс ${i + 1} выбран, убрать` : `Выбрать референс ${i + 1}`}
              onClick={() => attachReferenceFile(f)}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={f.previewUrl ?? f.url} alt="" loading="lazy" />
              {on && (
                <span className="ref-ok" aria-hidden="true">
                  <Icon name="check" />
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function VideoUploads() {
  return (
    <div className="blk">
      <div className="blk-h">
        <h2>Начальный кадр</h2>
        <span className="aux">необязательно</span>
        <RulesLink />
      </div>
      <div className="slots">
        <UploadSlotView slot="video-start" icon="upload" title="Загрузить фото" hint="Фото · до 10 МБ" />
        <FromWorks slot="video-start" />
      </div>
    </div>
  );
}

export function FaceTarget() {
  return (
    <div className="blk">
      <div className="blk-h">
        <h2>Куда вставить</h2>
        <RulesLink />
      </div>
      <div className="slots">
        <UploadSlotView
          slot="face-target"
          icon="upload"
          title="Фото или видео"
          hint="Фото до 10 МБ, видео до 50 МБ"
          video
        />
        <FromWorks slot="face-target" />
      </div>
      <div className="rules" role="note" aria-label="Правила замены лица">
        <p>
          <Icon name="shield" className="ok" />
          <span>Можно: своё лицо из «Мой образ» и персонажей, которые дали согласие.</span>
        </p>
        <p>
          <Icon name="ban" className="no" />
          <span>Нельзя: чужие лица без согласия, публичных людей, детей, интимные сцены.</span>
        </p>
        <p>
          <Icon name="info" className="no" />
          <em>На каждом результате будет метка «Создано ИИ».</em>
        </p>
      </div>
    </div>
  );
}
