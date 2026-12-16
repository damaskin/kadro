import { z } from "zod";
import { assertSameOrigin, email, readBody } from "@/server/input";
import { route } from "@/server/problem";
import { signIn, signOut } from "@/server/session";

const Body = z.object({ email, password: z.string().min(1, "Введите пароль.").max(128) });

export const POST = route(async (request: Request) => {
  assertSameOrigin(request);
  const body = await readBody(request, Body);
  await signIn(request, body.email, body.password);
  return new Response(null, { status: 204 });
});

export const DELETE = route(async (request: Request) => {
  assertSameOrigin(request);
  await signOut();
  return new Response(null, { status: 204 });
});
