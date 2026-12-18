"use client";
import { Bolt, Icon, type IconName } from "@/components/ui/Icon";
import { Logo } from "@/components/ui/Logo";
import { isActive } from "@/lib/studio/live";
import { creditCount, useStudio, type Screen } from "@/store/studio";

export function TopBar() {
  const balance = useStudio((s) => s.account?.credits ?? null);
  const problem = useStudio((s) => s.accountProblem);
  const loadAccount = useStudio((s) => s.loadAccount);
  const open = useStudio((s) => s.openDialog);
  return (
    <header className="top">
      <Logo />
      <div className="top-mid">
        <span>Студия</span>
        <span aria-hidden="true">/</span>
        <b>Фото</b>
      </div>
      <div className="bal">
        {problem ? (
          <button type="button" className="bal-retry" onClick={() => void loadAccount()}>
            Баланс не загрузился. Повторить
          </button>
        ) : (
          <span className="bal-n num" aria-live="polite">
            <span className="vh">
              {balance === null ? "Узнаём баланс" : `Баланс: ${creditCount(balance)}`}
            </span>
            <span aria-hidden="true">{balance ?? "…"}</span>
            <Bolt />
          </span>
        )}
      </div>
      <button className="me" type="button" aria-label="Аккаунт" onClick={() => open("account")}>
        <Icon name="user" />
      </button>
    </header>
  );
}

export function ModeRail() {
  return (
    <nav className="rail" aria-label="Разделы">
      <button type="button" aria-pressed="true">
        <Icon name="image" />
        Фото
      </button>
      <a className="rail-lib" href="#library">
        <Icon name="library" />
        Библиотека
      </a>
    </nav>
  );
}

const SCREENS: { screen: Screen; icon: IconName; label: string }[] = [
  { screen: "create", icon: "square-plus", label: "Создать" },
  { screen: "results", icon: "grid", label: "Результаты" },
  { screen: "library", icon: "library", label: "Библиотека" },
];

export function BottomNav() {
  const current = useStudio((s) => s.screen);
  const setScreen = useStudio((s) => s.setScreen);
  const active = useStudio((s) => s.works.filter(isActive).length);
  return (
    <nav className="bnav" aria-label="Разделы">
      {SCREENS.map(({ screen, icon, label }) => (
        <button
          type="button"
          key={screen}
          aria-current={screen === current ? "page" : undefined}
          onClick={() => setScreen(screen)}
        >
          <Icon name={icon} />
          {label}
          {screen === "results" && active > 0 && (
            <span className="bdg num">
              {active}
              <span className="vh"> в работе</span>
            </span>
          )}
        </button>
      ))}
    </nav>
  );
}
