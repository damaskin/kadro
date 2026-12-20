"use client";
import Link from "next/link";
import { Avatar } from "@/components/ui/Avatar";
import { Bolt, Icon, type IconName } from "@/components/ui/Icon";
import { Logo } from "@/components/ui/Logo";
import { MODE_LIST, MODES } from "@/lib/studio/modes";
import { creditCount, isActive, useStudio, type Screen } from "@/store/studio";

export function TopBar() {
  const mode = useStudio((s) => s.mode);
  const live = useStudio((s) => s.live);
  const balance = useStudio((s) => (s.live ? (s.account?.credits ?? null) : s.credits));
  const failed = useStudio((s) => s.accountState === "error");
  const mePhoto = useStudio((s) => s.people.find((p) => p.key === "я")?.photo);
  const loadAccount = useStudio((s) => s.loadAccount);
  const open = useStudio((s) => s.openDialog);
  return (
    <header className="top">
      <Logo />
      <div className="top-mid">
        <span>Студия</span>
        <span aria-hidden="true">/</span>
        <b>{MODES[mode].label}</b>
      </div>
      <div className="bal">
        {failed ? (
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
        <button type="button" aria-label="Пополнить баланс" onClick={() => open("topup")}>
          <Icon name="plus" className="m-only" />
          <span className="lbl">Пополнить</span>
        </button>
      </div>
      {live ? (
        <button className="me" type="button" aria-label="Аккаунт" onClick={() => open("account")}>
          <Icon name="user" />
        </button>
      ) : (
        <button className="me" type="button" aria-label="Мой образ" onClick={() => open("me")}>
          <Avatar kind="me" photo={mePhoto} />
        </button>
      )}
    </header>
  );
}

/** Гость видит, что студия работает на демо-сервисах, и может войти в аккаунт. */
export function DemoStrip() {
  const live = useStudio((s) => s.live);
  if (live) return null;
  return (
    <div className="strip">
      <span>
        <b>Демо-данные.</b> Войдите, чтобы сохранять работы
      </span>
      <Link className="go" href="/login">
        Войти
      </Link>
    </div>
  );
}

export function ModeRail() {
  const mode = useStudio((s) => s.mode);
  const setMode = useStudio((s) => s.setMode);
  return (
    <nav className="rail" aria-label="Режимы">
      {MODE_LIST.map((m) => (
        <button type="button" key={m} aria-pressed={m === mode} onClick={() => setMode(m)}>
          <Icon name={MODES[m].icon} />
          {MODES[m].label}
        </button>
      ))}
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
  const setResultView = useStudio((s) => s.setResultView);
  const active = useStudio((s) => s.works.filter(isActive).length + s.reshoots.length);
  return (
    <nav className="bnav" aria-label="Разделы">
      {SCREENS.map(({ screen, icon, label }) => (
        <button
          type="button"
          key={screen}
          aria-current={screen === current ? "page" : undefined}
          onClick={() => {
            // «Результаты» всегда открываются лентой; работа — по нажатию на карточку.
            if (screen === "results") setResultView("list");
            setScreen(screen);
          }}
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
