import { z } from "zod";
import { BackendRefusal, callBackend, toProblem } from "@/server/backend";
import { assertSameOrigin, email, readBody } from "@/server/input";
import { route } from "@/server/problem";

const Body = z.object({ email });

export const POST = route(async (request: Request) => {
  assertSameOrigin(request);
  const body = await readBody(request, Body);
  try {
    await callBackend("api/users/reset_password/", { method: "POST", body });
  } catch (e) {
    // Есть ли такая почта, не раскрываем: ответ одинаковый.
    if (e instanceof BackendRefusal && e.status !== 400) throw toProblem(e);
    if (!(e instanceof BackendRefusal)) throw e;
  }
  return new Response(null, { status: 204 });
});
