import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { api, ApiError } from "@/lib/api/client";
import type { Account, ApiProblem, ClientFileItem, LivePhoto } from "@/lib/api/contract";
import { BLOCKED_PROMPT, isBlockedPrompt } from "@/lib/moderation";
import { reloadAt } from "@/lib/navigation";
import { DEMO_BALANCE, DEMO_FAVORITES, demoFiles, demoWorks } from "@/lib/studio/demo-works";
import { advance, applyBuild } from "@/lib/studio/engine";
import { isToday, nearestRatio, plural } from "@/lib/studio/format";
import { replaceAt } from "@/lib/studio/list";
import { activeLive, liveId, mergeLive, serverId, toWork } from "@/lib/studio/live";
import { plainText } from "@/lib/studio/mentions";
import { MODES } from "@/lib/studio/modes";
import { DEFAULT_PARAMS } from "@/lib/studio/params";
import { PEOPLE, setActivePeople, type Person } from "@/lib/studio/people";
import { demoPrice, needsRender, scenePrice, videoPrice } from "@/lib/studio/pricing";
import type { Preset } from "@/lib/studio/presets";
import {
  addScene,
  editScene,
  MIN_SCENES,
  nextEpisode,
  pictureFor,
  SCENE_SECONDS,
  SERIES,
  storyboard,
  templateOf,
  titleOf,
  type TemplateKey,
} from "@/lib/studio/series";
import type {
  Mode,
  Params,
  Picture,
  Quality,
  Scene,
  SeriesWork,
  Upload,
  UploadSlot,
  Work,
} from "@/lib/studio/types";
import { usePlayer } from "./player";
import { toast } from "./toast";

export type Screen = "create" | "results" | "library";
/** «Результаты» на телефоне: лента или одна работа. */
export type ResultView = "list" | "detail";
export type LibraryFilter = "all" | Mode | "favorites";
export type DialogName = "rules" | "topup" | "account" | "me" | "character";
export type FocusTarget = "prompt" | "idea" | "storyboard" | UploadSlot;

interface SeriesDraft {
  episode: number;
  key: TemplateKey;
  title: string;
  scenes: Scene[];
  voice: string;
  music: string;
  /** Собранная серия, к которой относится раскадровка. */
  builtId: string | null;
  jobId: string | null;
  editing: string | null;
}

interface Reshoot {
  sceneId: string;
  quality: Quality;
  time: number;
  total: number;
}

interface State {
  live: boolean;
  account: Account | null;
  accountState: "guest" | "loading" | "ready" | "error";
  credits: number;
  freeUsed: boolean;

  mode: Mode;
  screen: Screen;
  resultView: ResultView;
  prompts: Record<Mode, string>;
  promptError: string | null;
  params: Params;
  uploads: Record<UploadSlot, Upload | null>;
  person: string;
  people: Person[];

  works: Work[];
  favorites: string[];
  selected: string | null;
  remembered: Record<Mode, string | null>;
  submitting: boolean;

  filter: LibraryFilter;
  project: string;
  photos: {
    state: "idle" | "loading" | "ready" | "error";
    total: number;
    nextPage: number | null;
    /** Статусы давно не обновлялись: сервер не отвечает. */
    stale: boolean;
  };
  files: {
    state: "idle" | "loading" | "ready" | "error";
    keepDays: number | null;
    items: ClientFileItem[];
  };
  selectedFileId: number | null;
  uploadingFile: boolean;

  series: SeriesDraft;
  reshoots: Reshoot[];

  sheet: boolean;
  dialog: DialogName | null;
  focus: { target: FocusTarget; caret: boolean; n: number } | null;
}

interface Actions {
  start: (live: boolean) => void;
  loadAccount: () => Promise<void>;
  topup: (amount: number) => Promise<void>;
  loadPhotos: () => Promise<void>;
  loadMore: () => Promise<void>;
  loadFiles: () => Promise<void>;
  uploadFile: (file: File) => Promise<ClientFileItem | null>;
  removeFile: (file: ClientFileItem) => Promise<void>;
  toggleFileFavorite: (file: ClientFileItem) => Promise<void>;
  attachReferenceFile: (file: ClientFileItem) => void;
  addCharacter: (input: { name: string; key: string; consent: boolean; photo?: string | null }) => void;
  updateMyLook: (photo: string | null) => void;

  setMode: (mode: Mode) => void;
  setScreen: (screen: Screen) => void;
  setResultView: (view: ResultView) => void;
  /** Открыть работу целиком: на телефоне это экран «Результаты». */
  openResult: (id: string) => void;
  setPrompt: (text: string) => void;
  setParam: <M extends Mode>(mode: M, patch: Partial<Params[M]>) => void;
  setUpload: (slot: UploadSlot, upload: Upload | null) => void;
  uploadFromWorks: (slot: UploadSlot) => void;
  setPerson: (key: string) => void;
  applyPreset: (preset: Preset) => void;
  ownIdea: () => void;

  create: () => void;
  select: (id: string) => void;
  repeat: (work: Work) => void;
  more: (work: Work) => void;
  upscale: (work: Work) => void;
  makeFinal: (work: Work) => void;
  extend: (work: Work) => void;
  animate: (work: Work) => void;
  swapFace: (work: Work) => void;
  remove: (work: Work) => Promise<void>;
  toggleFavorite: (id: string) => void;
  toggleNotify: (work: Work) => Promise<void>;
  /** Кадр проявился — второй раз анимацию не показываем. */
  settle: (id: string) => void;

