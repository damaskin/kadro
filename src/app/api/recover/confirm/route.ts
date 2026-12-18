import { z } from "zod";
import { BackendRefusal, callBackend, toProblem } from "@/server/backend";
import { assertSameOrigin, newPassword, readBody } from "@/server/input";
import { isMockMode } from "@/server/mock/store";
import { route } from "@/server/problem";

const Body = z.object({
  uid: z.string().trim().min(1, "Не хватает параметра uid из ссылки.").max(256),
  token: z.string().trim().min(1, "Не хватает токена из ссылки.").max(512),
  newPassword,
});

export const POST = route(async (request: Request) => {
  assertSameOrigin(request);
  const body = await readBody(request, Body);
  if (isMockMode()) return new Response(null, { status: 204 });
  try {
    await callBackend("api/users/reset_password_confirm/", {
      method: "POST",
      body: {
        uid: body.uid,
        token: body.token,
        new_password: body.newPassword,
        re_new_password: body.newPassword,
      },
    });
  } catch (e) {
    if (e instanceof BackendRefusal) throw toProblem(e);
    throw e;
  }
  return new Response(null, { status: 204 });
});
