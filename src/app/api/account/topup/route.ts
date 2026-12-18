import { z } from "zod";
import { assertSameOrigin, readBody } from "@/server/input";
import { isMockMode, mockService } from "@/server/mock/store";
import { Problem, route } from "@/server/problem";
import { asUser } from "@/server/session";

const Body = z.object({
  amount: z.int().min(10).max(5000),
});

export const POST = route(async (request: Request) => {
  assertSameOrigin(request);
  const { amount } = await readBody(request, Body);
  if (!isMockMode()) {
    throw new Problem("unknown", "Оплата на внешнем бэкенде ещё не подключена.");
  }
  const account = await asUser(request, async (token) => mockService.topup(token, amount));
  return Response.json(account);
});
