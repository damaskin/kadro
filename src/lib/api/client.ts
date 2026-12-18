import type { Account, ApiProblem, CreatedPhotos, CreatePhotos, PhotoPage } from "./contract";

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

export const api = {
  account: (signal?: AbortSignal) => request<Account>("/api/account", { signal }),
  signIn: (email: string, password: string) =>
    request<void>("/api/session", { method: "POST", body: { email, password } }),
  signOut: () => request<void>("/api/session", { method: "DELETE" }),
  register: (email: string, password: string) =>
    request<{ confirmEmail: boolean }>("/api/register", { method: "POST", body: { email, password } }),
  recover: (email: string) => request<void>("/api/recover", { method: "POST", body: { email } }),
  photos: (page: number, signal?: AbortSignal) => request<PhotoPage>(`/api/photos?page=${page}`, { signal }),
  createPhotos: (body: CreatePhotos) => request<CreatedPhotos>("/api/photos", { method: "POST", body }),
  deletePhoto: (id: number) => request<void>(`/api/photos/${id}`, { method: "DELETE" }),
};

export const photoFileUrl = (id: number) => `/api/photos/${id}/file`;
