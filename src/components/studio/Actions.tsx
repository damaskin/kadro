"use client";
import { useState, type ReactNode } from "react";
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
  run: () => void;
}

export function Actions({ work }: { work: Work | null }) {
  const mode = useStudio((s) => s.mode);
  const list = useActions(work);
  const done = work?.status === "done";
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
  const live = done?.origin === "live";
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
        (live && "Скоро: сервер ещё не умеет увеличивать кадр") ||
        (done?.mode === "photo" && done.upscaled && "Этот кадр уже улучшен"),
      run: () => s.upscale(done!),
    },
    {
      key: "animate",
      icon: "video",
      label: "Оживить в видео",
      why: wait || (isVideo && "Это уже видео"),
      run: () => s.animate(done!),
    },
    {
      key: "extend",
      icon: "skip",
      label: "Продлить",
      why: wait || (done?.mode !== "video" && "Продлить можно только видео"),
      run: () => s.extend(done!),
    },
    {
      key: "faceswap",
      icon: "face",
      label: "Заменить лицо",
      why: wait || (done?.mode === "face" && "Лицо уже заменено"),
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
