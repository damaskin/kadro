import { z } from "zod";
import type { CreatedPhotos, LivePhoto, PhotoPage } from "@/lib/api/contract";
import { PROMPT_LIMIT, STYLES } from "@/lib/studio/params";
import { BackendRefusal, callBackend, toProblem } from "@/server/backend";
import { assertSameOrigin, readBody } from "@/server/input";
import { BLOCKED_PROMPT, isBlockedPrompt } from "@/lib/moderation";
import { OrderPage, parseOrder, PHOTO_SIZE, promptWithStyle, toLivePhoto } from "@/server/photos";
import { Problem, route } from "@/server/problem";
import { asUser } from "@/server/session";

const Body = z.object({
  prompt: z.string().trim().min(1, "Опишите кадр.").max(PROMPT_LIMIT, `Не длиннее ${PROMPT_LIMIT} символов.`),
  style: z.enum(STYLES.map((s) => s.name) as [string, ...string[]]),
  ratio: z.enum(["1:1", "4:5", "9:16", "16:9"]),
  count: z.int().min(1).max(4),
});

const Page = z.coerce.number().int().min(1).max(10_000).catch(1);

export const GET = route(async (request: Request) =>
  asUser(request, async (token) => {
    const page = Page.parse(new URL(request.url).searchParams.get("page"));
    const data = OrderPage.parse(await callBackend(`api/flux2-orders/?page=${page}`, { token }));
    const body: PhotoPage = {
      items: data.results.map(toLivePhoto).filter((p): p is LivePhoto => p !== null),
      total: data.count,
      nextPage: data.next ? page + 1 : null,
    };
    return Response.json(body);
  }),
);

export const POST = route(async (request: Request) => {
  assertSameOrigin(request);
  const input = await readBody(request, Body);
  if (isBlockedPrompt(input.prompt)) throw new Problem("blocked_prompt", BLOCKED_PROMPT);
  const [width, height] = PHOTO_SIZE[input.ratio];
  const prompt = promptWithStyle(input.prompt, input.style);

  return asUser(request, async (token) => {
    const out: CreatedPhotos = { items: [] };
    // Один заказ бэкенда — одна картинка. Запускаем по очереди: если кредиты кончатся
    // на третьей, первые две останутся, а причину покажем.
    for (let i = 0; i < input.count; i++) {
      try {
        const data = await callBackend("api/flux2-orders/", {
          method: "POST",
          body: { prompt, width, height },
          token,
          timeoutMs: 45_000,
        });
        const photo = toLivePhoto(parseOrder(data));
        if (photo) out.items.push(photo);
      } catch (e) {
        if (!out.items.length) throw e;
        const problem = e instanceof BackendRefusal ? toProblem(e) : e;
        out.error =
          problem instanceof Problem
            ? problem.body
            : { code: "unknown", message: "Запустились не все варианты." };
        break;
      }
    }
    return Response.json(out, { status: 201 });
  });
});
