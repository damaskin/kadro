"use client";
import { useEffect } from "react";
import { Toaster } from "@/components/ui/Toaster";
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

export default function Studio({ live }: { live: boolean }) {
  const screen = useStudio((s) => s.screen);
  const mode = useStudio((s) => s.mode);
  const phone = usePhone();

  useEffect(() => {
    if (started) return;
    started = true;
    useStudio.getState().start(live);
  }, [live]);

  return (
    <div className="studio">
      <DemoStrip />
      <div className="app" data-screen={screen}>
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
