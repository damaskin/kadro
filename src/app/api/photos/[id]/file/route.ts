import { callBackend } from "@/server/backend";
import { parseOrder, toLivePhoto } from "@/server/photos";
import { Problem, route } from "@/server/problem";
import { asUser } from "@/server/session";

type Context = { params: Promise<{ id: string }> };

const EXT: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };

/** Скачивание через наш домен: у файлового хоста нет CORS, а «Сохранить» должно работать. */
export const GET = route(async (request: Request, { params }: Context) => {
  const { id } = await params;
  if (!/^\d+$/.test(id)) throw new Problem("not_found", "Такой работы нет.");
  const photo = toLivePhoto(
    parseOrder(await asUser(request, (token) => callBackend(`api/flux2_orders/${id}/`, { token }))),
  );
  if (!photo?.src) throw new Problem("not_found", "Файл ещё не готов.");
  const file = await fetch(photo.src, { cache: "no-store", signal: AbortSignal.timeout(60_000) }).catch(
    () => null,
  );
  const type = file?.headers.get("content-type")?.split(";")[0] ?? "";
  if (!file?.ok || !file.body || !EXT[type])
    throw new Problem("unreachable", "Файл не скачался. Попробуйте ещё раз.");
  return new Response(file.body, {
    headers: {
      "Content-Type": type,
      "Content-Disposition": `attachment; filename="kadro-${id}.${EXT[type]}"`,
      "Cache-Control": "private, no-store",
    },
  });
});
