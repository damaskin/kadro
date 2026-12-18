import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { api, ApiError } from "@/lib/api/client";
import type { Account, ApiProblem, LivePhoto } from "@/lib/api/contract";
import { BLOCKED_PROMPT, isBlockedPrompt } from "@/lib/moderation";
import { reloadAt } from "@/lib/navigation";
import { plural } from "@/lib/studio/format";
import { isActive, mergeLive } from "@/lib/studio/live";
import { DEFAULT_PARAMS } from "@/lib/studio/params";
import type { PhotoParams, Work } from "@/lib/studio/types";
import { toast } from "./toast";

export type Screen = "create" | "results" | "library";
export type DialogName = "account";
export type FocusTarget = "prompt";

interface State {
  account: Account | null;
  /** Почему не загрузился аккаунт; null — загружен или ещё грузится. */
  accountProblem: ApiProblem | null;

  screen: Screen;
  prompt: string;
  promptError: ApiProblem | null;
  params: PhotoParams;

  works: Work[];
  selected: number | null;
  submitting: boolean;
  photos: {
    state: "idle" | "loading" | "ready" | "error";
    total: number;
    nextPage: number | null;
    /** Статусы давно не обновлялись: API не отвечает. */
    stale: boolean;
    problem: ApiProblem | null;
  };

  sheet: boolean;
  dialog: DialogName | null;
  focus: { target: FocusTarget; caret: boolean; n: number } | null;
}

interface Actions {
  start: () => void;
  loadAccount: () => Promise<void>;
  loadPhotos: () => Promise<void>;
  loadMore: () => Promise<void>;

  setScreen: (screen: Screen) => void;
  setPrompt: (text: string) => void;
  setParams: (patch: Partial<PhotoParams>) => void;

  create: () => void;
  select: (id: number) => void;
  /** Подставить промпт и формат работы в форму. */
  repeat: (work: Work) => void;
  /** Ещё один заказ с тем же промптом и форматом. */
  more: (work: Work) => void;
  remove: (work: Work) => Promise<void>;
  toggleNotify: (work: Work) => Promise<void>;
  /** Кадр проявился — второй раз анимацию не показываем. */
  settle: (id: number) => void;

  /** Подсветить блок и докрутить до него. */
  lookAt: (target: FocusTarget) => void;
  openSheet: () => void;
  closeSheet: () => void;
  openDialog: (dialog: DialogName) => void;
  closeDialog: () => void;
}

export type Studio = State & Actions;

export const PHONE = "(max-width: 899px)";
const isPhone = () => window.matchMedia(PHONE).matches;
// randomUUID есть только на https и localhost; с телефона по IP в локальной сети его нет.
const newId = () =>
  typeof crypto.randomUUID === "function"
    ? crypto.randomUUID()
    : Array.from(crypto.getRandomValues(new Uint32Array(4)), (n) => n.toString(36)).join("");

export const creditCount = (n: number) => `${n} ${plural(n, "кредит", "кредита", "кредитов")}`;
const orderCount = (n: number) => `${n} ${plural(n, "заказ", "заказа", "заказов")}`;

export const currentWork = (s: State) => s.works.find((w) => w.id === s.selected) ?? null;

/** Цена запуска; null — API цену не отдал. */
export function currentPrice(s: State): number | null {
  const one = s.account?.photoPrice ?? null;
  return one === null ? null : one * s.params.count;
}

/** Любая ошибка → ApiProblem: у ошибок нашего сервера есть код и ответ бэкенда. */
export function problemOf(e: unknown): ApiProblem {
  if (e instanceof ApiError) return e.problem;
  console.error(e);
  return { code: "unknown", message: "Что-то сломалось в браузере. Обновите страницу." };
}

const POLL_FAST = 4_000;
const POLL_SLOW = 10_000;

let pollTimer: ReturnType<typeof setTimeout> | undefined;
let pollFailures = 0;
let pollStarted = 0;
let focusCount = 0;

