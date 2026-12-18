"use client";
import { useEffect } from "react";
import { Toaster } from "@/components/ui/Toaster";
import { useStudio } from "@/store/studio";
import { BottomNav, ModeRail, TopBar } from "./Chrome";
import { CreatePanel } from "./CreatePanel";
import { Dialogs } from "./Dialogs";
import { Feed } from "./Feed";
import { usePhone } from "./hooks";
import { Library } from "./Library";
import { ParamsSheet } from "./ParamsSheet";
import { Stage } from "./Stage";

let started = false;

/** Студия работает только с API: всё, что здесь видно, пришло с бэкенда. */
export default function Studio() {
  const screen = useStudio((s) => s.screen);
  const phone = usePhone();

  useEffect(() => {
    if (started) return;
    started = true;
    useStudio.getState().start();
  }, []);

  return (
    <div className="studio">
      <div className="app" data-screen={screen}>
        <TopBar />
        <ModeRail />
        <CreatePanel />
        <main className="canvas" id="canvas">
          <Stage />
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
