"use client";
import { tokenize } from "@/lib/studio/mentions";
import { useStudio } from "@/store/studio";

/** Текст промпта с подсвеченными персонажами. */
export function Mentions({ text }: { text: string }) {
  const people = useStudio((s) => s.people);
  return tokenize(text, people).map((t, i) =>
    t.person ? (
      <span className="mn" key={i}>
        {t.text}
      </span>
    ) : (
      t.text
    ),
  );
}
