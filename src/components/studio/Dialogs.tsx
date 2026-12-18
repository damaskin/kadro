"use client";
import { useRef, useState, type FormEvent } from "react";
import { Avatar } from "@/components/ui/Avatar";
import { Bolt, Icon } from "@/components/ui/Icon";
import { Modal } from "@/components/ui/Modal";
import { api } from "@/lib/api/client";
import type { ApiProblem } from "@/lib/api/contract";
import { reloadAt } from "@/lib/navigation";
import { problemOf, useStudio, type DialogName } from "@/store/studio";
import { toast } from "@/store/toast";

export function Dialogs() {
  const dialog = useStudio((s) => s.dialog);
  const close = useStudio((s) => s.closeDialog);
  if (!dialog) return null;
  const Content = CONTENT[dialog];
  return <Content key={dialog} onClose={close} />;
}

type DialogProps = { onClose: () => void };

const CONTENT: Record<DialogName, (props: DialogProps) => React.ReactNode> = {
  rules: RulesDialog,
  topup: TopupDialog,
  account: AccountDialog,
  me: MeDialog,
  character: CharacterDialog,
};

function readAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("read failed"));
    reader.readAsDataURL(file);
  });
}

function RulesDialog({ onClose }: DialogProps) {
  return (
    <Modal title="Правила загрузки" onClose={onClose}>
      <ul>
        <li className="y">
          <Icon name="image" />
          <span>Фото: JPG, PNG или WebP, до 10 МБ, от 512 пикселей по короткой стороне.</span>
        </li>
        <li className="y">
          <Icon name="video" />
          <span>Видео: MP4 или MOV, до 50 МБ и до 30 секунд.</span>
        </li>
        <li className="y">
          <Icon name="shield" />
          <span>Лица — только ваше из «Мой образ» или персонажей, которые дали согласие.</span>
        </li>
        <li>
          <Icon name="ban" />
          <span>Нельзя: чужие лица без согласия, публичные люди, дети, откровенные и интимные сцены.</span>
        </li>
        <li>
          <Icon name="info" />
          <span>
            Результаты с заменой лица получают метку «Создано ИИ». Если работа не прошла модерацию, кредиты
            вернутся автоматически.
          </span>
        </li>
      </ul>
    </Modal>
  );
}

const PACKS = [
  { amount: 100, credits: "100", price: "199 ₽", tag: "Старт" },
  { amount: 300, credits: "300", price: "499 ₽", tag: "Популярный" },
  { amount: 1000, credits: "1000", price: "1 490 ₽", tag: "Студия" },
];

function TopupDialog({ onClose }: DialogProps) {
  const balance = useStudio((s) => (s.live ? s.account?.credits : s.credits));
  const topup = useStudio((s) => s.topup);
  const [busy, setBusy] = useState<number | null>(null);

  const buy = async (amount: number) => {
    if (busy !== null) return;
    setBusy(amount);
    try {
      await topup(amount);
      onClose();
    } finally {
      setBusy(null);
    }
  };

  return (
    <Modal title="Пополнить баланс" onClose={onClose}>
      <p className="dim">
        Сейчас на балансе <b className="num">{balance ?? "…"}</b> <Bolt />. Фото стоит от 2 кредитов, черновик
        видео — 3.
      </p>
      <ul className="packs" aria-label="Пакеты кредитов">
        {PACKS.map((p) => (
          <li key={p.amount}>
            <button
              type="button"
              className="pack pack-btn"
              disabled={busy !== null}
              onClick={() => void buy(p.amount)}
            >
              <small className="pack-tag">{p.tag}</small>
              <b>
                +{p.credits} <Bolt />
              </b>
              <span>{busy === p.amount ? "Начисляем…" : p.price}</span>
            </button>
          </li>
        ))}
      </ul>
      <p className="dlg-note">Демо-биллинг: нажмите на пакет, чтобы мгновенно начислить кредиты.</p>
    </Modal>
  );
}

