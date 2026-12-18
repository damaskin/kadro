import { isMockMode, mockService } from "@/server/mock/store";
import { Problem, route } from "@/server/problem";
import { asUser } from "@/server/session";

type Context = { params: Promise<{ id: string }> };

export const GET = route(async (request: Request, { params }: Context) => {
  if (!isMockMode()) throw new Problem("not_found", "Файл не найден.");
  const { id } = await params;
  if (!/^\d+$/.test(id)) throw new Problem("not_found", "Такого файла нет.");
  const { bytes, mime } = await asUser(request, async (token) => mockService.fileRaw(token, Number(id)));
  return new Response(new Uint8Array(bytes), {
    headers: {
      "Content-Type": mime,
      "Cache-Control": "private, max-age=3600",
    },
  });
});
