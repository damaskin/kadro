import { z } from "zod";
import { BackendRefusal, callBackend, toProblem } from "@/server/backend";
import { assertSameOrigin, readBody } from "@/server/input";
import { isMockMode } from "@/server/mock/store";
import { route } from "@/server/problem";

const Body = z.object({
  uid: z.string().trim().min(1, "Не хватает параметра uid из ссылки.").max(256),
  token: z.string().trim().min(1, "Не хватает токена из ссылки.").max(512),
});

export const POST = route(async (request: Request) => {
  assertSameOrigin(request);
  const body = await readBody(request, Body);
  if (isMockMode()) return new Response(null, { status: 204 });
  try {
    await callBackend("api/users/activation/", {
      method: "POST",
      body,
    });
  } catch (e) {
    if (e instanceof BackendRefusal) throw toProblem(e);
    throw e;
  }
  return new Response(null, { status: 204 });
});