function AccountDialog({ onClose }: DialogProps) {
  const account = useStudio((s) => s.account);
  const openDialog = useStudio((s) => s.openDialog);
  const [busy, setBusy] = useState(false);
  const [showPass, setShowPass] = useState(false);
  const signOut = async () => {
    setBusy(true);
    try {
      await api.signOut();
      reloadAt("/");
    } catch {
      setBusy(false);
      toast("Не получилось выйти. Проверьте связь и попробуйте ещё раз.");
    }
  };
  return (
    <Modal
      title="Аккаунт"
      onClose={onClose}
      footer={
        <>
          <button type="button" className="btn" onClick={() => openDialog("topup")}>
            <Icon name="plus" />
            Пополнить
          </button>
          <button type="button" className="btn" onClick={() => setShowPass((v) => !v)}>
            {showPass ? "Скрыть пароль" : "Сменить пароль"}
          </button>
          <button type="button" className="btn" onClick={() => void signOut()} disabled={busy}>
            <Icon name="logout" />
            {busy ? "Выходим…" : "Выйти"}
          </button>
        </>
      }
    >
      <dl className="facts">
        {account?.username && (
          <>
            <dt>Имя</dt>
            <dd>{account.username}</dd>
          </>
        )}
        <dt>Почта</dt>
        <dd>{account?.email ?? "…"}</dd>
        {account && account.emailVerified !== null && (
          <>
            <dt>Статус почты</dt>
            <dd>{account.emailVerified ? "Подтверждена" : "Не подтверждена"}</dd>
          </>
        )}
        <dt>Баланс</dt>
        <dd className="num">
          {account?.credits ?? "…"} <Bolt />
        </dd>
        {account && account.frozenCredits > 0 && (
          <>
            <dt>В работе</dt>
            <dd className="num">
              {account.frozenCredits} <Bolt />
            </dd>
          </>
        )}
      </dl>
      {showPass && <PasswordForm onDone={() => setShowPass(false)} />}
    </Modal>
  );
}

