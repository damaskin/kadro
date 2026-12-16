import { z } from "zod";
import type { Account } from "@/lib/api/contract";
import { callBackend } from "@/server/backend";
import { photoPriceFrom, toNumber } from "@/server/photos";
import { route } from "@/server/problem";
import { asUser } from "@/server/session";

const Me = z.object({ email: z.string() });
const Balance = z.object({ available_balance: z.unknown() });

export const GET = route(async (request: Request) =>
  asUser(request, async (token) => {
    const [me, balance, costs] = await Promise.all([
      callBackend("api/users/me/", { token }),
      callBackend("api/balance/", { token }),
      // Без цены студия работает: кнопка просто будет без суммы.
      callBackend("api/costs/", { token }).catch(() => null),
    ]);
    const account: Account = {
      email: Me.parse(me).email,
      credits: Math.floor(toNumber(Balance.parse(balance).available_balance) ?? 0),
      photoPrice: photoPriceFrom(costs),
    };
    return Response.json(account);
  }),
);