export const useStudio = create<Studio>()(
  persist(
    (set, get) => {
      /** Подсветить поле, докрутить до него и, если нужно, поставить курсор. */
      const ask = (target: FocusTarget, caret = false) => set({ focus: { target, caret, n: ++focusCount } });

      /** Показать ошибку вместе с ответом бэкенда; закончившаяся сессия ведёт на вход. */
      const report = (p: ApiProblem) => {
        if (p.code === "unauthorized") return reloadAt("/login?expired=1");
        toast(p.message, undefined, p.backend);
      };

      const notify = (work: Work, text: string) => {
        if (typeof Notification === "undefined" || Notification.permission !== "granted") return;
        new Notification("Kadro", { body: text, tag: work.batch ?? String(work.id) });
      };

      const open = (id: number) => {
        get().select(id);
        if (isPhone()) get().setScreen("results");
      };

      /** Сообщает о готовности — один раз на всю пачку заказов. */
      const announce = (work: Work) => {
        const batch = work.batch ? get().works.filter((w) => w.batch === work.batch) : [work];
        if (batch.some(isActive)) return;
        const done = batch.filter((w) => w.status === "done");
        const text = done.length
          ? `Готово: ${done.length > 1 ? `${done.length} фото` : `фото № ${done[0].id}`}`
          : (work.note ?? "Не получилось.");
        toast(
          text,
          done.length ? { label: "Открыть", run: () => open(done[done.length - 1].id) } : undefined,
        );
        if (batch.some((w) => w.notify)) notify(work, text);
      };

      const receive = (photos: LivePhoto[]) => {
        const merged = mergeLive(get().works, photos);
        set({ works: merged.works });
        merged.finished.forEach(announce);
        if (merged.finished.length) void get().loadAccount();
      };

      const poll = async () => {
        const waiting = new Set(
          get()
            .works.filter(isActive)
            .map((w) => w.id),
        );
        if (!waiting.size) {
          pollTimer = undefined;
          return;
        }
        if (document.hidden && !get().works.some((w) => isActive(w) && w.notify)) {
          pollTimer = setTimeout(poll, POLL_FAST);
          return;
        }
        try {
          let page: number | null = 1;
          // Свежие заказы на первой странице; дальше идём, только если кого-то не нашли.
          for (let i = 0; i < 3 && page && waiting.size; i++) {
            const data: Awaited<ReturnType<typeof api.photos>> = await api.photos(page);
            receive(data.items);
            data.items.forEach((p) => waiting.delete(p.id));
            page = data.nextPage;
          }
          pollFailures = 0;
          if (get().photos.stale) set((s) => ({ photos: { ...s.photos, stale: false, problem: null } }));
        } catch (e) {
          pollFailures++;
          const p = problemOf(e);
          if (p.code === "unauthorized") return report(p);
          if (pollFailures >= 3) set((s) => ({ photos: { ...s.photos, stale: true, problem: p } }));
        }
        const slow = pollFailures > 0 || Date.now() - pollStarted > 60_000;
        pollTimer = setTimeout(poll, slow ? POLL_SLOW : POLL_FAST);
      };

      const startPolling = () => {
        pollStarted = Date.now();
        clearTimeout(pollTimer);
        pollTimer = setTimeout(poll, POLL_FAST);
      };

      /** Один POST в наш сервер, а он шлёт в API по заказу на каждую картинку. */
      const send = async (prompt: string, params: PhotoParams) => {
        if (get().submitting) return;
        set({ submitting: true, promptError: null });
        try {
          const { items, error } = await api.createPhotos({ prompt, ...params });
          if (items.length) {
            const batch = items.length > 1 ? newId() : undefined;
            const sent = items.map((p) => ({ ...p, batch }));
            set((s) => ({
              works: [...sent, ...s.works.filter((w) => !sent.some((x) => x.id === w.id))].sort(
                (a, b) => b.createdAt - a.createdAt,
              ),
              photos: { ...s.photos, total: s.photos.total + items.length },
            }));
            get().select(items[0].id);
            if (isPhone()) get().setScreen("results");
            const ids = items.map((p) => `№ ${p.id}`).join(", ");
            if (error)
              toast(
                `${error.message} Отправлено ${orderCount(items.length)}: ${ids}.`,
                undefined,
                error.backend,
              );
            else toast(`API принял ${orderCount(items.length)}: ${ids}. Ждём результат.`);
            startPolling();
          }
          void get().loadAccount();
        } catch (e) {
          const p = problemOf(e);
          if (p.code === "blocked_prompt" || p.code === "needs_picture" || p.code === "validation") {
            set({ promptError: p });
            ask("prompt", true);
          } else report(p);
        } finally {
          set({ submitting: false });
        }
      };

      return {
        account: null,
        accountProblem: null,

        screen: "create",
        prompt: "",
        promptError: null,
        params: DEFAULT_PARAMS,

        works: [],
        selected: null,
        submitting: false,
        photos: { state: "idle", total: 0, nextPage: null, stale: false, problem: null },

        sheet: false,
        dialog: null,
        focus: null,

        start: () => {
          void get().loadAccount();
          void get().loadPhotos();
        },

        loadAccount: async () => {
          try {
            set({ account: await api.account(), accountProblem: null });
          } catch (e) {
            const p = problemOf(e);
            if (p.code === "unauthorized") return report(p);
            set({ accountProblem: p });
          }
        },

        loadPhotos: async () => {
          set((s) => ({ photos: { ...s.photos, state: "loading" } }));
          try {
            const page = await api.photos(1);
            receive(page.items);
            set((s) => ({
              photos: {
                state: "ready",
                total: page.total,
                nextPage: page.nextPage,
                stale: false,
                problem: null,
              },
              selected: s.selected ?? s.works[0]?.id ?? null,
            }));
            if (get().works.some(isActive)) startPolling();
          } catch (e) {
            const p = problemOf(e);
            if (p.code === "unauthorized") return report(p);
            set((s) => ({ photos: { ...s.photos, state: "error", problem: p } }));
          }
        },

        loadMore: async () => {
          const { nextPage, state } = get().photos;
          if (!nextPage || state === "loading") return;
          set((s) => ({ photos: { ...s.photos, state: "loading" } }));
          try {
            const page = await api.photos(nextPage);
            receive(page.items);
            set((s) => ({
              photos: { ...s.photos, state: "ready", total: page.total, nextPage: page.nextPage },
            }));
          } catch (e) {
            set((s) => ({ photos: { ...s.photos, state: "ready" } }));
            report(problemOf(e));
          }
        },

        setScreen: (screen) => {
          set({ screen });
          window.scrollTo(0, 0);
        },

        setPrompt: (prompt) => set({ prompt, promptError: null }),
        setParams: (patch) => set((s) => ({ params: { ...s.params, ...patch } })),

        create: () => {
          const { prompt, params } = get();
          const text = prompt.trim();
          if (!text) {
            set({ promptError: { code: "validation", message: "Опишите кадр." } });
            return ask("prompt", true);
          }
          if (isBlockedPrompt(text)) {
            set({ promptError: { code: "blocked_prompt", message: BLOCKED_PROMPT } });
            return ask("prompt", true);
          }
          void send(text, params);
        },

        select: (id) => set({ selected: id, promptError: null }),

        repeat: (work) => {
          set({ prompt: work.prompt, promptError: null });
          get().setParams({ ratio: work.ratio });
          if (isPhone()) get().setScreen("create");
          ask("prompt");
          toast("Промпт и формат подставлены — можно менять");
        },

        more: (work) => void send(work.prompt, { ratio: work.ratio, count: 1 }),

        remove: async (work) => {
          try {
            await api.deletePhoto(work.id);
          } catch (e) {
            const p = problemOf(e);
            if (p.code !== "not_found") return report(p);
          }
          set((s) => {
            const works = s.works.filter((w) => w.id !== work.id);
            return {
              works,
              selected: s.selected === work.id ? (works[0]?.id ?? null) : s.selected,
              photos: { ...s.photos, total: Math.max(0, s.photos.total - 1) },
            };
          });
          toast(`Заказ № ${work.id} удалён`);
        },

        toggleNotify: async (work) => {
          const on = !work.notify;
          if (on) {
            if (typeof Notification === "undefined") {
              return toast("Этот браузер не умеет показывать уведомления.");
            }
            const permission =
              Notification.permission === "default"
                ? await Notification.requestPermission()
                : Notification.permission;
            if (permission !== "granted") return toast("Уведомления запрещены в настройках браузера.");
          }
          set((s) => ({
            works: s.works.map((w) =>
              w.id === work.id || (work.batch && w.batch === work.batch) ? { ...w, notify: on } : w,
            ),
          }));
          toast(
            on ? "Пришлём уведомление, когда будет готово. Вкладку не закрывайте." : "Уведомление отменено",
          );
        },

        settle: (id) =>
          set((s) => ({ works: s.works.map((w) => (w.id === id ? { ...w, fresh: undefined } : w)) })),

        lookAt: (target) => ask(target),
        openSheet: () => set({ sheet: true }),
        closeSheet: () => set({ sheet: false }),
        openDialog: (dialog) => set({ dialog }),
        closeDialog: () => set({ dialog: null }),
      };
    },
    {
      name: "kadro.draft",
      version: 2,
      storage: createJSONStorage(() => sessionStorage),
      // Черновик переживает вход и перезагрузку; работы и баланс — нет.
      partialize: (s) => ({ prompt: s.prompt, params: s.params }),
      // Черновик прошлых версий был под четыре режима: начинаем с чистого.
      migrate: () => ({ prompt: "", params: DEFAULT_PARAMS }),
    },
  ),
);
