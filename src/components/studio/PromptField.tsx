"use client";
import {
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
  type Ref,
  type RefObject,
} from "react";
import { Avatar } from "@/components/ui/Avatar";
import { insertMention, mentionAt, openMention, tokenize, type MentionQuery } from "@/lib/studio/mentions";
import { useStudio } from "@/store/studio";

export interface PromptHandle {
  /** Кнопка «Персонаж»: открыть подсказку у курсора. */
  mention: () => void;
}

const HEIGHT = { prompt: [112, 240], phrase: [48, 120] } as const;

export function PromptField(props: {
  id: string;
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  fieldRef: RefObject<HTMLTextAreaElement | null>;
  handle?: Ref<PromptHandle>;
  /** Подсказывать персонажей по «@». */
  mentions: boolean;
  limit?: number;
  /** Одна фраза: без переводов строки, но длинная фраза переносится и видна целиком. */
  singleLine?: boolean;
  describedBy?: string;
  invalid?: boolean;
}) {
  const { value, onChange, fieldRef, mentions, singleLine } = props;
  const people = useStudio((s) => s.people);
  const backRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const caret = useRef<number | null>(null);
  const [query, setQuery] = useState<(MentionQuery & { index: number }) | null>(null);
  const listId = `${props.id}-people`;

  useLayoutEffect(() => {
    const el = fieldRef.current;
    if (!el) return;
    const [min, max] = HEIGHT[singleLine ? "phrase" : "prompt"];
    el.style.height = "0";
    el.style.height = `${Math.min(max, Math.max(min, el.scrollHeight))}px`;
    if (caret.current !== null) {
      el.setSelectionRange(caret.current, caret.current);
      caret.current = null;
    }
    if (backRef.current) backRef.current.scrollTop = el.scrollTop;
  }, [value, singleLine, fieldRef]);

  // Список открывается под полем и может уйти под закреплённую кнопку «Создать».
  const suggesting = query !== null;
  useEffect(() => {
    if (suggesting) listRef.current?.scrollIntoView({ block: "nearest" });
  }, [suggesting]);

  const look = (text: string, at: number) => {
    const found = mentions ? mentionAt(text, at, people) : null;
    setQuery(found && { ...found, index: 0 });
  };

  const insert = (key: string) => {
    const el = fieldRef.current;
    if (!el || !query) return;
    const next = insertMention(value, query.start, el.selectionStart, key);
    caret.current = next.caret;
    el.focus();
    setQuery(null);
    onChange(next.value);
  };

  useImperativeHandle(props.handle, () => ({
    mention: () => {
      const el = fieldRef.current;
      if (!el) return;
      const next = openMention(value, el.selectionStart);
      caret.current = next.caret;
      el.focus();
      onChange(next.value);
      look(next.value, next.caret);
    },
  }));

  return (
    <>
      <div className="pf-wrap">
        <div className="pf-back" aria-hidden="true" ref={backRef}>
          {mentions &&
            tokenize(value, people).map((t, i) => (t.person ? <mark key={i}>{t.text}</mark> : t.text))}
          {"\n"}
        </div>
        <textarea
          ref={fieldRef}
          className="pf-in"
          id={props.id}
          value={value}
          rows={singleLine ? 2 : 4}
          maxLength={props.limit}
          placeholder={props.placeholder}
          autoComplete="off"
          enterKeyHint={singleLine ? "done" : undefined}
          aria-describedby={props.describedBy}
          aria-invalid={props.invalid || undefined}
          {...(mentions && {
            role: "combobox",
            "aria-autocomplete": "list",
            "aria-expanded": query !== null,
            "aria-controls": listId,
            "aria-activedescendant": query ? `${listId}-${query.index}` : undefined,
          })}
          onChange={(e) => {
            const text = singleLine ? e.target.value.replace(/\n/g, " ") : e.target.value;
            onChange(text);
            look(text, e.target.selectionStart);
          }}
          onClick={(e) => look(value, e.currentTarget.selectionStart)}
          onScroll={(e) => {
            if (backRef.current) backRef.current.scrollTop = e.currentTarget.scrollTop;
          }}
          onBlur={() => setQuery(null)}
          onKeyDown={(e) => {
            if (!query) {
              if (singleLine && e.key === "Enter") e.preventDefault();
              return;
            }
            const { matches, index } = query;
            if (e.key === "ArrowDown") setQuery({ ...query, index: (index + 1) % matches.length });
            else if (e.key === "ArrowUp")
              setQuery({ ...query, index: (index - 1 + matches.length) % matches.length });
            else if ((e.key === "Enter" && !e.ctrlKey && !e.metaKey) || e.key === "Tab")
              insert(matches[index].key);
            else if (e.key === "Escape") setQuery(null);
            else return;
            e.preventDefault();
            e.stopPropagation();
          }}
        />
      </div>
      {mentions && (
        <div className="mpop" ref={listRef} role="listbox" id={listId} aria-label="Персонажи" hidden={!query}>
          {query?.matches.map((p, i) => (
            <button
              type="button"
              role="option"
              key={p.key}
              id={`${listId}-${i}`}
              aria-selected={i === query.index}
              tabIndex={-1}
              onPointerDown={(e) => e.preventDefault()}
              onClick={() => insert(p.key)}
            >
              <Avatar kind={p.avatar} photo={p.photo} />
              <span>
                <b>@{p.key}</b> {p.name}
              </span>
              <small>{p.note}</small>
            </button>
          ))}
        </div>
      )}
    </>
  );
}
