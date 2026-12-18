import { photoFileUrl } from "@/lib/api/client";
import type { Work } from "@/lib/studio/types";
import { toast } from "@/store/toast";

const fileName = (work: Work) =>
  `kadro-${work.id}-${
    work.prompt
      .toLowerCase()
      .replace(/[^\p{L}\d]+/gu, "-")
      .slice(0, 40)
      .replace(/^-|-$/g, "") || "foto"
  }`;

export function download(work: Work) {
  const a = document.createElement("a");
  a.href = photoFileUrl(work.id);
  a.download = fileName(work);
  a.click();
}

export async function share(work: Work) {
  try {
    const res = await fetch(photoFileUrl(work.id));
    if (!res.ok) return toast(`Файл не скачался: наш сервер ответил ${res.status}.`);
    const blob = await res.blob();
    const file = new File([blob], `${fileName(work)}.${blob.type.split("/")[1] ?? "jpg"}`, {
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
