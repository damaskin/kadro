import { callBackend } from "@/server/backend";
import { parseClientFiles, parseSingleClientFile } from "@/server/files";
import { assertSameOrigin } from "@/server/input";
import { isMockMode, mockService } from "@/server/mock/store";
import { Problem, route } from "@/server/problem";
import { asUser } from "@/server/session";

const ALLOWED_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
const MAX_FILE_BYTES = 20 * 1024 * 1024;

export const GET = route(async (request: Request) =>
  asUser(request, async (token) => {
    if (isMockMode()) return Response.json(mockService.files(token));
    const data = await callBackend("api/client_files/", { token });
    return Response.json(parseClientFiles(data));
  }),
);

export const POST = route(async (request: Request) => {
  assertSameOrigin(request);
  const incoming = await request.formData().catch(() => null);
  const uploaded = incoming?.get("file");
  if (!(uploaded instanceof File) || uploaded.size === 0) {
    throw new Problem("validation", "Выберите файл изображения.");
  }
  if (!ALLOWED_TYPES.has(uploaded.type)) {
    throw new Problem("validation", "Поддерживаются изображения JPG, PNG и WebP.");
  }
  if (uploaded.size > MAX_FILE_BYTES) {
    throw new Problem("validation", "Файл слишком большой: нужен снимок до 20 МБ.");
  }

  if (isMockMode()) {
    const file = await asUser(request, (token) => mockService.uploadFile(token, uploaded));
    return Response.json({ file }, { status: 201 });
  }

  const form = new FormData();
  form.append("file", uploaded, uploaded.name || "reference.jpg");

  const created = await asUser(request, (token) =>
    callBackend("api/client_files/", {
      method: "POST",
      body: form,
      token,
      timeoutMs: 60_000,
    }),
  );

  const file = parseSingleClientFile(created);
  if (!file) {
    throw new Problem("validation", "Бэкенд не принял файл как изображение-референс.");
  }
  return Response.json({ file }, { status: 201 });
});
