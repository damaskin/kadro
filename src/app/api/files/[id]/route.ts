import { callBackend } from "@/server/backend";
import { assertSameOrigin } from "@/server/input";
import { isMockMode, mockService } from "@/server/mock/store";
import { Problem, route } from "@/server/problem";
import { asUser } from "@/server/session";

type Context = { params: Promise<{ id: string }> };

export const DELETE = route(async (request: Request, { params }: Context) => {
  assertSameOrigin(request);
  const { id } = await params;
  if (!/^\d+$/.test(id)) throw new Problem("not_found", "Такого файла нет.");
  await asUser(request, async (token) => {
    if (isMockMode()) {
      mockService.deleteFile(token, Number(id));
      return;
    }
    await callBackend(`api/client_files/${id}/`, { method: "DELETE", token });
  });
  return new Response(null, { status: 204 });
});
