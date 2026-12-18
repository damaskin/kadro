"use client";
import { useRef } from "react";
import { Choice } from "@/components/ui/Choice";
import { Icon } from "@/components/ui/Icon";
import type { ClientFileItem } from "@/lib/api/contract";
import { DEMO_PROJECTS } from "@/lib/studio/demo-works";
import { clock, plural, whenText } from "@/lib/studio/format";
import { plainText } from "@/lib/studio/mentions";
import { MODES } from "@/lib/studio/modes";
import { personOf } from "@/lib/studio/people";
import type { Work } from "@/lib/studio/types";
import { isSeries, useStudio, type LibraryFilter } from "@/store/studio";
import { statusText } from "./Feed";
import { usePhone } from "./hooks";
import { Mentions } from "./Mentions";
import { PhotosProblem } from "./PhotosProblem";
import { WorkPicture } from "./WorkPicture";

const FILTERS: { value: LibraryFilter; label: string }[] = [
  { value: "all", label: "Все" },
  { value: "photo", label: "Фото" },
  { value: "video", label: "Видео" },
  { value: "face", label: "Замена лица" },
  { value: "series", label: "Мини-сериалы" },
  { value: "favorites", label: "Избранное" },
];

const NO_PROJECT = "none";

export function Library() {
  const { works, favorites, filter, project, live, photos } = useStudio();
  const setFilter = useStudio((s) => s.setFilter);
  const setProject = useStudio((s) => s.setProject);
  const loadMore = useStudio((s) => s.loadMore);

  const list = works.filter(
    (w) =>
      (filter === "all" || (filter === "favorites" ? favorites.includes(w.id) : w.mode === filter)) &&
      (live || project === "all" || (project === NO_PROJECT ? !w.project : w.project === project)),
  );
  // После входа часть работ ещё на сервере, в загруженном списке их нет.
  const total = live ? photos.total + works.filter((w) => w.origin === "demo").length : works.length;

  return (
    <section className="lib" id="library" aria-labelledby="library-title">
      <div className="sec-h">
        <h2 id="library-title">Моя библиотека</h2>
        <span className="aux num">
          {total} {plural(total, "работа", "работы", "работ")}
        </span>
        {!live && (
          <div className="right">
            <select
              className="sel"
              aria-label="Проект"
              value={project}
              onChange={(e) => setProject(e.target.value)}
            >
              <option value="all">Все проекты</option>
              <option value={NO_PROJECT}>Без проекта</option>
              {DEMO_PROJECTS.map((p) => (
                <option key={p}>{p}</option>
              ))}
            </select>
          </div>
        )}
      </div>
      <Choice
        name="library"
        label="Что показать"
        className="filters"
        options={FILTERS}
        value={filter}
        onChange={setFilter}
      />
      <PhotosProblem />
      <ul className="lib-list">
        {list.map((w) => (
          <Row work={w} key={w.id} />
        ))}
        {!list.length && photos.state !== "loading" && photos.state !== "error" && <Empty filter={filter} />}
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
      {live && <SavedFilesSection />}
    </section>
  );
}

function SavedFilesSection() {
  const files = useStudio((s) => s.files);
  const uploading = useStudio((s) => s.uploadingFile);
  const uploadFile = useStudio((s) => s.uploadFile);
  const attachReferenceFile = useStudio((s) => s.attachReferenceFile);
  const toggleFileFavorite = useStudio((s) => s.toggleFileFavorite);
  const removeFile = useStudio((s) => s.removeFile);
  const inputRef = useRef<HTMLInputElement>(null);

  return (
    <div className="lib-files" aria-labelledby="saved-files-title">
      <div className="sec-h">
        <h3 id="saved-files-title">Сохранённые референсы</h3>
        <span className="aux num">
          {files.items.length} {plural(files.items.length, "файл", "файла", "файлов")}
          {files.keepDays !== null ? ` · хранятся ${files.keepDays} дн.` : ""}
        </span>
        <div className="right">
          <input
            ref={inputRef}
            type="file"
            className="vh"
            accept="image/jpeg,image/png,image/webp"
            onChange={(e) => {
              const f = e.target.files?.[0];
              e.target.value = "";
              if (f) void uploadFile(f);
            }}
          />
          <button
            type="button"
            className="btn"
            disabled={uploading}
            onClick={() => inputRef.current?.click()}
          >
            <Icon name="upload" />
            {uploading ? "Загружаем…" : "Загрузить референс"}
          </button>
        </div>
      </div>
      {files.items.length > 0 && (
        <ul className="lib-list">
          {files.items.map((file) => (
            <FileRow
              key={file.id}
              file={file}
              onUse={() => attachReferenceFile(file)}
              onFavorite={() => void toggleFileFavorite(file)}
              onRemove={() => void removeFile(file)}
            />
          ))}
        </ul>
      )}
    </div>
  );
}

