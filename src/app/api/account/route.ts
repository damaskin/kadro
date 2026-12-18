import { z } from "zod";
import type { Account } from "@/lib/api/contract";
import { BackendRefusal, callBackend } from "@/server/backend";
import { isMockMode, mockService } from "@/server/mock/store";
import { photoPriceFrom, toNumber } from "@/server/photos";
import { route } from "@/server/problem";
import { asUser } from "@/server/session";

const Profile = z.object({
  email: z.string(),
  username: z.string().nullish(),
  email_verified: z.boolean().nullish(),
});
const Balance = z.object({
  points: z.unknown().optional(),
  available_balance: z.unknown(),
});

async function loadIdentity(token: string) {
  try {
    return Profile.parse(await callBackend("api/profile/", { token }));
  } catch (e) {
    if (e instanceof BackendRefusal && e.status === 401) throw e;
    return Profile.parse(await callBackend("api/users/me/", { token }));
  }
}

export const GET = route(async (request: Request) =>
  asUser(request, async (token) => {
    if (isMockMode()) return Response.json(mockService.account(token));
    const [profile, balanceRaw, costs] = await Promise.all([
      loadIdentity(token),
      callBackend("api/balance/", { token }),
      callBackend("api/costs/", { token }).catch(() => null),
    ]);
    const balance = Balance.parse(balanceRaw);
    const available = toNumber(balance.available_balance) ?? 0;
    const totalPoints = toNumber(balance.points) ?? available;
    const account: Account = {
      email: profile.email,
      username: profile.username?.trim() || null,
      emailVerified: typeof profile.email_verified === "boolean" ? profile.email_verified : null,
      credits: Math.floor(available),
      frozenCredits: Math.max(0, Math.floor(totalPoints - available)),
      photoPrice: photoPriceFrom(costs),
    };
    return Response.json(account);
  }),
);
