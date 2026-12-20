"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Bolt, Icon, type IconName } from "@/components/ui/Icon";
import { videoPrice } from "@/lib/studio/pricing";
import type { Work } from "@/lib/studio/types";
import { isSeries, useStudio } from "@/store/studio";
import { toast } from "@/store/toast";
import { usePhone } from "./hooks";
import { download, share } from "./share";

interface Action {
  key: string;
  icon: IconName;
  label: ReactNode;
  /** Почему сейчас нельзя. Кнопка остаётся на месте и объясняет это по нажатию. */
  why?: string | false | null;
  primary?: boolean;
  /** К этой работе действие не относится (видео не «оживить»): на телефоне его не показываем. */
  na?: boolean;
  run: () => void;
}

export function Actions({ work }: { work: Work | null }) {
  const mode = useStudio((s) => s.mode);
  const list = useActions(work);
  const phone = usePhone();
  const done = work?.status === "done";
  if (phone) return <PhoneActions list={list} />;
  return (
    <div className="acts" role="group" aria-label="Действия с результатом">
      {list.map((a) => (
        <button
          type="button"
          key={a.key}
          className={`act${a.primary ? " pri" : ""}`}
          aria-disabled={Boolean(a.why)}
          title={a.why || undefined}
          onClick={() => (a.why ? toast(a.why) : a.run())}
        >
          <Icon name={a.icon} />
          <span>{a.label}</span>
        </button>
      ))}
      {work && mode === work.mode && (done || work.status === "failed") && (
        <RemoveButton work={work} key={work.id} />
      )}
    </div>
  );
}

/** На телефоне: три частых действия и главная кнопка «Скачать». Остальное — в меню «•••». */
const SLOTS: string[][] = [["final", "next", "more"], ["edit", "animate", "extend"], ["share"]];

function phoneSplit(list: Action[]) {
  const usable = list.filter((a) => !a.na);
  const primary = usable.find((a) => a.key === "download") ?? null;
  const shown = SLOTS.map((keys) => usable.find((a) => keys.includes(a.key))).filter((a): a is Action =>
    Boolean(a),
  );
  const rest = usable.filter((a) => a !== primary && !shown.includes(a));
  return { primary, shown, rest };
}

function run(a: Action) {
  if (a.why) toast(a.why);
  else a.run();
}

function PhoneActions({ list }: { list: Action[] }) {
  const { primary, shown } = phoneSplit(list);
  return (
    <div className="pacts" role="group" aria-label="Действия с результатом">
      <div className="pacts-row">
        {shown.map((a) => (
          <button
            type="button"
            key={a.key}
            className="act"
            aria-disabled={Boolean(a.why)}
            onClick={() => run(a)}
          >
            <Icon name={a.icon} />
            <span>{a.key === "animate" ? "Оживить" : a.label}</span>
          </button>
        ))}
      </div>
      {primary && (
        <button
          type="button"
          className="act pri big"
          aria-disabled={Boolean(primary.why)}
          onClick={() => run(primary)}
        >
          <Icon name={primary.icon} />
          <span>{primary.label}</span>
        </button>
      )}
    </div>
  );
}

