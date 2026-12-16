import { tokenize } from "@/lib/studio/mentions";

/** Текст промпта с подсвеченными персонажами. */
export function Mentions({ text }: { text: string }) {
  return tokenize(text).map((t, i) =>
    t.person ? (
      <span className="mn" key={i}>
        {t.text}
      </span>
    ) : (
      t.text
    ),
  );
}
