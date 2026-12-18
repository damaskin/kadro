"use client";
import { useState } from "react";
import { Icon, type IconName } from "@/components/ui/Icon";
import type { Work } from "@/lib/studio/types";
import { useStudio } from "@/store/studio";
import { toast } from "@/store/toast";
import { download, share } from "./share";

interface Action {
  key: string;
  icon: IconName;
  label: string;
  /** Почему сейчас нельзя. Кнопка остаётся на месте и объясняет это по нажатию. */
  why?: string | false | null;
  run: () => void;
}

export function Actions({ work }: { work: Work | null }) {
  const more = useStudio((s) => s.more);
  const done = work?.status === "done" ? work : null;
  const wait =
    !done &&
    (work
      ? work.status === "failed"
        ? "Этот заказ не получился"
        : "Дождитесь результата"
      : "Сначала создайте кадр");
  const list: Action[] = [
    { key: "more", icon: "refresh", label: "Ещё вариант", why: !work && wait, run: () => more(work!) },
    { key: "download", icon: "download", label: "Скачать", why: wait, run: () => download(done!) },
    { key: "share", icon: "share", label: "Поделиться", why: wait, run: () => void share(done!) },
  ];
  return (
    <div className="acts" role="group" aria-label="Действия с результатом">
      {list.map((a) => (
        <button
          type="button"
          key={a.key}
          className="act"
          aria-disabled={Boolean(a.why)}
          title={a.why || undefined}
          onClick={() => (a.why ? toast(a.why) : a.run())}
        >
          <Icon name={a.icon} />
          <span>{a.label}</span>
        </button>
      ))}
      {work && <RemoveButton work={work} key={work.id} />}
    </div>
  );
}

/** Удаление в два нажатия: первое переспрашивает прямо в кнопке. Удаляет заказ в API. */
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
      <span>{busy ? "Удаляем…" : sure ? "Удалить заказ?" : "Удалить"}</span>
    </button>
  );
}
