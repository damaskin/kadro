import { IS_STATIC } from "@/lib/navigation";
import { browserMock } from "./browser-mock";
import type {
  Account,
  ApiProblem,
  ClientFileItem,
  ClientFiles,
  CreatedPhotos,
  CreatePhotos,
  PhotoPage,
} from "./contract";

export class ApiError extends Error {
  readonly problem: ApiProblem;
  constructor(problem: ApiProblem) {
    super(problem.message);
    this.name = "ApiError";
    this.problem = problem;
  }
}

const offline: ApiProblem = {
  code: "unreachable",
  message: "Нет связи. Проверьте интернет и попробуйте ещё раз.",
};

async function runMock<T>(fn: () => Promise<T>): Promise<T> {
  try {
    return await fn();
  } catch (e) {
    if (e && typeof e === "object" && "code" in e && "message" in e) {
      throw new ApiError(e as ApiProblem);
    }
    throw e;
  }
}

async function request<T>(
  url: string,
  init?: { method?: string; body?: unknown; signal?: AbortSignal },
): Promise<T> {
  let res: Response;
  try {
    res = await fetch(url, {
      method: init?.method ?? "GET",
      headers: init?.body === undefined ? undefined : { "Content-Type": "application/json" },
      body: init?.body === undefined ? undefined : JSON.stringify(init.body),
      signal: init?.signal,
    });
  } catch (e) {
    if (e instanceof DOMException && e.name === "AbortError") throw e;
    throw new ApiError(offline);
  }
  if (res.status === 204) return undefined as T;
  const data = (await res.json().catch(() => null)) as (T & { error?: ApiProblem }) | null;
  if (!res.ok || !data) {
    throw new ApiError(
      data?.error ?? { code: "unknown", message: "Что-то сломалось на сервере. Попробуйте ещё раз." },
    );
  }
  return data;
}

async function upload<T>(url: string, file: File): Promise<T> {
  const form = new FormData();
  form.append("file", file);
  let res: Response;
  try {
    res = await fetch(url, { method: "POST", body: form });
  } catch (e) {
    if (e instanceof DOMException && e.name === "AbortError") throw e;
    throw new ApiError(offline);
  }
  const data = (await res.json().catch(() => null)) as (T & { error?: ApiProblem }) | null;
  if (!res.ok || !data) {
    throw new ApiError(
      data?.error ?? { code: "unknown", message: "Что-то сломалось на сервере. Попробуйте ещё раз." },
    );
  }
  return data;
}

export const api = {
  account: (signal?: AbortSignal) =>
    IS_STATIC ? runMock(() => browserMock.account()) : request<Account>("/api/account", { signal }),
  topup: (amount: number) =>
    IS_STATIC
      ? runMock(() => browserMock.topup(amount))
      : request<Account>("/api/account/topup", { method: "POST", body: { amount } }),
  changePassword: (currentPassword: string, newPassword: string) =>
    IS_STATIC
      ? runMock(() => browserMock.changePassword(currentPassword, newPassword))
      : request<void>("/api/account/password", { method: "POST", body: { currentPassword, newPassword } }),
  signIn: (email: string, password: string) =>
    IS_STATIC
      ? runMock(() => browserMock.signIn(email, password))
      : request<void>("/api/session", { method: "POST", body: { email, password } }),
  signOut: () =>
    IS_STATIC ? runMock(() => browserMock.signOut()) : request<void>("/api/session", { method: "DELETE" }),
  register: (email: string, password: string) =>
    IS_STATIC
      ? runMock(() => browserMock.register(email, password))
      : request<{ signedIn: boolean }>("/api/register", { method: "POST", body: { email, password } }),
  recover: (email: string) =>
    IS_STATIC
      ? runMock(() => browserMock.recover())
      : request<void>("/api/recover", { method: "POST", body: { email } }),
  confirmRecover: (uid: string, token: string, newPassword: string) =>
    IS_STATIC
      ? runMock(() => browserMock.confirmRecover())
      : request<void>("/api/recover/confirm", { method: "POST", body: { uid, token, newPassword } }),
  activate: (uid: string, token: string) =>
    IS_STATIC
      ? runMock(() => browserMock.activate())
      : request<void>("/api/activate", { method: "POST", body: { uid, token } }),
  photos: (page: number, signal?: AbortSignal) =>
    IS_STATIC
      ? runMock(() => browserMock.photos(page))
      : request<PhotoPage>(`/api/photos?page=${page}`, { signal }),
  createPhotos: (body: CreatePhotos) =>
    IS_STATIC
      ? runMock(() => browserMock.createPhotos(body))
      : request<CreatedPhotos>("/api/photos", { method: "POST", body }),
  deletePhoto: (id: number) =>
    IS_STATIC
      ? runMock(() => browserMock.deletePhoto(id))
      : request<void>(`/api/photos/${id}`, { method: "DELETE" }),
  markPhotoViewed: (id: number) =>
    IS_STATIC
      ? runMock(() => browserMock.markPhotoViewed(id))
      : request<void>(`/api/photos/${id}/viewed`, { method: "PATCH" }),
  files: (signal?: AbortSignal) =>
    IS_STATIC ? runMock(() => browserMock.files()) : request<ClientFiles>("/api/files", { signal }),
  uploadFile: (file: File) =>
    IS_STATIC
      ? runMock(() => browserMock.uploadFile(file))
      : upload<{ file: ClientFileItem }>("/api/files", file),
  deleteFile: (id: number) =>
    IS_STATIC
      ? runMock(() => browserMock.deleteFile(id))
      : request<void>(`/api/files/${id}`, { method: "DELETE" }),
  toggleFileFavorite: (id: number, favorite: boolean) =>
    IS_STATIC
      ? runMock(() => browserMock.toggleFileFavorite(id, favorite))
      : request<{ file: ClientFileItem | null }>(`/api/files/${id}/favorite`, {
          method: "PATCH",
          body: { favorite },
        }),
};

export const photoFileUrl = (id: number) => (IS_STATIC ? browserMock.photoUrl(id) : `/api/photos/${id}/file`);
