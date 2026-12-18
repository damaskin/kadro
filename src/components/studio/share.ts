import { photoFileUrl } from "@/lib/api/client";
import { assetUrl } from "@/lib/navigation";
import { serverId } from "@/lib/studio/live";
import { plainText } from "@/lib/studio/mentions";
import type { Work } from "@/lib/studio/types";
import { toast } from "@/store/toast";

/** Адрес файла результата; null — показывать и отдавать нечего. */
function fileUrl(work: Work): string | null {
  const id = serverId(work);
  if (id !== null) return photoFileUrl(id);
  if (work.picture.kind === "demo") return assetUrl(`/demo/${work.picture.key}.webp`);
  return work.picture.kind === "url" ? work.picture.src : null;
}

const fileName = (work: Work) =>
  `kadro-${
    plainText(work.prompt)
      .toLowerCase()
      .replace(/[^\p{L}\d]+/gu, "-")
      .slice(0, 40)
      .replace(/^-|-$/g, "") || "rabota"
  }`;

export function download(work: Work) {
  const url = fileUrl(work);
  if (!url) return toast("Файла нет: этот результат показан для примера.");
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName(work);
  a.click();
  if (work.origin === "demo")
    toast("Скачали картинку-пример: ролики и настоящие кадры появятся после подключения.");
}

export async function share(work: Work) {
  const url = fileUrl(work);
  if (!url) return toast("Делиться пока нечем.");
  try {
    const blob = await (await fetch(url)).blob();
    const file = new File([blob], `${fileName(work)}.${blob.type.split("/")[1] ?? "webp"}`, {
      type: blob.type,
    });
    if (navigator.canShare?.({ files: [file] })) {
      await navigator.share({ files: [file] });
      return;
    }
  } catch (e) {
    if (e instanceof DOMException && e.name === "AbortError") return;
  }
  toast("Этот браузер не умеет делиться файлами.", { label: "Скачать", run: () => download(work) });
}
