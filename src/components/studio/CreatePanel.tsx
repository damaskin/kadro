"use client";
import Image from "next/image";
import { useRef } from "react";
import { Bolt, Icon } from "@/components/ui/Icon";
import { LIVE_PHOTO, MODE_LIST, MODES } from "@/lib/studio/modes";
import { paramsSummary, PROMPT_LIMIT } from "@/lib/studio/params";
import { scenePrice, videoPrice } from "@/lib/studio/pricing";
import { PRESETS } from "@/lib/studio/presets";
import type { Quality } from "@/lib/studio/types";
import { creditCount, currentPrice, isBuilding, isLiveMode, useStudio } from "@/store/studio";
import { Faces } from "./Faces";
import { useAttention, usePhone } from "./hooks";
import { Params } from "./Params";
import { PromptField, type PromptHandle } from "./PromptField";
import { SeriesForm } from "./SeriesForm";
import { FaceTarget, PhotoUploads, VideoUploads } from "./Uploads";

const REFUND = "Не получилось или не прошло модерацию — кредиты вернутся автоматически.";

export function CreatePanel() {
  const mode = useStudio((s) => s.mode);
  const live = useStudio((s) => isLiveMode(s, s.mode));
  const signedIn = useStudio((s) => s.live);
  const free = useStudio((s) => !s.live && !s.freeUsed);
  const create = useStudio((s) => s.create);
  const phone = usePhone();
  const info = MODES[mode];
  return (
    <section
      className="panel"
      aria-label="Создание"
      onKeyDown={(e) => {
        if ((e.ctrlKey || e.metaKey) && e.key === "Enter" && !(e.target as HTMLElement).closest(".clip-ed")) {
          e.preventDefault();
          create();
        }
      }}
    >
      <div className="panel-scroll">
        <ModeTabs />
        <div className="mode-head">
          <h1>{info.label}</h1>
          <p>{live ? LIVE_PHOTO.lead : info.lead}</p>
        </div>
        {free && (
          <div className="promo">
            <Icon name="gift" />
            <b>Первая генерация бесплатно</b>
            <small>в любом режиме</small>
          </div>
        )}
        {signedIn && !live && (
          <p className="demo-note">
            <Icon name="info" />
            <span>
              <b>Демонстрация.</b> Этот режим ещё не подключён: результат будет примером, кредиты не спишутся.
            </span>
          </p>
        )}

        {mode === "photo" && !live && <PhotoUploads />}
        {mode === "video" && <VideoUploads />}
        {mode === "face" && (
          <>
            <Faces />
            <FaceTarget />
          </>
        )}
        {mode === "series" ? <SeriesForm /> : <Prompt key={mode} />}

        {phone ? (
          <>
            <ParamsSummary />
            <p className="refund">{REFUND}</p>
          </>
        ) : (
          <Params />
        )}
        <Presets />
      </div>
      <PanelFooter />
    </section>
  );
}

function ModeTabs() {
  const mode = useStudio((s) => s.mode);
  const setMode = useStudio((s) => s.setMode);
  return (
    <div className="segbar" role="group" aria-label="Режим">
      {MODE_LIST.map((m) => (
        <button type="button" key={m} aria-pressed={m === mode} onClick={() => setMode(m)}>
          {MODES[m].label}
        </button>
      ))}
    </div>
  );
}

function Prompt() {
  const mode = useStudio((s) => s.mode);
  const value = useStudio((s) => s.prompts[s.mode]);
  const error = useStudio((s) => s.promptError);
  const live = useStudio((s) => isLiveMode(s, s.mode));
  const setPrompt = useStudio((s) => s.setPrompt);
  const field = useRef<HTMLTextAreaElement>(null);
  const handle = useRef<PromptHandle>(null);
  const box = useAttention<HTMLDivElement>("prompt", field);
  const info = MODES[mode];
  return (
    <div className="blk">
      <div className="blk-h">
        <label htmlFor="prompt">{info.promptLabel}</label>
        <span className="aux num">
          {value.length} / {PROMPT_LIMIT}
        </span>
      </div>
      <div className="pf" ref={box}>
        <PromptField
          id="prompt"
          value={value}
          onChange={setPrompt}
          placeholder={live ? LIVE_PHOTO.placeholder : info.placeholder}
          fieldRef={field}
          handle={handle}
          mentions={!live}
          limit={PROMPT_LIMIT}
          invalid={error !== null}
          describedBy={error ? "prompt-error" : live ? undefined : "prompt-hint"}
        />
        {!live && (
          <div className="pf-bar">
            <button type="button" className="chipbtn" onClick={() => handle.current?.mention()}>
              <Icon name="at" />
              Персонаж
            </button>
            <span className="pf-hint" id="prompt-hint">
              @ — позвать «Мой образ» или персонажа
            </span>
          </div>
        )}
      </div>
      {error && (
        <p className="pf-err" id="prompt-error" role="alert">
          <Icon name="alert" />
          <span>{error}</span>
        </p>
      )}
    </div>
  );
}

