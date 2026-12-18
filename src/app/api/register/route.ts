import { z } from "zod";
import { BackendRefusal, callBackend, toProblem } from "@/server/backend";
import { assertSameOrigin, email, newPassword, readBody } from "@/server/input";
import { isMockMode, mockService } from "@/server/mock/store";
import { Problem, route } from "@/server/problem";
import { startSession } from "@/server/session";

const Body = z.object({ email, password: newPassword });

export const POST = route(async (request: Request) => {
  assertSameOrigin(request);
  const body = await readBody(request, Body);
  if (isMockMode()) {
    const tokens = mockService.register(body.email, body.password);
    return Response.json({ signedIn: await startSession(request, tokens) });
  }
  const domain = process.env.KADRO_API_DOMAIN?.trim();
  let created: unknown;
  try {
    created = await callBackend("api/users/", {
      method: "POST",
      body: { ...body, locale: "ru", ...(domain ? { domain } : {}) },
    });
  } catch (e) {
    if (!(e instanceof BackendRefusal)) throw e;
    const problem = toProblem(e);
    if (problem.body.fields?.email && /exist|существует|already/i.test(problem.body.fields.email)) {
      throw new Problem("validation", "Такой аккаунт уже есть.", {
        email: "Эта почта уже занята. Войдите или восстановите пароль.",
      });
    }
    throw problem;
  }
  return Response.json({ signedIn: await startSession(request, created) });
});
