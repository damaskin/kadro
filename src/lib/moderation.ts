/**
 * Первый заслон, а не модерация: отсекает очевидное до отправки и списания кредитов.
 * Полноценная проверка входа и результата — за бэкендом (docs/BACKEND.md, «Что нужно»).
 */
const SEXUAL = [
  /(?<!\p{L})(голая|голый|голые|голую|голой|голого|голым|нагая|нагой|нагую|нагие|обнаж[её]н\p{L}*|раздет\p{L}*|раздень\p{L}*|раздева(?!лк)\p{L}*|без одежды|без белья|топлесс)(?!\p{L})/iu,
  /(?<!\p{L})(порно\p{L}*|эротик\p{L}*|эротич\p{L}*|секс|секса|сексом|сексуальн\p{L}*|интимн\p{L}* (?:сцен|фото|част)\p{L}*|хентай\p{L}*|минет\p{L}*|мастурб\p{L}*|пенис\p{L}*|вагин\p{L}*)(?!\p{L})/iu,
  /\b(nude|nudes|naked|topless|undress(ed|ing)?|nsfw|porn\w*|erotic\w*|hentai|sex|sexual\w*|blowjob|masturbat\w*|penis|vagina|without clothes|no clothes)\b/i,
];

export const isBlockedPrompt = (text: string) => SEXUAL.some((re) => re.test(text));

export const BLOCKED_PROMPT =
  "Такой кадр не сделаем: откровенные сцены в Kadro запрещены. Измените описание — кредиты не списаны.";
