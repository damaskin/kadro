import { z } from "zod";
import type { ClientFileItem, ClientFiles } from "@/lib/api/contract";

const RawClientFile = z.object({
  id: z.number(),
  public_url: z.string().nullish(),
  preview_url: z.string().nullish(),
  kind: z.string().nullish(),
  origin: z.string().nullish(),
  contains_minors: z.boolean().nullish(),
  is_favorite: z.boolean().nullish(),
  width: z.number().nullish(),
  height: z.number().nullish(),
  created_at: z.string(),
});
export type RawClientFile = z.infer<typeof RawClientFile>;

const RawClientFiles = z.union([
  z.object({
    keep_days: z.number().nullish(),
    results: z.array(RawClientFile),
  }),
  z.array(RawClientFile),
]);

const webUrl = (value: string | null | undefined) => (value && /^https?:\/\//i.test(value) ? value : null);

export function toClientFile(file: RawClientFile): ClientFileItem | null {
  if (file.contains_minors) return null;
  if (file.kind && file.kind !== "photo") return null;
  const url = webUrl(file.public_url);
  if (!url) return null;
  return {
    id: file.id,
    url,
    previewUrl: webUrl(file.preview_url),
    origin: file.origin ?? "source",
    favorite: Boolean(file.is_favorite),
    width: file.width ?? null,
    height: file.height ?? null,
    createdAt: Date.parse(file.created_at),
  };
}

export function parseClientFiles(data: unknown): ClientFiles {
  const parsed = RawClientFiles.parse(data);
  const keepDays = Array.isArray(parsed) ? null : (parsed.keep_days ?? null);
  const rawList = Array.isArray(parsed) ? parsed : parsed.results;
  const items = rawList
    .map(toClientFile)
    .filter((item): item is ClientFileItem => item !== null)
    .sort((a, b) => b.createdAt - a.createdAt);
  return { keepDays, items };
}

export function parseSingleClientFile(data: unknown): ClientFileItem | null {
  return toClientFile(RawClientFile.parse(data));
}
