import { z } from "zod";
import { callBackend } from "@/server/backend";
import { assertSameOrigin, newPassword, readBody } from "@/server/input";
import { isMockMode, mockService } from "@/server/mock/store";
import { route } from "@/server/problem";
import { asUser } from "@/server/session";

const Body = z.object({
  currentPassword: z.string().min(1, "Введите текущий пароль.").max(128),
  newPassword,
});

export const POST = route(async (request: Request) => {
  assertSameOrigin(request);
  const body = await readBody(request, Body);
  await asUser(request, async (token) => {
    if (isMockMode()) {
      mockService.changePassword(token, body.currentPassword, body.newPassword);
      return;
    }
    await callBackend("api/users/set_password/", {
      method: "POST",
      body: {
        current_password: body.currentPassword,
        new_password: body.newPassword,
      },
      token,
    });
  });
  return new Response(null, { status: 204 });
});
