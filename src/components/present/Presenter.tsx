"use client";
import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { LogoMark } from "@/components/ui/Logo";
import { assetUrl } from "@/lib/navigation";

const STEPS = [
  {
    title: "Опишите кадр",
    text: "Режим, описание и параметры на одном экране. Референс — из ранее загруженных. На кнопке «Создать» сразу видна цена.",
  },
  { title: "Выберите вариант", text: "Скачать, оживить в видео или сделать ещё." },
  { title: "Всё в библиотеке", text: "Фото, видео и сериалы в одной сетке с фильтрами." },
];

/** Внешний размер рамки телефона: экран 390×844 и рамка по 12 px. */
const PHONE_W = 414;
const PHONE_H = 868;

interface StudioMessage {
  source?: string;
  type?: string;
  key?: string;
}

/** Режим показа: студия работает внутри рамки телефона, слева — шаги сценария. */
export function Presenter() {
  const [step, setStep] = useState(0);
  const [scale, setScale] = useState(1);
  const frame = useRef<HTMLIFrameElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const current = useRef(0);

  const send = useCallback((n: number) => {
    frame.current?.contentWindow?.postMessage(
      { source: "kadro-present", type: "step", step: n + 1 },
      window.location.origin,
    );
  }, []);

  const go = useCallback((n: number) => {
    const next = Math.max(0, Math.min(STEPS.length - 1, n));
    current.current = next;
    setStep(next);
  }, []);

  useEffect(() => send(step), [step, send]);

  // /present?step=2 открывает показ сразу на нужном шаге. Адрес читаем после первой отрисовки:
  // страница собрана заранее, на сервере адреса нет.
  useEffect(() => {
    const n = Number(new URLSearchParams(window.location.search).get("step"));
    if (!Number.isInteger(n) || n < 1) return;
    const id = requestAnimationFrame(() => go(n - 1));
    return () => cancelAnimationFrame(id);
  }, [go]);

  useEffect(() => {
    const fullscreen = () => {
      if (document.fullscreenElement) void document.exitFullscreen();
      else void document.documentElement.requestFullscreen?.().catch(() => undefined);
    };
    const onKey = (key: string) => {
      if (key === "ArrowRight") go(current.current + 1);
      else if (key === "ArrowLeft") go(current.current - 1);
      else if (key === "f") fullscreen();
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === "ArrowRight" || e.key === "ArrowLeft") onKey(e.key);
      else if (e.code === "KeyF") onKey("f");
    };
    const onMessage = (e: MessageEvent) => {
      if (e.origin !== window.location.origin || e.source !== frame.current?.contentWindow) return;
      const data = e.data as StudioMessage;
      if (data?.source !== "kadro") return;
      // Студия загрузилась позже, чем мы выбрали шаг: повторяем его.
      if (data.type === "ready") send(current.current);
      else if (data.type === "key" && data.key) onKey(data.key);
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("message", onMessage);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("message", onMessage);
    };
  }, [go, send]);

  // Телефон целиком помещается по высоте окна и не вылезает за свою колонку.
  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    const fit = () => {
      const byHeight = (window.innerHeight - 48) / PHONE_H;
      const byWidth = el.parentElement ? el.parentElement.clientWidth / PHONE_W : 1;
      setScale(Math.max(0.4, Math.min(1, byHeight, byWidth)));
    };
    fit();
    const observer = new ResizeObserver(fit);
    if (el.parentElement) observer.observe(el.parentElement);
    window.addEventListener("resize", fit);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", fit);
    };
  }, []);

  return (
    <main className="present">
      <section className="pr-side" aria-labelledby="pr-title">
        <div className="pr-brand">
          <LogoMark />
          <span>Kadro</span>
        </div>
        <h1 id="pr-title">Фото, видео, замена лица и мини-сериалы по одному описанию.</h1>
        <ol className="pr-steps">
          {STEPS.map((s, i) => (
            <li key={s.title}>
              <button type="button" aria-current={i === step ? "step" : undefined} onClick={() => go(i)}>
                <span className="pr-n num" aria-hidden="true">
                  {i + 1}
                </span>
                <b>{s.title}</b>
                <span className="pr-t">{s.text}</span>
              </button>
            </li>
          ))}
        </ol>
        <div className="pr-nav">
          <button type="button" className="pr-btn" onClick={() => go(step - 1)} disabled={step === 0}>
            Назад
          </button>
          <button
            type="button"
            className="pr-btn pri"
            onClick={() => go(step + 1)}
            disabled={step === STEPS.length - 1}
          >
            Далее
          </button>
          <span className="pr-count num">
            {step + 1} из {STEPS.length}
          </span>
        </div>
        <p className="pr-hint">
          Листать — <kbd>←</kbd> <kbd>→</kbd>, на весь экран — <kbd>F</kbd>. Приложение в телефоне работает
          по-настоящему, на демо-данных.
        </p>
      </section>
      <div className="pr-stage-wrap">
        <div
          className="pr-stage"
          ref={stage}
          style={{ "--s": scale, width: PHONE_W * scale, height: PHONE_H * scale } as CSSProperties}
        >
          <div className="phone">
            <div className="phone-screen">
              <div className="phone-bar" aria-hidden="true">
                <span className="num">9:41</span>
                <span className="phone-island" />
                <span className="phone-icons">
                  <i className="sig" />
                  <i className="bat" />
                </span>
              </div>
              <iframe ref={frame} src={assetUrl("/?present=1")} title="Kadro в телефоне" />
              <span className="phone-home" aria-hidden="true" />
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