/** Меню «•••» на экране результата: редкие действия, избранное, подробности и удаление. */
export function MoreMenu({ work, onDetails }: { work: Work; onDetails: () => void }) {
  const list = useActions(work);
  const favorite = useStudio((s) => s.favorites.includes(work.id));
  const toggleFavorite = useStudio((s) => s.toggleFavorite);
  const remove = useStudio((s) => s.remove);
  const mode = useStudio((s) => s.mode);
  const [open, setOpen] = useState(false);
  const [sure, setSure] = useState(false);
  const [busy, setBusy] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const { rest } = phoneSplit(list);
  const removable = mode === work.mode && (work.status === "done" || work.status === "failed");

  useEffect(() => {
    if (!open) return;
    const onPointer = (e: PointerEvent) => {
      if (!wrap.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      button.current?.focus();
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    wrap.current?.querySelector<HTMLElement>("[role=menuitem]")?.focus();
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const close = () => {
    setOpen(false);
    setSure(false);
  };

  return (
    <div className="more" ref={wrap}>
      <button
        ref={button}
        type="button"
        className="more-btn"
        aria-label="Ещё действия"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => (open ? close() : setOpen(true))}
      >
        <svg viewBox="0 0 24 24" className="ic fill" aria-hidden="true">
          <circle cx="5" cy="12" r="1.8" />
          <circle cx="12" cy="12" r="1.8" />
          <circle cx="19" cy="12" r="1.8" />
        </svg>
      </button>
      {open && (
        <div className="more-menu" role="menu" aria-label="Ещё действия">
          {rest.map((a) => (
            <button
              type="button"
              role="menuitem"
              key={a.key}
              aria-disabled={Boolean(a.why)}
              onClick={() => {
                close();
                run(a);
              }}
            >
              <Icon name={a.icon} />
              <span>{a.label}</span>
            </button>
          ))}
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              close();
              toggleFavorite(work.id);
            }}
          >
            <Icon name="star" className={favorite ? "fill" : undefined} />
            <span>{favorite ? "Убрать из избранного" : "В избранное"}</span>
          </button>
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              close();
              onDetails();
            }}
          >
            <Icon name="info" />
            <span>Подробности</span>
          </button>
          {removable && (
            <button
              type="button"
              role="menuitem"
              className={`danger${sure ? " sure" : ""}`}
              disabled={busy}
              onClick={async () => {
                if (!sure) return setSure(true);
                setBusy(true);
                await remove(work);
                setBusy(false);
                close();
              }}
            >
              <Icon name="trash" />
              <span>{busy ? "Удаляем…" : sure ? "Удалить навсегда?" : "Удалить"}</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
}

function useActions(work: Work | null): Action[] {
  const mode = useStudio((s) => s.mode);
  const s = useStudio.getState();
  const phone = usePhone();
  const done = work?.status === "done" ? work : null;

  if (mode === "series") {
    const wait = !isSeries(done) && "Серия ещё не собрана";
    return [
      {
        key: "next",
        icon: "skip",
        label: "Следующая серия",
        why: wait && "Сначала соберите серию",
        primary: !wait,
        run: s.startNextEpisode,
      },
      {
        key: "edit",
        icon: "pen",
        label: "Править сцены",
        run: () => {
          if (phone) s.setScreen("create");
          s.lookAt("storyboard");
        },
      },
      { key: "download", icon: "download", label: "Скачать", why: wait, run: () => download(done!) },
      { key: "share", icon: "share", label: "Поделиться", why: wait, run: () => void share(done!) },
    ];
  }

  const wait =
    !done &&
    (work
      ? work.status === "failed"
        ? "Этот кадр не получился"
        : "Дождитесь результата"
      : "Сначала создайте кадр");
  const isVideo = done && (done.mode === "video" || (done.mode === "face" && done.target === "video"));
  const draft = done?.mode === "video" && done.quality === "draft" ? done : null;
  return [
    ...(draft
      ? [
          {
            key: "final",
            icon: "max" as const,
            label: (
              <>
                Сделать финал · {videoPrice(draft.duration, "final", draft.model)} <Bolt />
              </>
            ),
            primary: true,
            run: () => s.makeFinal(draft),
          },
        ]
      : []),
    { key: "more", icon: "refresh", label: "Ещё варианты", why: wait, run: () => s.more(done!) },
    {
      key: "upscale",
      icon: "max",
      label: "Улучшить",
      why:
        wait ||
        (done?.mode !== "photo" && "Улучшать пока можно только фото") ||
        (done?.mode === "photo" && done.upscaled && "Этот кадр уже улучшен"),
      na: Boolean(work && work.mode !== "photo"),
      run: () => s.upscale(done!),
    },
    {
      key: "animate",
      icon: "video",
      label: "Оживить в видео",
      why: wait || (isVideo && "Это уже видео"),
      na: Boolean(work && (work.mode === "video" || (work.mode === "face" && work.target === "video"))),
      run: () => s.animate(done!),
    },
    {
      key: "extend",
      icon: "skip",
      label: "Продлить",
      why: wait || (done?.mode !== "video" && "Продлить можно только видео"),
      na: Boolean(work && work.mode !== "video"),
      run: () => s.extend(done!),
    },
    {
      key: "faceswap",
      icon: "face",
      label: "Заменить лицо",
      why: wait || (done?.mode === "face" && "Лицо уже заменено"),
      na: work?.mode === "face",
      run: () => s.swapFace(done!),
    },
    { key: "download", icon: "download", label: "Скачать", why: wait, run: () => download(done!) },
    { key: "share", icon: "share", label: "Поделиться", why: wait, run: () => void share(done!) },
  ];
}

/** Удаление в два нажатия: первое переспрашивает прямо в кнопке. */
function RemoveButton({ work }: { work: Work }) {
  const remove = useStudio((s) => s.remove);
  const [sure, setSure] = useState(false);
  const [busy, setBusy] = useState(false);
  return (
    <button
      type="button"
      className={`act danger${sure ? " sure" : ""}`}
      disabled={busy}
      onBlur={() => setSure(false)}
      onClick={async () => {
        if (!sure) return setSure(true);
        setBusy(true);
        await remove(work);
        setBusy(false);
      }}
    >
      <Icon name="trash" />
      <span>{busy ? "Удаляем…" : sure ? "Удалить навсегда?" : "Удалить"}</span>
    </button>
  );
}
