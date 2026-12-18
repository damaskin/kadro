import { z } from "zod";
import type { CreatedPhotos, LivePhoto, PhotoPage } from "@/lib/api/contract";
import { BLOCKED_PROMPT, isBlockedPrompt } from "@/lib/moderation";
import { PHOTO_SIZE, PROMPT_LIMIT } from "@/lib/studio/params";
import { BackendRefusal, callBackend, toProblem } from "@/server/backend";
import { assertSameOrigin, readBody } from "@/server/input";
import { isMockMode, mockService } from "@/server/mock/store";
import { OrderPage, parseOrder, toLivePhoto } from "@/server/photos";
import { Problem, route } from "@/server/problem";
import { asUser } from "@/server/session";

const Body = z.object({
  prompt: z.string().trim().min(1, "Опишите кадр.").max(PROMPT_LIMIT, `Не длиннее ${PROMPT_LIMIT} символов.`),
  ratio: z.enum(["1:1", "4:5", "9:16", "16:9"]),
  count: z.int().min(1).max(4),
  referenceIds: z.array(z.int().positive()).max(10).optional(),
});

const Page = z.coerce.number().int().min(1).max(10_000).catch(1);

export const GET = route(async (request: Request) =>
  asUser(request, async (token) => {
    const page = Page.parse(new URL(request.url).searchParams.get("page"));
    if (isMockMode()) return Response.json(mockService.photos(token, page));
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
  if (isMockMode()) {
    return asUser(request, async (token) =>
      Response.json(mockService.createPhotos(token, input), { status: 201 }),
    );
  }
  const [width, height] = PHOTO_SIZE[input.ratio];
  const { prompt, referenceIds } = input;
  const presetId = process.env.KADRO_FLUX2_PRESET_ID?.trim() ?? "UN_IM_CUSTOM_PROMPT";
  const rawCheckpoint = process.env.KADRO_FLUX2_CHECKPOINT_ID?.trim();
  const checkpointId = rawCheckpoint === "" ? null : Number(rawCheckpoint ?? 26);
  const orderBody: Record<string, unknown> = {
    ...(presetId ? { preset_id: presetId } : {}),
    prompt,
    copies: 1,
    ...(checkpointId !== null && Number.isInteger(checkpointId) ? { checkpoint_id: checkpointId } : {}),
    width,
    height,
    ...(referenceIds?.length
      ? { reference_order: referenceIds.map((id) => ({ type: "client_file", id })) }
      : {}),
  };

  return asUser(request, async (token) => {
    const out: CreatedPhotos = { items: [] };
    for (let i = 0; i < input.count; i++) {
      try {
        const data = await callBackend("api/flux2-orders/", {
          method: "POST",
          body: orderBody,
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
            : { code: "unknown", message: "Отправились не все заказы." };
        break;
      }
    }
    return Response.json(out, { status: 201 });
  });
});
