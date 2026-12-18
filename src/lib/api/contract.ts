/** Договор между браузером и нашим серверным слоем. О бэкенде браузер не знает ничего. */
import type { Ratio, WorkStatus } from "@/lib/studio/types";

export interface Account {
  email: string;
  /** Имя пользователя из профиля API; null — если не задано. */
  username: string | null;
  /** Подтверждена ли почта по данным профиля API; null — профиль не отдал поле. */
  emailVerified: boolean | null;
  /** Сколько кредитов можно потратить сейчас (без замороженных). */
  credits: number;
  /** Заморожено под заказы в работе (points − available_balance). */
  frozenCredits: number;
  /** Цена одного фото; null — на бэкенде ещё не настроена. */
  photoPrice: number | null;
}

export interface LivePhoto {
  id: number;
  status: WorkStatus;
  /** Статус заказа в API как есть: pending, completed, error_gen… */
  apiStatus: string;
  stage: string;
  prompt: string;
  ratio: Ratio;
  size: [number, number] | null;
  src: string | null;
  cost: number | null;
  createdAt: number;
  /** Просмотрен ли готовый заказ на бэкенде (is_viewed). */
  viewed: boolean;
  /** Ссылки на исходные снимки-референсы заказа, если API их вернул. */
  references: string[];
  note?: string;
}

export interface ClientFileItem {
  id: number;
  url: string;
  previewUrl: string | null;
  origin: string;
  favorite: boolean;
  width: number | null;
  height: number | null;
  createdAt: number;
}

export interface ClientFiles {
  keepDays: number | null;
  items: ClientFileItem[];
}

export interface PhotoPage {
  items: LivePhoto[];
  total: number;
  nextPage: number | null;
}

export interface CreatePhotos {
  prompt: string;
  ratio: Ratio;
  count: number;
  style?: string;
  /** ID загруженных файлов из /api/client_files/ (референсы). */
  referenceIds?: number[];
}

export interface CreatedPhotos {
  items: LivePhoto[];
  /** Часть вариантов могла не запуститься: например, кончились кредиты. */
  error?: ApiProblem;
}

export type ProblemCode =
  | "not_configured"
  | "unreachable"
  | "unauthorized"
  | "bad_credentials"
  | "not_enough_credits"
  | "blocked_prompt"
  | "needs_picture"
  | "validation"
  | "too_many"
  | "not_found"
  | "unknown";

export interface ApiProblem {
  code: ProblemCode;
  message: string;
  /** Ошибки полей формы: имя поля → текст. */
  fields?: Record<string, string>;
  /** Что ответил бэкенд, как есть: запрос, код, тело. Чтобы было что переслать его разработчикам. */
  backend?: string;
}
