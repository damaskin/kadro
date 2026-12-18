"use client";
import { Icon, type IconName } from "@/components/ui/Icon";
import { megabytes, nearestRatio } from "@/lib/studio/format";
import type { UploadSlot } from "@/lib/studio/types";
import { useStudio } from "@/store/studio";
import { toast } from "@/store/toast";
import { useAttention } from "./hooks";
import { Picture } from "./WorkPicture";

const MAX_PHOTO = 10;
const MAX_VIDEO = 50;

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
          });
          toast("Референс загружен и сохранён");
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
    <div className="slotw" ref={ref}>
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
          {upload.kind === "video" && upload.picture.kind === "none" ? (
            <div className="sf-vid">
              <Icon name="video" />
            </div>
          ) : (
            <Picture picture={upload.picture} sizes="180px" />
          )}
          <span>{upload.name}</span>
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
  const files = useStudio((s) => s.files.items);
  const selectedFileId = useStudio((s) => s.selectedFileId);
  const attachReferenceFile = useStudio((s) => s.attachReferenceFile);

  return (
    <div className="blk">
      <div className="blk-h">
        <h2>Своё фото и референсы</h2>
        <RulesLink />
      </div>
      <div className="slots">
        <UploadSlotView slot="photo-own" icon="upload" title="Своё фото" hint="Фото · до 10 МБ" />
        <UploadSlotView slot="photo-ref" icon="image" title="Референс стиля" hint="Фото · до 10 МБ" />
      </div>
      {files.length > 0 && (
        <div className="saved-refs" role="group" aria-label="Сохранённые референсы">
          <span className="saved-refs-l">Сохранённые:</span>
          {files.slice(0, 6).map((f) => (
            <button
              type="button"
              key={f.id}
              className={`saved-ref${selectedFileId === f.id ? " on" : ""}`}
              aria-pressed={selectedFileId === f.id}
              aria-label={`Выбрать референс № ${f.id}`}
              onClick={() => attachReferenceFile(f)}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={f.previewUrl ?? f.url} alt="" loading="lazy" />
            </button>
          ))}
        </div>
      )}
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