function FileRow({
  file,
  onUse,
  onFavorite,
  onRemove,
}: {
  file: ClientFileItem;
  onUse: () => void;
  onFavorite: () => void;
  onRemove: () => void;
}) {
  const size = file.width && file.height ? `${file.width}×${file.height}` : null;
  const meta = [`№ ${file.id}`, size, file.origin].filter(Boolean).join(", ");
  return (
    <li className="lr lr-file">
      <button
        type="button"
        className="lr-th"
        aria-label={`Использовать референс № ${file.id}`}
        onClick={onUse}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={file.previewUrl ?? file.url} alt={`Референс № ${file.id}`} loading="lazy" />
      </button>
      <div className="lr-main">
        <p className="lr-p">Референс № {file.id}</p>
        <p className="lr-meta num">{meta}</p>
      </div>
      <span className="lr-when">{whenText(file.createdAt)}</span>
      <span className="lr-acts">
        <button
          type="button"
          className="ibtn"
          aria-label="Использовать в Фото"
          title="Использовать в Фото"
          onClick={onUse}
        >
          <Icon name="image" />
        </button>
        <button
          type="button"
          className="ibtn"
          aria-pressed={file.favorite}
          aria-label="Избранное"
          title="Избранное"
          onClick={onFavorite}
        >
          <Icon name="star" />
        </button>
        <button
          type="button"
          className="ibtn"
          aria-label={`Удалить референс № ${file.id}`}
          title="Удалить"
          onClick={onRemove}
        >
          <Icon name="trash" />
        </button>
      </span>
    </li>
  );
}

function Empty({ filter }: { filter: LibraryFilter }) {
  const setMode = useStudio((s) => s.setMode);
  const setScreen = useStudio((s) => s.setScreen);
  const phone = usePhone();
  const target = filter === "all" || filter === "favorites" ? "photo" : filter;
  return (
    <li className="lib-empty">
      <b>Здесь пока пусто</b>
      {filter === "favorites"
        ? "Отметьте работу звёздочкой — она появится тут."
        : "Создайте первую работу — она появится тут со статусом."}
      <div>
        <button
          type="button"
          className="act"
          onClick={() => {
            setMode(target);
            if (phone) setScreen("create");
            else window.document.getElementById("canvas")?.scrollTo({ top: 0 });
          }}
        >
          <Icon name={MODES[target].icon} />
          <span>Перейти: {MODES[target].label}</span>
        </button>
      </div>
    </li>
  );
}

function metaText(w: Work) {
  const quality = (q: "draft" | "final") => (q === "draft" ? "черновик" : "финал");
  switch (w.mode) {
    case "photo":
      return [w.ratio, w.origin === "demo" && w.model, w.upscaled && "улучшено"].filter(Boolean).join(", ");
    case "video":
      return `${w.duration} с, ${w.ratio}, ${quality(w.quality)}`;
    case "face":
      return `лицо: ${personOf(w.person)?.name}, метка «Создано ИИ»`;
    case "series":
      return `${w.scenes.length} ${plural(w.scenes.length, "сцена", "сцены", "сцен")}, ${clock(w.duration)}, ${quality(w.quality)}`;
  }
}

function Row({ work }: { work: Work }) {
  const favorite = useStudio((s) => s.favorites.includes(work.id));
  const select = useStudio((s) => s.select);
  const setScreen = useStudio((s) => s.setScreen);
  const repeat = useStudio((s) => s.repeat);
  const toggleFavorite = useStudio((s) => s.toggleFavorite);
  const phone = usePhone();
  const { label, icon } = MODES[work.mode];
  const statusIcon = work.status === "done" ? "check" : work.status === "failed" ? "alert" : "clock";
  return (
    <li className="lr">
      <button
        type="button"
        className="lr-th"
        aria-label={`Открыть: ${plainText(work.prompt).slice(0, 50)}`}
        onClick={() => {
          select(work.id);
          if (phone) setScreen("results");
          else window.document.getElementById("canvas")?.scrollTo({ top: 0 });
        }}
      >
        {work.status !== "queued" && <WorkPicture work={work} sizes="72px" />}
      </button>
      <div className="lr-main">
        <p className="lr-p">
          {isSeries(work) && (
            <b>
              Серия {work.episode}. {work.title}.{" "}
            </b>
          )}
          <Mentions text={work.prompt} />
        </p>
        <p className="lr-meta">{metaText(work)}</p>
      </div>
      <span className="lr-mode">
        <Icon name={icon} />
        {label}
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
          aria-label="Повторить: подставить промпт и параметры"
          title="Повторить"
          onClick={() => repeat(work)}
        >
          <Icon name="repeat" />
        </button>
        <button
          type="button"
          className="ibtn"
          aria-pressed={favorite}
          aria-label="Избранное"
          title="Избранное"
          onClick={() => toggleFavorite(work.id)}
        >
          <Icon name="star" />
        </button>
      </span>
    </li>
  );
}