function ParamsSummary() {
  const mode = useStudio((s) => s.mode);
  const params = useStudio((s) => s.params);
  const live = useStudio((s) => isLiveMode(s, s.mode));
  const open = useStudio((s) => s.openSheet);
  return (
    <button type="button" className="psum" aria-haspopup="dialog" onClick={open}>
      <Icon name="sliders" />
      <span>
        <b>Параметры</b>
        <small>{paramsSummary(mode, params, live)}</small>
      </span>
      <Icon name="chevr" />
    </button>
  );
}

function Presets() {
  const mode = useStudio((s) => s.mode);
  const apply = useStudio((s) => s.applyPreset);
  const ownIdea = useStudio((s) => s.ownIdea);
  const { own, presetsTitle } = MODES[mode];
  return (
    <div className="blk">
      <div className="blk-h">
        <h2>{presetsTitle}</h2>
      </div>
      <div className="presets">
        {/* В замене лица своё фото загружают слотом выше. */}
        {mode !== "face" && (
          <article className="pre own">
            <Icon name="pen" />
            <h3 className="pre-t">{own.title}</h3>
            <p>{own.text}</p>
            <button type="button" className="pre-use" onClick={ownIdea}>
              {own.action}
            </button>
          </article>
        )}
        {PRESETS[mode].map((p) => (
          <article className="pre" key={p.title}>
            <Image src={`/demo/${p.picture}.webp`} alt="" fill sizes="(max-width: 899px) 46vw, 172px" />
            <h3 className="pre-t">{p.title}</h3>
            <button
              type="button"
              className="pre-use"
              aria-label={`Использовать: ${p.title}`}
              onClick={() => apply(p)}
            >
              Использовать
            </button>
          </article>
        ))}
      </div>
    </div>
  );
}

function QualityRow({ mode }: { mode: "video" | "series" }) {
  const params = useStudio((s) => s.params);
  const setParam = useStudio((s) => s.setParam);
  const { quality } = params[mode];
  const { duration, model } = params.video;
  const price = (q: Quality) => (mode === "video" ? videoPrice(duration, q, model) : scenePrice(q));
  const options: { value: Quality; title: string; size: string }[] = [
    { value: "draft", title: "Черновик", size: "480p" },
    { value: "final", title: "Финал", size: "1080p" },
  ];
  return (
    <div className="qrow" role="radiogroup" aria-label="Качество">
      {options.map((o) => (
        <label className="qopt" key={o.value}>
          <input
            type="radio"
            className="vh"
            name="quality"
            checked={quality === o.value}
            onChange={() => setParam(mode, { quality: o.value })}
          />
          <span>
            <b>{o.title}</b>
            <small>
              {o.size}, {price(o.value)} <Bolt />
              <span className="vh">кредитов</span>
              {mode === "series" && " за сцену"}
            </small>
          </span>
        </label>
      ))}
    </div>
  );
}

function PanelFooter() {
  const mode = useStudio((s) => s.mode);
  const openSheet = useStudio((s) => s.openSheet);
  return (
    <div className="panel-foot">
      {(mode === "video" || mode === "series") && <QualityRow mode={mode} />}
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
      <p className="refund d-only">{REFUND}</p>
    </div>
  );
}

function CreateButton() {
  const price = useStudio(currentPrice);
  const create = useStudio((s) => s.create);
  const submitting = useStudio((s) => s.submitting);
  const building = useStudio((s) => s.mode === "series" && (isBuilding(s) || s.reshoots.length > 0));
  const label = useStudio((s) => {
    if (s.mode !== "series") return "Создать";
    const { scenes } = s.series;
    if (scenes.every((x) => x.state === "sketch")) return "Собрать серию";
    if (s.params.series.quality === "final" && scenes.some((x) => x.state === "draft"))
      return "Собрать финал";
    return "Пересобрать серию";
  });

  if (submitting || building) {
    return (
      <button type="button" className="create" aria-disabled="true">
        <span className="spin" aria-hidden="true" />
        <span>{building ? "Собираем серию…" : "Отправляем…"}</span>
      </button>
    );
  }
  if (price === 0) {
    return (
      <button type="button" className="create" onClick={create}>
        <Icon name="skip" />
        <span>Следующая серия</span>
      </button>
    );
  }
  return (
    <button
      type="button"
      className="create"
      onClick={create}
      aria-label={price === null ? label : `${label} за ${creditCount(price)}`}
    >
      <span>{label}</span>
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
  const live = useStudio((s) => s.live);
  const balance = useStudio((s) => (s.live ? (s.account?.credits ?? null) : s.credits));
  const priceUnknown = useStudio(
    (s) => isLiveMode(s, s.mode) && s.account !== null && s.account.photoPrice === null,
  );
  const free = useStudio((s) => !s.live && !s.freeUsed);
  return (
    <div className="foot-meta">
      <span>
        {free ? (
          "Первая генерация бесплатно"
        ) : priceUnknown ? (
          "Цена фото ещё не настроена"
        ) : balance === null ? (
          live && "Узнаём баланс…"
        ) : (
          <>
            На балансе {balance} <Bolt />
          </>
        )}
      </span>
      <span>Ctrl + Enter</span>
    </div>
  );
}
