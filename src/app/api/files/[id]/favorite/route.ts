import { z } from "zod";
import { callBackend } from "@/server/backend";
import { parseSingleClientFile } from "@/server/files";
import { assertSameOrigin, readBody } from "@/server/input";
import { isMockMode, mockService } from "@/server/mock/store";
import { Problem, route } from "@/server/problem";
import { asUser } from "@/server/session";

type Context = { params: Promise<{ id: string }> };

const Body = z.object({
  favorite: z.boolean(),
});

export const PATCH = route(async (request: Request, { params }: Context) => {
  assertSameOrigin(request);
  const { id } = await params;
  if (!/^\d+$/.test(id)) throw new Problem("not_found", "Такого файла нет.");
  const { favorite } = await readBody(request, Body);
  if (isMockMode()) {
    const file = await asUser(request, async (token) =>
      mockService.toggleFileFavorite(token, Number(id), favorite),
    );
    return Response.json({ file });
  }
  const updated = await asUser(request, (token) =>
    callBackend(`api/client_files/${id}/favorite/`, {
      method: "PATCH",
      body: { is_favorite: favorite },
      token,
    }),
  );
  return Response.json({ file: parseSingleClientFile(updated) });
});