function PasswordForm({ onDone }: { onDone: () => void }) {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<ApiProblem | null>(null);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (saving) return;
    setError(null);
    if (!currentPassword) {
      setError({ code: "validation", message: "Введите текущий пароль." });
      return;
    }
    if (newPassword.length < 8) {
      setError({ code: "validation", message: "Новый пароль — не короче 8 символов." });
      return;
    }
    setSaving(true);
    try {
      await api.changePassword(currentPassword, newPassword);
      toast("Пароль обновлён");
      onDone();
    } catch (err) {
      setError(problemOf(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <form className="dlg-form" onSubmit={(e) => void submit(e)} noValidate>
      <div className="field">
        <label htmlFor="cur-pass">Текущий пароль</label>
        <input
          id="cur-pass"
          type="password"
          autoComplete="current-password"
          value={currentPassword}
          onChange={(e) => setCurrentPassword(e.target.value)}
        />
      </div>
      <div className="field">
        <label htmlFor="new-pass">Новый пароль</label>
        <input
          id="new-pass"
          type="password"
          autoComplete="new-password"
          value={newPassword}
          onChange={(e) => setNewPassword(e.target.value)}
        />
      </div>
      {error && (
        <p className="form-err" role="alert">
          {error.message}
        </p>
      )}
      <button type="submit" className="btn pri" disabled={saving}>
        {saving ? "Сохраняем…" : "Сохранить пароль"}
      </button>
    </form>
  );
}

function MeDialog({ onClose }: DialogProps) {
  const me = useStudio((s) => s.people.find((p) => p.key === "я"));
  const updateMyLook = useStudio((s) => s.updateMyLook);
  const inputRef = useRef<HTMLInputElement>(null);

  const onFile = async (file: File) => {
    if (!file.type.startsWith("image/")) {
      toast("Выберите изображение (JPG, PNG или WebP).");
      return;
    }
    try {
      const dataUrl = await readAsDataUrl(file);
      updateMyLook(dataUrl);
      onClose();
    } catch {
      toast("Не удалось прочитать файл.");
    }
  };

  return (
    <Modal
      title="Мой образ"
      onClose={onClose}
      footer={
        <>
          {me?.photo && (
            <button
              type="button"
              className="btn"
              onClick={() => {
                updateMyLook(null);
                onClose();
              }}
            >
              Сбросить
            </button>
          )}
          <button type="button" className="btn pri" onClick={() => inputRef.current?.click()}>
            <Icon name="camera" />
            Загрузить фото
          </button>
        </>
      }
    >
      <input
        ref={inputRef}
        type="file"
        className="vh"
        accept="image/*"
        onChange={(e) => {
          const f = e.target.files?.[0];
          e.target.value = "";
          if (f) void onFile(f);
        }}
      />
      <div className="dlg-preview">
        <Avatar kind="me" photo={me?.photo} />
        <div>
          <b>{me?.name ?? "Мой образ"}</b>
          <p className="dim">{me?.note ?? "селфи подтверждено"}</p>
        </div>
      </div>
      <p className="dim">
        Используется в замене лица и по тегу <b>@я</b> в промптах. Загрузите свой портрет — он сразу появится
        в студии.
      </p>
    </Modal>
  );
}

function CharacterDialog({ onClose }: DialogProps) {
  const addCharacter = useStudio((s) => s.addCharacter);
  const [name, setName] = useState("");
  const [handle, setHandle] = useState("");
  const [consent, setConsent] = useState(true);
  const [photo, setPhoto] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const onFile = async (file: File) => {
    if (!file.type.startsWith("image/")) {
      toast("Выберите изображение (JPG, PNG или WebP).");
      return;
    }
    try {
      setPhoto(await readAsDataUrl(file));
    } catch {
      toast("Не удалось прочитать файл.");
    }
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim();
    const fallbackKey = cleanName
      .toLowerCase()
      .split(/\s+/)[0]
      ?.replace(/[^\p{L}\d_-]+/gu, "");
    const cleanKey = (handle.trim() || fallbackKey || "").replace(/^@+/, "").toLowerCase();
    if (!cleanName) {
      setError("Введите имя персонажа.");
      return;
    }
    if (!cleanKey || !/^[\p{L}\d_-]+$/u.test(cleanKey)) {
      setError("Тег @ может содержать только буквы, цифры, «-» и «_».");
      return;
    }
    addCharacter({ name: cleanName, key: cleanKey, consent, photo });
    onClose();
  };

  return (
    <Modal title="Новый персонаж" onClose={onClose}>
      <p className="dim">Герой сохраняет внешность во всех кадрах и сериях. Вызывается через @ в промпте.</p>
      <form className="dlg-form" onSubmit={submit} noValidate>
        <div className="dlg-preview">
          <Avatar kind="custom" photo={photo} />
          <input
            ref={inputRef}
            type="file"
            className="vh"
            accept="image/*"
            onChange={(e) => {
              const f = e.target.files?.[0];
              e.target.value = "";
              if (f) void onFile(f);
            }}
          />
          <button type="button" className="btn" onClick={() => inputRef.current?.click()}>
            <Icon name="upload" />
            {photo ? "Заменить фото" : "Добавить фото"}
          </button>
        </div>
        <div className="field">
          <label htmlFor="char-name">Имя персонажа</label>
          <input
            id="char-name"
            type="text"
            placeholder="Например: Дизайнер Маша"
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              setError(null);
            }}
          />
        </div>
        <div className="field">
          <label htmlFor="char-key">Тег для промпта (@)</label>
          <input
            id="char-key"
            type="text"
            placeholder="маша"
            value={handle}
            onChange={(e) => {
              setHandle(e.target.value);
              setError(null);
            }}
          />
        </div>
        <label className="switch">
          <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
          <span>Согласие на замену лица подтверждено</span>
        </label>
        {error && (
          <p className="form-err" role="alert">
            {error}
          </p>
        )}
        <button type="submit" className="btn pri">
          <Icon name="plus" />
          Создать персонажа
        </button>
      </form>
    </Modal>
  );
}