  setFilter: (filter: LibraryFilter) => void;
  setProject: (project: string) => void;

  setIdea: (idea: string) => void;
  splitIdea: () => void;
  setVoice: (voice: string) => void;
  setMusic: (music: string) => void;
  editSceneStart: (id: string) => void;
  editSceneSave: (id: string, text: string) => void;
  sceneAdd: () => void;
  sceneRemove: (id: string) => void;
  sceneReshoot: (id: string) => void;
  startNextEpisode: () => void;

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
const newSeed = () => 10_000 + Math.floor(Math.random() * 89_999);
const sceneCount = (n: number) => `${n} ${plural(n, "сцена", "сцены", "сцен")}`;
const creditCount = (n: number) => `${n} ${plural(n, "кредит", "кредита", "кредитов")}`;
/** «Не хватает 1 кредита / 5 кредитов» — родительный падеж. */
const creditsShort = (n: number) => `${n} ${n % 10 === 1 && n % 100 !== 11 ? "кредита" : "кредитов"}`;
const frameCount = (n: number) => `${n} ${plural(n, "кадр", "кадра", "кадров")}`;

export { creditCount };

/** Любая ошибка → ApiProblem: у ошибок нашего сервера есть код и понятный текст. */
export function problemOf(e: unknown): ApiProblem {
  if (e instanceof ApiError) return e.problem;
  console.error(e);
  return { code: "unknown", message: "Что-то сломалось в браузере. Обновите страницу." };
}

export const isSeries = (w: Work | null | undefined): w is SeriesWork => w?.mode === "series";

export const isActive = (w: Work) => w.status === "queued" || w.status === "running";

/** Настоящая генерация есть только у фото и только после входа. */
export const isLiveMode = (s: Pick<State, "live">, mode: Mode) => s.live && mode === "photo";

export const currentWork = (s: State) => s.works.find((w) => w.id === s.selected) ?? null;

/** Серию собирают прямо сейчас: раскадровку трогать нельзя. */
export const isBuilding = (s: State) => {
  const job = s.series.jobId ? s.works.find((w) => w.id === s.series.jobId) : undefined;
  return job !== undefined && isActive(job);
};

/** Цена текущего запуска; null — сервер её ещё не знает. */
export function currentPrice(s: State): number | null {
  if (isLiveMode(s, s.mode)) {
    const one = s.account?.photoPrice ?? null;
    return one === null ? null : one * s.params.photo.count;
  }
  return demoPrice(s.mode, s.params, { scenes: s.series.scenes, target: s.uploads["face-target"] });
}

/** Лента — за сегодня; если сегодня пусто, последние работы. */
export function feedOf(works: Work[]): { items: Work[]; today: boolean } {
  const today = works.filter((w) => isToday(w.createdAt));
  return today.length ? { items: today, today: true } : { items: works.slice(0, 8), today: false };
}

const FAVORITES_KEY = "kadro.favorites";
const readFavorites = (): string[] => {
  try {
    const raw: unknown = JSON.parse(localStorage.getItem(FAVORITES_KEY) ?? "[]");
    return Array.isArray(raw) ? raw.filter((x) => typeof x === "string") : [];
  } catch {
    return [];
  }
};

const TICK_MS = 100;
const POLL_FAST = 4_000;
const POLL_SLOW = 10_000;

let ticker: ReturnType<typeof setInterval> | undefined;
let pollTimer: ReturnType<typeof setTimeout> | undefined;
let pollFailures = 0;
let pollStarted = 0;
let focusCount = 0;

export const useStudio = create<Studio>()(
  persist(
    (set, get) => {
      const patchSeries = (patch: Partial<SeriesDraft>) =>
        set((s) => ({ series: { ...s.series, ...patch } }));

      /** Подсветить поле, докрутить до него и, если нужно, поставить курсор. */
      const ask = (target: FocusTarget, caret = false) => set({ focus: { target, caret, n: ++focusCount } });

      const lacking = (n: number) =>
        toast(`Не хватает ${creditsShort(n)}.`, {
          label: "Пополнить",
          run: () => get().openDialog("topup"),
        });

      const busySeries = () => {
        if (!isBuilding(get())) return false;
        toast("Серия собирается. Подождите, пока закончится.");
        return true;
      };

      /* ---------- кредиты демо-режима ---------- */

      /** После входа показ ничего не стоит: настоящие кредиты тратит только настоящая генерация. */
      const spend = (price: number): boolean => {
        const s = get();
        if (s.live) return true;
        if (!s.freeUsed) {
          set({ freeUsed: true });
          return true;
        }
        if (s.credits < price) {
          lacking(price - s.credits);
          return false;
        }
        set({ credits: s.credits - price });
        return true;
      };

      /* ---------- демо-движок ---------- */

      const tick = (dt: number) => {
        const s = get();
        const step = advance(s.works, dt);
        let works = step.works;
        let series = s.series;
        let reshoots = s.reshoots;

        const job = series.jobId ? works.find((w) => w.id === series.jobId) : undefined;
        if (isSeries(job) && job.status !== "queued") {
          const scenes = applyBuild(series.scenes, job.todo, job.progress ?? 100, job.quality);
          series = { ...series, scenes };
          if (job.status === "done") {
            series = { ...series, builtId: job.id, jobId: null };
            works = works.map((w) => (w.id === job.id ? { ...job, scenes } : w));
          }
        }

        const reshot: number[] = [];
        if (reshoots.length) {
          let scenes = series.scenes;
          let extra = 0;
          reshoots = reshoots.flatMap((r) => {
            const index = scenes.findIndex((x) => x.id === r.sceneId);
            if (index < 0) return [];
            const time = r.time + dt;
            if (time < r.total) {
              scenes = replaceAt(scenes, index, (x) => ({ ...x, progress: (time / r.total) * 100 }));
              return [{ ...r, time }];
            }
            scenes = replaceAt(scenes, index, (x) => ({ ...x, state: r.quality, progress: null }));
            extra += scenePrice(r.quality);
            reshot.push(index);
            return [];
          });
          series = { ...series, scenes };
          if (reshot.length && series.builtId) {
            works = works.map((w) =>
              isSeries(w) && w.id === series.builtId ? { ...w, scenes, cost: (w.cost ?? 0) + extra } : w,
            );
          }
        }

        set({ works, series, reshoots });
        for (const index of reshot) toast(`Сцена ${index + 1} переснята, серия обновлена`);
        for (const work of step.finished) announce(work);
        if (!step.active && !reshoots.length) {
          clearInterval(ticker);
          ticker = undefined;
        }
      };

      const runTicker = () => {
        if (ticker) return;
        let last = performance.now();
        ticker = setInterval(() => {
          const now = performance.now();
          const dt = Math.min(400, now - last);
          last = now;
          tick(dt);
        }, TICK_MS);
      };

      const notify = (work: Work, text: string) => {
        if (typeof Notification === "undefined" || Notification.permission !== "granted") return;
        new Notification("Kadro", { body: text, tag: work.batch ?? work.id });
      };

      /** Сообщает о готовности — один раз на всю пачку вариантов. */
      const announce = (work: Work) => {
        const open = (id: string) => {
          get().select(id);
          if (isPhone()) get().setScreen("results");
        };
        if (isSeries(work)) {
          const hint = work.quality === "draft" ? " в черновике. Нравится — переключите на «Финал»" : "";
          toast(`Серия ${work.episode} готова${hint}.`, {
            label: "Смотреть",
            run: () => {
              open(work.id);
              requestAnimationFrame(() => usePlayer.getState().play());
            },
          });
          if (work.notify) notify(work, `Серия ${work.episode} готова`);
          return;
        }
        const batch = work.batch ? get().works.filter((w) => w.batch === work.batch) : [work];
        if (batch.some(isActive)) return;
        const done = batch.filter((w) => w.status === "done");
        const text = done.length
          ? `Готово: ${done.length > 1 ? frameCount(done.length) : MODES[work.mode].label.toLowerCase()}`
          : (work.note ?? "Не получилось или не прошло проверку. Кредиты вернутся.");
        toast(
          text,
          done.length ? { label: "Открыть", run: () => open(done[done.length - 1].id) } : undefined,
        );
        if (batch.some((w) => w.notify)) notify(work, text);
      };

      const launch = (batch: Work[], message?: string) => {
        set((s) => ({ works: [...batch, ...s.works] }));
        get().select(batch[0].id);
        if (batch.some((w) => w.origin === "demo")) runTicker();
        const what = batch.length > 1 ? frameCount(batch.length) : MODES[batch[0].mode].label.toLowerCase();
        toast(message ?? `В очереди: ${what}. Результат появится в ленте и в библиотеке.`);
        if (isPhone()) {
          set({ resultView: "detail" });
          get().setScreen("results");
        }
      };

      const simulate = (mode: Mode, wait = 1100, factor = 1, extra = 0) => ({
        id: newId(),
        origin: "demo" as const,
        status: "queued" as const,
        progress: 0,
        createdAt: Date.now(),
        project: null,
        seed: newSeed(),
        sim: {
          wait,
          total: MODES[mode].simMs * factor + extra,
          eta: Math.round(MODES[mode].eta * (factor < 1 ? 0.4 : 1)),
        },
      });

      const clone = <W extends Work>(work: W, patch: Partial<W>, wait = 1100): W => ({
        ...work,
        ...simulate(work.mode, wait),
        batch: undefined,
        notify: undefined,
        fresh: undefined,
        note: undefined,
        ...patch,
      });

      /* ---------- сервер ---------- */

      const problem = (e: unknown) => {
        if (!(e instanceof ApiError)) {
          console.error(e);
          toast("Что-то сломалось. Обновите страницу и попробуйте ещё раз.");
          return;
        }
        const { code, message } = e.problem;
        if (code === "unauthorized") reloadAt("/login?expired=1");
        else if (code === "not_enough_credits") {
          toast(message, { label: "Пополнить", run: () => get().openDialog("topup") });
        } else toast(message);
      };

      const receive = (photos: LivePhoto[]) => {
        const merged = mergeLive(get().works, photos);
        set({ works: merged.works });
        merged.finished.forEach(announce);
        if (merged.finished.length) void get().loadAccount();
      };

      const poll = async () => {
        const waiting = new Set(activeLive(get().works).map((w) => w.id));
        if (!waiting.size) {
          pollTimer = undefined;
          return;
        }
        if (document.hidden && !activeLive(get().works).some((w) => w.notify)) {
          pollTimer = setTimeout(poll, POLL_FAST);
          return;
        }
        try {
          let page: number | null = 1;
          // Свежие заказы на первой странице; дальше идём, только если кого-то не нашли.
          for (let i = 0; i < 3 && page && waiting.size; i++) {
            const data: Awaited<ReturnType<typeof api.photos>> = await api.photos(page);
            receive(data.items);
            data.items.forEach((p) => waiting.delete(liveId(p.id)));
            page = data.nextPage;
          }
          pollFailures = 0;
          if (get().photos.stale) set((s) => ({ photos: { ...s.photos, stale: false } }));
        } catch (e) {
          pollFailures++;
          if (e instanceof ApiError && e.problem.code === "unauthorized") return problem(e);
          if (pollFailures >= 3) set((s) => ({ photos: { ...s.photos, stale: true } }));
        }
        const slow = pollFailures > 0 || Date.now() - pollStarted > 60_000;
        pollTimer = setTimeout(poll, slow ? POLL_SLOW : POLL_FAST);
      };

      const startPolling = () => {
        pollStarted = Date.now();
        clearTimeout(pollTimer);
        pollTimer = setTimeout(poll, POLL_FAST);
      };

      const createLive = async () => {
        const s = get();
        if (s.submitting) return;
        const price = currentPrice(s);
        if (price !== null && s.account && s.account.credits < price) {
          lacking(price - s.account.credits);
          return;
        }
        set({ submitting: true, promptError: null });
        const { ratio, count, style } = s.params.photo;
        const prompt = s.prompts.photo.trim() || "По своему фото";
        const ids = [s.uploads["photo-own"]?.fileId, s.selectedFileId ?? undefined].filter(
          (id): id is number => id !== undefined && id > 0,
        );
        const referenceIds = ids.length ? [...new Set(ids)] : undefined;
        try {
          const { items, error } = await api.createPhotos({ prompt, style, ratio, count, referenceIds });
          const batch = items.length > 1 ? newId() : undefined;
          if (items.length) {
            launch(
              items.map((p) => ({ ...toWork(p), prompt, style, ratio, batch })),
              error && `${error.message} Запустили ${items.length} из ${count}.`,
            );
            set((x) => ({ photos: { ...x.photos, total: x.photos.total + items.length } }));
            startPolling();
          }
          void get().loadAccount();
        } catch (e) {
          const code = e instanceof ApiError ? e.problem.code : null;
          if (code === "blocked_prompt" || code === "needs_picture" || code === "validation") {
            set({ promptError: (e as ApiError).message });
            ask("prompt", true);
          } else problem(e);
        } finally {
          set({ submitting: false });
        }
      };

      /* ---------- сериал ---------- */

      const applyIdea = (idea: string) => {
        const key = templateOf(idea);
        set((s) => ({
          prompts: { ...s.prompts, series: idea },
          series: {
            ...s.series,
            key,
            title: titleOf(key, idea),
            scenes: storyboard(key, idea, s.series.scenes.length, newId),
            editing: null,
          },
        }));
      };

      const buildSeries = () => {
        const s = get();
        if (isBuilding(s) || s.reshoots.length) return;
        const { quality, ratio, subtitles } = s.params.series;
        const { series } = s;
        const price = currentPrice(s) ?? 0;
        if (price === 0) return get().startNextEpisode();
        const idea = s.prompts.series.trim();
        if (!idea) {
          toast("Опишите идею серии одной фразой");
          ask("idea", true);
          return;
        }
        if (isBlockedPrompt(idea)) return toast(BLOCKED_PROMPT);
        if (!spend(price)) return;
        const todo = series.scenes.flatMap((x, i) => (needsRender(x, quality) ? [i] : []));
        const work: SeriesWork = {
          ...simulate("series"),
          sim: {
            wait: 900,
            total: todo.length * MODES.series.simMs + 1100,
            eta: todo.length * MODES.series.eta,
          },
          mode: "series",
          title: series.title,
          episode: series.episode,
          prompt: idea,
          scenes: series.scenes,
          ratio,
          duration: series.scenes.length * SCENE_SECONDS,
          voice: series.voice,
          music: series.music,
          subtitles,
          quality,
          cost: price,
          todo,
          picture: { kind: "demo", key: series.scenes[0].picture, variant: 0 },
        };
        patchSeries({ jobId: work.id, editing: null });
        launch([work], `Собираем серию ${series.episode}: ${sceneCount(todo.length)} в работе`);
      };

      const fromWork = (work: Work, kind: Upload["kind"]): Upload => ({
        name: `Из генераций: ${plainText(work.prompt).slice(0, 40)}`,
        kind,
        picture: work.picture,
        ratio: work.ratio,
      });

      return {
        live: false,
        account: null,
        accountState: "guest",
        credits: DEMO_BALANCE,
        freeUsed: false,

        mode: "photo",
        screen: "create",
        resultView: "list",
        prompts: { photo: "", video: "", face: "", series: SERIES.courier.idea },
        promptError: null,
        params: DEFAULT_PARAMS,
        uploads: { "photo-own": null, "photo-ref": null, "video-start": null, "face-target": null },
        person: "я",
        people: PEOPLE,

        works: [],
        favorites: [],
        selected: null,
        remembered: { photo: null, video: null, face: null, series: null },
        submitting: false,

        filter: "all",
        project: "all",
        photos: { state: "idle", total: 0, nextPage: null, stale: false },
        files: { state: "idle", keepDays: null, items: [] },
        selectedFileId: null,
        uploadingFile: false,

        series: {
          episode: 1,
          key: "courier",
          title: SERIES.courier.title,
          scenes: [],
          voice: "Тёплый мужской",
          music: "Синтвейв",
          builtId: null,
          jobId: null,
          editing: null,
        },
        reshoots: [],

        sheet: false,
        dialog: null,
        focus: null,

        start: (live) => {
          const s = get();
          setActivePeople(s.people);
          const allDemo = demoWorks(Date.now());
          const works = live ? allDemo.filter((w) => w.mode !== "photo") : allDemo;
          const idea = s.prompts.series;
          const key = templateOf(idea);
          set({
            live,
            accountState: live ? "loading" : "guest",
            works,
            favorites: [...new Set([...DEMO_FAVORITES, ...readFavorites()])],
            selected: works.find((w) => w.mode === s.mode && w.mode !== "series")?.id ?? null,
            series: { ...s.series, key, title: titleOf(key, idea), scenes: storyboard(key, idea, 4, newId) },
            ...(live
              ? {}
              : { files: { state: "ready" as const, keepDays: null, items: demoFiles(Date.now()) } }),
          });
          if (live) {
            void get().loadAccount();
            void get().loadPhotos();
            void get().loadFiles();
          }
        },

        loadAccount: async () => {
          try {
            set({ account: await api.account(), accountState: "ready" });
          } catch (e) {
            if (e instanceof ApiError && e.problem.code === "unauthorized") return problem(e);
            if (!get().account) set({ accountState: "error" });
          }
        },

        topup: async (amount) => {
          if (get().live) {
            try {
              const account = await api.topup(amount);
              set({ account, accountState: "ready" });
              toast(`Баланс пополнен на ${creditCount(amount)}`);
            } catch (e) {
              problem(e);
            }
            return;
          }
          set((s) => ({ credits: s.credits + amount }));
          toast(`Баланс пополнен на ${creditCount(amount)}`);
        },

        loadPhotos: async () => {
          set((s) => ({ photos: { ...s.photos, state: "loading" } }));
          try {
            const page = await api.photos(1);
            receive(page.items);
            set((s) => ({
              photos: { state: "ready", total: page.total, nextPage: page.nextPage, stale: false },
              selected:
                s.selected ??
                (s.mode === "photo" ? s.works.find((w) => w.mode === "photo")?.id : null) ??
                null,
            }));
            if (activeLive(get().works).length) startPolling();
          } catch (e) {
            if (e instanceof ApiError && e.problem.code === "unauthorized") return problem(e);
            set((s) => ({ photos: { ...s.photos, state: "error" } }));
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
            problem(e);
          }
        },

        loadFiles: async () => {
          set((s) => ({ files: { ...s.files, state: "loading" } }));
          try {
            const data = await api.files();
            set({ files: { state: "ready", keepDays: data.keepDays, items: data.items } });
          } catch (e) {
            if (e instanceof ApiError && e.problem.code === "unauthorized") return problem(e);
            set((s) => ({ files: { ...s.files, state: "error" } }));
          }
        },

        uploadFile: async (file) => {
          if (get().uploadingFile) return null;
          if (!get().live) {
            // Гость: файл живёт только в этой вкладке, номер отрицательный — на сервер он не уходит.
            const local: ClientFileItem = {
              id: -Date.now(),
              url: URL.createObjectURL(file),
              previewUrl: null,
              origin: "Загружено",
              favorite: false,
              width: null,
              height: null,
              createdAt: Date.now(),
            };
            set((s) => ({ files: { ...s.files, state: "ready", items: [local, ...s.files.items] } }));
            return local;
          }
          set({ uploadingFile: true });
          try {
            const { file: created } = await api.uploadFile(file);
            set((s) => ({
              files: {
                ...s.files,
                state: "ready",
                items: [created, ...s.files.items.filter((x) => x.id !== created.id)],
              },
            }));
            return created;
          } catch (e) {
            problem(e);
            return null;
          } finally {
            set({ uploadingFile: false });
          }
        },

        removeFile: async (file) => {
          if (get().live) {
            try {
              await api.deleteFile(file.id);
            } catch (e) {
              if (!(e instanceof ApiError && e.problem.code === "not_found")) return problem(e);
            }
          }
          if (get().selectedFileId === file.id) get().setUpload("photo-ref", null);
          set((s) => ({ files: { ...s.files, items: s.files.items.filter((x) => x.id !== file.id) } }));
          toast(`Референс № ${file.id} удалён`);
        },

        toggleFileFavorite: async (file) => {
          const next = !file.favorite;
          set((s) => ({
            files: {
              ...s.files,
              items: s.files.items.map((x) => (x.id === file.id ? { ...x, favorite: next } : x)),
            },
          }));
          if (!get().live) return;
          try {
            const { file: updated } = await api.toggleFileFavorite(file.id, next);
            if (updated) {
              set((s) => ({
                files: { ...s.files, items: s.files.items.map((x) => (x.id === file.id ? updated : x)) },
              }));
            }
          } catch (e) {
            set((s) => ({
              files: { ...s.files, items: s.files.items.map((x) => (x.id === file.id ? file : x)) },
            }));
            problem(e);
          }
        },

        attachReferenceFile: (file) => {
          const s = get();
          if (s.selectedFileId === file.id && s.mode === "photo" && s.screen === "create") {
            s.setUpload("photo-ref", null);
            return;
          }
          s.setUpload("photo-ref", {
            name: file.id > 0 ? `Референс № ${file.id}` : "Референс",
            kind: "photo",
            picture: { kind: "url", src: file.url },
            ratio: file.width && file.height ? nearestRatio(file.width, file.height) : "4:5",
            fileId: file.id,
          });
          set({ selectedFileId: file.id });
          if (s.mode !== "photo") get().setMode("photo");
          if (isPhone() && s.screen !== "create") {
            get().setScreen("create");
            toast("Референс выбран");
          }
          ask("photo-ref");
        },

        addCharacter: ({ name, key, consent, photo }) => {
          const cleanKey = key.replace(/^@+/, "").trim().toLowerCase();
          const cleanName = name.trim();
          if (!cleanKey || !cleanName) return;
          const nextPerson: Person = {
            key: cleanKey,
            name: cleanName,
            short: cleanName.split(/\s+/)[0] || cleanName,
            note: consent ? "свой персонаж, согласие есть" : "свой персонаж",
            avatar: "custom",
            photo: photo ?? null,
            consent,
          };
          set((s) => {
            const people = [...s.people.filter((p) => p.key !== cleanKey), nextPerson];
            setActivePeople(people);
            return { people };
          });
          toast(`Персонаж @${cleanKey} добавлен — можно звать в промпте`);
        },

        updateMyLook: (photo) => {
          set((s) => {
            const people = s.people.map((p) =>
              p.key === "я"
                ? { ...p, photo, note: photo ? "селфи загружено и подтверждено" : "селфи подтверждено" }
                : p,
            );
            setActivePeople(people);
            return { people };
          });
          toast(photo ? "«Мой образ» обновлён" : "Возвращён базовый образ");
        },

        setMode: (mode) =>
          set((s) => {
            let selected: string | null;
            if (mode === "series") selected = s.series.jobId ?? s.series.builtId;
            else {
              const kept = s.works.find((w) => w.id === s.remembered[mode]);
              const latest = s.works.find(
                (w) => w.mode === mode && (w.origin === "live" || isToday(w.createdAt)),
              );
              selected = (kept ?? latest)?.id ?? null;
            }
            return { mode, selected, promptError: null };
          }),

        setScreen: (screen) => {
          set({ screen });
          window.scrollTo(0, 0);
        },

        setResultView: (resultView) => {
          set({ resultView });
          window.scrollTo(0, 0);
        },

        openResult: (id) => {
          get().select(id);
          if (!isPhone()) {
            window.document.getElementById("canvas")?.scrollTo({ top: 0 });
            return;
          }
          set({ resultView: "detail" });
          get().setScreen("results");
        },

        setPrompt: (text) =>
          set((s) =>
            s.mode === "series" ? {} : { prompts: { ...s.prompts, [s.mode]: text }, promptError: null },
          ),

        setParam: (mode, patch) =>
          set((s) => ({ params: { ...s.params, [mode]: { ...s.params[mode], ...patch } } })),

        setUpload: (slot, upload) => {
          const s = get();
          const old = s.uploads[slot]?.picture;
          const oldSrc = old?.kind === "url" && old.src.startsWith("blob:") ? old.src : null;
          const used =
            [...s.works, upload].some((x) => x?.picture.kind === "url" && x.picture.src === oldSrc) ||
            s.files.items.some((f) => f.url === oldSrc);
          if (oldSrc && !used) URL.revokeObjectURL(oldSrc);
          set({
            uploads: { ...s.uploads, [slot]: upload },
            ...(slot === "photo-ref" ? { selectedFileId: upload?.fileId ?? null } : {}),
          });
        },

        uploadFromWorks: (slot) => {
          const s = get();
          const fits = (w: Work) =>
            w.status === "done" && (w.mode === "photo" || (w.mode === "face" && w.target === "photo"));
          const current = currentWork(s);
          const work = current && fits(current) ? current : s.works.find(fits);
          if (!work) {
            toast("Готовых кадров пока нет. Сначала создайте фото.");
            return;
          }
          get().setUpload(slot, fromWork(work, "photo"));
          ask(slot);
        },

        setPerson: (person) => set({ person }),

        applyPreset: (preset) => {
          const s = get();
          const { mode } = s;
          if (mode === "series") {
            if (busySeries() || !preset.series) return;
            applyIdea(SERIES[preset.series].idea);
            ask("idea");
            toast(`Идея «${preset.title}» — раскадровка обновлена`);
            return;
          }
          if (mode === "face") {
            get().setUpload("face-target", {
              name: preset.title,
              kind: "photo",
              picture: { kind: "demo", key: preset.picture, variant: 0 },
              ratio: preset.ratio ?? "4:5",
            });
            ask("face-target");
            toast(`Шаблон «${preset.title}» — в слоте «Куда вставить»`);
            return;
          }
          const text = (isLiveMode(s, mode) ? preset.livePrompt : undefined) ?? preset.prompt ?? "";
          const ratio = preset.ratio ?? s.params[mode].ratio;
          get().setPrompt(text);
          if (mode === "photo") get().setParam("photo", { ratio, style: preset.style ?? "Без стиля" });
          else get().setParam("video", { ratio, camera: preset.camera ?? s.params.video.camera });
          ask("prompt");
          toast(`Сцена «${preset.title}» — в промпте. Поправьте под себя.`);
        },

        ownIdea: () => {
          if (get().mode === "series") {
            if (busySeries()) return;
            get().setIdea("");
            ask("idea", true);
          } else {
            get().setPrompt("");
            ask("prompt", true);
          }
        },

        create: () => {
          const s = get();
          const { mode } = s;
          if (mode === "series") return buildSeries();
          const text = s.prompts[mode].trim();
          if (isBlockedPrompt(text)) {
            set({ promptError: BLOCKED_PROMPT });
            ask("prompt", true);
            return;
          }
          const price = currentPrice(s) ?? 0;

          if (mode === "face") {
            const target = s.uploads["face-target"];
            if (!target) {
              toast("Добавьте фото или видео, куда вставить лицо");
              ask("face-target");
              return;
            }
            if (!spend(price)) return;
            launch([
              {
                ...simulate("face", 1300),
                ...s.params.face,
                mode: "face",
                prompt: text || target.name,
                picture: target.picture,
                ratio: target.ratio,
                person: s.person,
                target: target.kind,
                duration: target.kind === "video" ? 5 : undefined,
                cost: price,
              },
            ]);
            return;
          }

          const live = isLiveMode(s, mode);
          const start = s.uploads[mode === "video" ? "video-start" : "photo-own"];
          if (!text && !start) {
            set({ promptError: "Опишите кадр своими словами или выберите сцену ниже." });
            ask("prompt", true);
            return;
          }
          if (live) {
            void createLive();
            return;
          }
          if (!spend(price)) return;

          const prompt = text || "По своему фото";
          const picture: Picture = start?.picture ?? { kind: "demo", key: pictureFor(text), variant: 0 };
          if (mode === "video") {
            const { video } = s.params;
            launch([
              {
                ...simulate("video", 1300, video.quality === "draft" ? 0.6 : 1),
                ...video,
                mode: "video",
                prompt,
                picture,
                cost: price,
              },
            ]);
            return;
          }
          const { count, ratio, model, style } = s.params.photo;
          const batch = count > 1 ? newId() : undefined;
          launch(
            Array.from({ length: count }, (_, i) => ({
              ...simulate("photo", 1300 + i * 450, 1, i * 650),
              mode: "photo",
              prompt,
              ratio,
              model,
              style,
              batch,
              cost: Math.round(price / count),
              picture: picture.kind === "demo" ? { ...picture, variant: (i % 4) as 0 | 1 | 2 | 3 } : picture,
            })),
          );
        },

        select: (id) => {
          const target = get().works.find((w) => w.id === id);
          if (!target) return;
          const srvId = serverId(target);
          if (srvId !== null && target.status === "done") {
            void api.markPhotoViewed(srvId).catch(() => undefined);
          }
          set((s) => ({
            selected: id,
            mode: target.mode,
            remembered: { ...s.remembered, [target.mode]: id },
            promptError: null,
          }));
        },

        repeat: (work) => {
          if (isSeries(work)) {
            if (busySeries()) return;
            get().setMode("series");
            applyIdea(work.prompt);
            toast("Идея серии подставлена. Персонажи те же.");
          } else {
            get().select(work.id);
            set((s) => ({ prompts: { ...s.prompts, [work.mode]: work.prompt } }));
            if (work.mode === "photo") {
              const { ratio, model, style } = work;
              get().setParam("photo", { ratio, model, style });
            } else if (work.mode === "video") {
              const { ratio, model, duration, camera, sound, quality } = work;
              // Продлённый ролик длиннее, чем можно заказать за раз.
              get().setParam("video", {
                ratio,
                model,
                duration: Math.min(10, duration),
                camera,
                sound,
                quality,
              });
            } else {
              set({ person: work.person });
              get().setUpload("face-target", {
                ...fromWork(work, work.target),
                name: plainText(work.prompt).slice(0, 40),
              });
            }
            toast("Промпт и параметры подставлены — можно менять");
          }
          if (isPhone()) get().setScreen("create");
          ask(isSeries(work) ? "idea" : "prompt");
        },

        more: (work) => {
          if (work.origin === "live" && work.mode === "photo") {
            const { prompt, ratio, style } = work;
            set((s) => ({
              prompts: { ...s.prompts, photo: prompt },
              params: { ...s.params, photo: { ...s.params.photo, ratio, style, count: 2 } },
            }));
            void createLive();
            return;
          }
          if (!spend((work.cost ?? 3) * 2)) return;
          const batch = newId();
          const { picture } = work;
          const other = (n: number): Picture =>
            picture.kind === "demo"
              ? { ...picture, variant: ((picture.variant + n) % 4) as 0 | 1 | 2 | 3 }
              : picture;
          launch(
            [
              { ...clone(work, {}), picture: other(1), batch },
              { ...clone(work, {}, 1600), picture: other(2), batch },
            ],
            "Ещё 2 варианта — в очереди",
          );
        },

        upscale: (work) => {
          if (work.mode !== "photo" || !spend(2)) return;
          launch([clone(work, { cost: 2, upscaled: true })], "Улучшаем качество: ×2 к размеру и резкость");
        },

        makeFinal: (work) => {
          if (work.mode !== "video") return;
          const cost = videoPrice(work.duration, "final", work.model);
          if (!spend(cost)) return;
          launch(
            [clone(work, { quality: "final", cost })],
            "Делаем финал в 1080p — черновик останется в библиотеке",
          );
        },

        extend: (work) => {
          if (work.mode !== "video") return;
          const cost = videoPrice(5, work.quality, work.model);
          if (!spend(cost)) return;
          const tail = " — продолжение";
          const prompt = work.prompt.endsWith(tail) ? work.prompt : work.prompt + tail;
          launch([clone(work, { duration: work.duration + 5, cost, prompt })], "Продлеваем на 5 секунд");
        },

        animate: (work) => {
          get().setUpload("video-start", fromWork(work, "photo"));
          get().setMode("video");
          get().setParam("video", { ratio: work.ratio === "4:5" ? "9:16" : work.ratio });
          if (!get().prompts.video.trim()) {
            get().setPrompt("Лёгкое движение в кадре, камера медленно наезжает");
          }
          if (isPhone()) get().setScreen("create");
          ask("video-start");
          toast("Кадр стал начальным для видео. Опишите движение и нажмите «Создать».");
        },

        swapFace: (work) => {
          get().setUpload("face-target", fromWork(work, work.mode === "video" ? "video" : "photo"));
          get().setMode("face");
          if (isPhone()) get().setScreen("create");
          ask("face-target");
          toast("Кадр — в слоте «Куда вставить». Выберите лицо.");
        },

        remove: async (work) => {
          const id = serverId(work);
          if (id !== null) {
            try {
              await api.deletePhoto(id);
            } catch (e) {
              if (!(e instanceof ApiError && e.problem.code === "not_found")) return problem(e);
            }
          }
          set((s) => {
            const works = s.works.filter((w) => w.id !== work.id);
            const next = works.find((w) => w.mode === work.mode && !isSeries(w))?.id ?? null;
            return {
              works,
              selected: s.selected === work.id ? next : s.selected,
              series: s.series.builtId === work.id ? { ...s.series, builtId: null } : s.series,
              photos: id === null ? s.photos : { ...s.photos, total: Math.max(0, s.photos.total - 1) },
            };
          });
          toast("Удалено");
        },

        toggleFavorite: (id) => {
          const on = !get().favorites.includes(id);
          const favorites = on ? [...get().favorites, id] : get().favorites.filter((x) => x !== id);
          set({ favorites });
          try {
            // Демо-работы живут до перезагрузки, запоминать их незачем.
            localStorage.setItem(FAVORITES_KEY, JSON.stringify(favorites.filter((x) => /^p\d+$/.test(x))));
          } catch {
            /* хранилище закрыто — избранное останется до перезагрузки */
          }
          toast(on ? "Добавлено в избранное" : "Убрано из избранного");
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

        setFilter: (filter) => set({ filter }),
        setProject: (project) => set({ project }),

        setIdea: (idea) =>
          set((s) => ({
            prompts: { ...s.prompts, series: idea },
            series: { ...s.series, key: templateOf(idea) },
          })),

        splitIdea: () => {
          const s = get();
          const idea = s.prompts.series.trim();
          if (!idea) {
            toast("Сначала опишите идею серии одной фразой");
            ask("idea", true);
            return;
          }
          if (busySeries()) return;
          if (isBlockedPrompt(idea)) return toast(BLOCKED_PROMPT);
          applyIdea(idea);
          ask("storyboard");
          toast(`Раскадровка: ${sceneCount(s.series.scenes.length)}. Каждую можно поправить.`);
        },

        setVoice: (voice) => patchSeries({ voice }),
        setMusic: (music) => patchSeries({ music }),

        editSceneStart: (id) => patchSeries({ editing: id }),

        editSceneSave: (id, text) => {
          const { scenes } = get().series;
          const index = scenes.findIndex((x) => x.id === id);
          if (index < 0) return;
          if (isBlockedPrompt(text)) return toast(BLOCKED_PROMPT);
          const edited = editScene(scenes[index], text);
          patchSeries({ editing: null, scenes: replaceAt(scenes, index, () => edited) });
          if (edited !== scenes[index]) {
            toast(`Сцена ${index + 1} изменена. Переснимите только её — остальные останутся.`);
          }
        },

        sceneAdd: () => {
          const s = get();
          const scenes = addScene(s.series.scenes, s.series.key, s.prompts.series, newId);
          if (scenes === s.series.scenes) return;
          patchSeries({ scenes });
          toast(`Добавлена сцена ${scenes.length - 1}`);
        },

        sceneRemove: (id) => {
          const { scenes } = get().series;
          if (scenes.length <= MIN_SCENES) return;
          const index = scenes.findIndex((x) => x.id === id);
          patchSeries({ scenes: scenes.filter((x) => x.id !== id) });
          toast(`Сцена ${index + 1} убрана`);
        },

        sceneReshoot: (id) => {
          const s = get();
          const { quality } = s.params.series;
          const { scenes } = s.series;
          const index = scenes.findIndex((x) => x.id === id);
          if (index < 0 || scenes[index].progress !== null || !spend(scenePrice(quality))) return;
          set({
            series: { ...s.series, scenes: replaceAt(scenes, index, (x) => ({ ...x, progress: 0 })) },
            reshoots: [...s.reshoots, { sceneId: id, quality, time: 0, total: MODES.series.simMs * 1.3 }],
          });
          runTicker();
          toast(`Переснимаем только сцену ${index + 1} — остальные не трогаем`);
        },

        startNextEpisode: () => {
          const s = get();
          const next = nextEpisode(s.series.key, s.prompts.series);
          const episode = s.series.episode + 1;
          set({
            prompts: { ...s.prompts, series: next.idea },
            series: {
              ...s.series,
              episode,
              key: next.key,
              title: next.title,
              scenes: storyboard(next.key, next.idea, s.series.scenes.length, newId),
              builtId: null,
              jobId: null,
              editing: null,
            },
            selected: null,
            remembered: { ...s.remembered, series: null },
          });
          if (isPhone()) get().setScreen("create");
          ask("idea");
          toast(`Серия ${episode}: персонажи те же. Поправьте идею или соберите как есть.`);
        },

        lookAt: (target) => ask(target),
        openSheet: () => set({ sheet: true }),
        closeSheet: () => set({ sheet: false }),
        openDialog: (dialog) => set({ dialog }),
        closeDialog: () => set({ dialog: null }),
      };
    },
    {
      name: "kadro.draft",
      version: 1,
      storage: createJSONStorage(() => sessionStorage),
      // Черновик переживает вход и перезагрузку; работы и баланс — нет.
      partialize: (s) => ({ mode: s.mode, prompts: s.prompts, params: s.params }),
    },
  ),
);
