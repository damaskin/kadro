"use client";
import { useEffect } from "react";
import { Toaster } from "@/components/ui/Toaster";
import { browserMock } from "@/lib/api/browser-mock";
import { api } from "@/lib/api/client";
import { IS_STATIC } from "@/lib/navigation";
import { useStudio } from "@/store/studio";
import { BottomNav, DemoStrip, ModeRail, TopBar } from "./Chrome";
import { CreatePanel } from "./CreatePanel";
import { Dialogs } from "./Dialogs";
import { Feed } from "./Feed";
import { usePhone } from "./hooks";
import { Library } from "./Library";
import { ParamsSheet } from "./ParamsSheet";
import { Stage } from "./Stage";
import { Storyboard } from "./Storyboard";

let started = false;

/** Студия открыта внутри страницы показа /present. */
const presenting = () =>
  typeof window !== "undefined" &&
  window.parent !== window &&
  new URLSearchParams(window.location.search).has("present");

const tellPresenter = (message: Record<string, unknown>) =>
  window.parent.postMessage({ source: "kadro", ...message }, window.location.origin);

/** Шаги показа: создание → готовый результат → библиотека. */
function showStep(step: number) {
  const s = useStudio.getState();
  if (step === 1) {
    if (s.mode !== "photo") s.setMode("photo");
    s.setScreen("create");
  } else if (step === 2) {
    const done = s.works.filter((w) => w.status === "done" && w.mode === "photo");
    const pick = done.find((w) => w.batch) ?? done[0] ?? s.works.find((w) => w.status === "done");
    if (pick) s.openResult(pick.id);
    else {
      s.setResultView("list");
      s.setScreen("results");
    }
  } else if (step === 3) {
    s.setFilter("all");
    s.setScreen("library");
  }
}

export default function Studio() {
  const screen = useStudio((s) => s.screen);
  const view = useStudio((s) => s.resultView);
  const mode = useStudio((s) => s.mode);
  const phone = usePhone();

  useEffect(() => {
    if (started) return;
    started = true;
    const begin = (live: boolean) => {
      useStudio.getState().start(live);
      if (presenting()) tellPresenter({ type: "ready" });
    };
    if (IS_STATIC) {
      begin(browserMock.hasSession());
      return;
    }
    // В серверном режиме проверяем, есть ли активная HttpOnly-сессия.
    api
      .account()
      .then(() => begin(true))
      .catch(() => begin(false));
  }, []);

  useEffect(() => {
    if (!presenting()) return;
    document.documentElement.dataset.present = "";
    const onMessage = (e: MessageEvent) => {
      if (e.origin !== window.location.origin || e.source !== window.parent) return;
      const data = e.data as { source?: string; type?: string; step?: number };
      if (data?.source === "kadro-present" && data.type === "step" && typeof data.step === "number") {
        showStep(data.step);
      }
    };
    // Стрелки и F работают и тогда, когда фокус внутри телефона.
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      if (el?.closest("input, textarea, select, [contenteditable]")) return;
      if (e.key === "ArrowRight" || e.key === "ArrowLeft" || e.code === "KeyF") {
        tellPresenter({ type: "key", key: e.code === "KeyF" ? "f" : e.key });
      }
    };
    window.addEventListener("message", onMessage);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("message", onMessage);
      window.removeEventListener("keydown", onKey);
    };
  }, []);

  return (
    <div className="studio">
      <DemoStrip />
      <div className="app" data-screen={screen} data-view={view}>
        <TopBar />
        <ModeRail />
        <CreatePanel />
        <main className="canvas" id="canvas">
          <Stage />
          {mode === "series" && !phone && (
            <div className="sb-desk">
              <Storyboard />
            </div>
          )}
          <Feed />
          <Library />
        </main>
      </div>
      <BottomNav />
      {phone && <ParamsSheet />}
      <Dialogs />
      <Toaster />
    </div>
  );
}
