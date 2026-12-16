import { Logo } from "@/components/ui/Logo";

export function StudioSkeleton() {
  return (
    <div className="studio" aria-busy="true">
      <div className="app" data-screen="create">
        <header className="top">
          <Logo />
        </header>
        <div className="rail" />
        <section className="panel">
          <div className="panel-scroll">
            <div className="mode-head">
              <h1>Фото</h1>
              <p>Открываем студию…</p>
            </div>
          </div>
        </section>
        <main className="canvas" />
      </div>
    </div>
  );
}
