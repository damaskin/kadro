"use client";
import { useState } from "react";
import { Bolt, Icon } from "@/components/ui/Icon";
import { Modal } from "@/components/ui/Modal";
import { api } from "@/lib/api/client";
import { reloadAt } from "@/lib/navigation";
import { useStudio, type DialogName } from "@/store/studio";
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

function RulesDialog({ onClose }: DialogProps) {
  return (
    <Modal title="Правила загрузки" onClose={onClose}>
      <ul>
        <li className="y">
          <Icon name="image" />
          <span>Фото: JPG, PNG или HEIC, до 10 МБ, от 512 пикселей по короткой стороне.</span>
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
  { credits: "100", price: "199 ₽" },
  { credits: "300", price: "499 ₽" },
  { credits: "1000", price: "1 490 ₽" },
];

function TopupDialog({ onClose }: DialogProps) {
  const live = useStudio((s) => s.live);
  const balance = useStudio((s) => (s.live ? s.account?.credits : s.credits));
  return (
    <Modal title="Пополнить баланс" onClose={onClose}>
      <p className="dim">
        Сейчас на балансе <b className="num">{balance ?? "…"}</b> <Bolt />
        {!live && ". Фото стоит от 2 кредитов, черновик видео — 3."}
      </p>
      <ul className="packs" aria-label="Примерные пакеты">
        {PACKS.map((p) => (
          <li className="pack" key={p.credits}>
            <b>
              {p.credits} <Bolt />
            </b>
            <span>{p.price}</span>
          </li>
        ))}
      </ul>
      <p className="dlg-note">Оплата ещё не подключена. Цены предварительные.</p>
    </Modal>
  );
}

function AccountDialog({ onClose }: DialogProps) {
  const account = useStudio((s) => s.account);
  const [busy, setBusy] = useState(false);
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
        <button type="button" className="btn" onClick={() => void signOut()} disabled={busy}>
          <Icon name="logout" />
          {busy ? "Выходим…" : "Выйти"}
        </button>
      }
    >
      <dl className="facts">
        <dt>Почта</dt>
        <dd>{account?.email ?? "…"}</dd>
        <dt>Баланс</dt>
        <dd className="num">
          {account?.credits ?? "…"} <Bolt />
        </dd>
      </dl>
    </Modal>
  );
}

function MeDialog({ onClose }: DialogProps) {
  return (
    <Modal title="Мой образ" onClose={onClose}>
      <p className="dim">Ваше лицо для замены в кадрах. Загрузить можно только себя.</p>
      <ol>
        <li>
          <span>Сделаете селфи камерой — чужое фото из галереи не подойдёт.</span>
        </li>
        <li>
          <span>Повернёте голову по подсказке, чтобы подтвердить, что это вы.</span>
        </li>
        <li>
          <span>Образ появится в списке. Удалить его можно в любой момент.</span>
        </li>
      </ol>
      <p className="dlg-note">Съёмка ещё не подключена: сейчас в списке нарисованный пример.</p>
    </Modal>
  );
}

function CharacterDialog({ onClose }: DialogProps) {
  return (
    <Modal title="Новый персонаж" onClose={onClose}>
      <p className="dim">Герой, который выглядит одинаково во всех сценах и сериях.</p>
      <ol>
        <li>
          <span>Загрузите 3–5 фото: анфас, профиль, в полный рост.</span>
        </li>
        <li>
          <span>Если это реальный человек, он подтвердит согласие по ссылке со своего телефона.</span>
        </li>
        <li>
          <span>Дайте имя, и персонажа можно звать через @ в любом промпте.</span>
        </li>
      </ol>
      <p className="dlg-note">Создание персонажей ещё не подключено: сейчас в списке нарисованные примеры.</p>
    </Modal>
  );
}
