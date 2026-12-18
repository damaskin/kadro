import { getActivePeople, personOf, type Person } from "./people";

const MENTION = /@[\p{L}\d_-]+/gu;

export type Token = { text: string; person?: Person };

/** Разбивает текст на куски, выделяя только известных персонажей. */
export function tokenize(text: string, roster: Person[] = getActivePeople()): Token[] {
  const out: Token[] = [];
  let last = 0;
  for (const m of text.matchAll(MENTION)) {
    const person = personOf(m[0].slice(1), roster);
    if (!person) continue;
    if (m.index > last) out.push({ text: text.slice(last, m.index) });
    out.push({ text: m[0], person });
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push({ text: text.slice(last) });
  return out;
}

/** Для подписей и alt: «@лёша» → «Лёша». */
export const plainText = (text: string, roster: Person[] = getActivePeople()) =>
  tokenize(text, roster)
    .map((t) => t.person?.short ?? t.text)
    .join("");

export function peopleIn(text: string, roster: Person[] = getActivePeople()): Person[] {
  const seen = new Map<string, Person>();
  for (const t of tokenize(text, roster)) if (t.person) seen.set(t.person.key, t.person);
  return [...seen.values()];
}

export interface MentionQuery {
  start: number;
  matches: Person[];
}

/** Что подсказывать, когда курсор стоит сразу после «@…». */
export function mentionAt(
  text: string,
  caret: number,
  roster: Person[] = getActivePeople(),
): MentionQuery | null {
  const m = text.slice(0, caret).match(/@([\p{L}\d_-]*)$/u);
  if (!m) return null;
  const q = m[1].toLowerCase();
  const matches = roster.filter((p) => p.key.toLowerCase().startsWith(q) || p.name.toLowerCase().includes(q));
  return matches.length ? { start: caret - m[0].length, matches } : null;
}

export function insertMention(text: string, start: number, caret: number, key: string) {
  const value = `${text.slice(0, start)}@${key} ${text.slice(caret)}`;
  return { value, caret: start + key.length + 2 };
}

/** Кнопка «Персонаж»: ставит «@» у курсора, отделяя пробелом. */
export function openMention(text: string, caret: number) {
  const pre = caret > 0 && !/\s/.test(text[caret - 1]) ? " @" : "@";
  return { value: text.slice(0, caret) + pre + text.slice(caret), caret: caret + pre.length };
}
