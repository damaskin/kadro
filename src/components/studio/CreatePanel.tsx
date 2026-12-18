"use client";
import { useRef } from "react";
import { Bolt, Icon } from "@/components/ui/Icon";
import { paramsSummary, PROMPT_LIMIT } from "@/lib/studio/params";
import { creditCount, currentPrice, useStudio } from "@/store/studio";
import { useAttention, usePhone } from "./hooks";
import { Params } from "./Params";
import { ApiSaid } from "./ProblemNote";
import { PromptField } from "./PromptField";

export function CreatePanel() {
  const create = useStudio((s) => s.create);
  const phone = usePhone();
  return (
    <section
      className="panel"
      aria-label="Создание"
      onKeyDown={(e) => {
        if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
          e.preventDefault();
          create();
        }
      }}
    >
      <div className="panel-scroll">
        <div className="mode-head">
          <h1>Фото</h1>
          <p>Опишите кадр. Заказ уйдёт в API бэкенда, результат сохранится в библиотеке.</p>
        </div>
        <Prompt />
        {phone ? <ParamsSummary /> : <Params />}
      </div>
      <PanelFooter />
    </section>
  );
}

function Prompt() {
  const value = useStudio((s) => s.prompt);
  const error = useStudio((s) => s.promptError);
  const setPrompt = useStudio((s) => s.setPrompt);
  const field = useRef<HTMLTextAreaElement>(null);
  const box = useAttention<HTMLDivElement>("prompt", field);
  return (
    <div className="blk">
      <div className="blk-h">
        <label htmlFor="prompt">Что на кадре</label>
        <span className="aux num">
          {value.length} / {PROMPT_LIMIT}
        </span>
      </div>
      <div className="pf" ref={box}>
        <PromptField
          id="prompt"
          value={value}
          onChange={setPrompt}
          placeholder="Например: рыжий кот сидит у витрины кофейни, мягкий дневной свет"
          fieldRef={field}
          limit={PROMPT_LIMIT}
          invalid={error !== null}
          describedBy={error ? "prompt-error" : undefined}
        />
      </div>
      {error && (
        <div className="pf-err" id="prompt-error" role="alert">
          <Icon name="alert" />
          <span>
            {error.message}
            <ApiSaid problem={error} />
          </span>
        </div>
      )}
    </div>
  );
}

function ParamsSummary() {
  const params = useStudio((s) => s.params);
  const open = useStudio((s) => s.openSheet);
  return (
    <button type="button" className="psum" aria-haspopup="dialog" onClick={open}>
      <Icon name="sliders" />
      <span>
        <b>Параметры</b>
        <small>{paramsSummary(params)}</small>
      </span>
      <Icon name="chevr" />
    </button>
  );
}

function PanelFooter() {
  const openSheet = useStudio((s) => s.openSheet);
  return (
    <div className="panel-foot">
      <div className="foot-row">
        <button
          type="button"
          className="pbtn"
          aria-label="Параметры"
          aria-haspopup="dialog"
          onClick={openSheet}
        >
          <Icon name="sliders" />
        </button>
        <CreateButton />
      </div>
      <FootMeta />
    </div>
  );
}

function CreateButton() {
  const price = useStudio(currentPrice);
  const create = useStudio((s) => s.create);
  const submitting = useStudio((s) => s.submitting);
  if (submitting) {
    return (
      <button type="button" className="create" aria-disabled="true">
        <span className="spin" aria-hidden="true" />
        <span>Отправляем…</span>
      </button>
    );
  }
  return (
    <button
      type="button"
      className="create"
      onClick={create}
      aria-label={price === null ? "Создать" : `Создать за ${creditCount(price)}`}
    >
      <span>Создать</span>
      {price !== null && (
        <>
          <span aria-hidden="true">·</span>
          <span className="cst num">
            {price} <Bolt />
          </span>
        </>
      )}
    </button>
  );
}

function FootMeta() {
  const account = useStudio((s) => s.account);
  return (
    <div className="foot-meta">
      <span>
        {account === null ? (
          "Узнаём баланс…"
        ) : (
          <>
            На балансе {account.credits} <Bolt />
            {account.photoPrice === null && ". Цену фото API не отдал"}
          </>
        )}
      </span>
      <span>Ctrl + Enter</span>
    </div>
  );
}
