"use client";
import { useState } from "react";
import { Bolt, Icon } from "@/components/ui/Icon";
import { Modal } from "@/components/ui/Modal";
import { api } from "@/lib/api/client";
import { reloadAt } from "@/lib/navigation";
import { useStudio } from "@/store/studio";
import { toast } from "@/store/toast";
import { ApiSaid } from "./ProblemNote";

export function Dialogs() {
  const dialog = useStudio((s) => s.dialog);
  const close = useStudio((s) => s.closeDialog);
  if (dialog !== "account") return null;
  return <AccountDialog onClose={close} />;
}

/** Что API знает об аккаунте: почта, баланс, цена фото. */
function AccountDialog({ onClose }: { onClose: () => void }) {
  const account = useStudio((s) => s.account);
  const problem = useStudio((s) => s.accountProblem);
  const [busy, setBusy] = useState(false);
  const signOut = async () => {
    setBusy(true);
    try {
      await api.signOut();
      reloadAt("/login");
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
      {problem ? (
        <p className="dim">
          {problem.message}
          <ApiSaid problem={problem} />
        </p>
      ) : (
        <dl className="facts">
          <dt>Почта</dt>
          <dd>{account?.email ?? "…"}</dd>
          <dt>Баланс</dt>
          <dd className="num">
            {account?.credits ?? "…"} <Bolt />
          </dd>
          <dt>Цена фото</dt>
          <dd className="num">
            {account ? (
              account.photoPrice === null ? (
                "API не отдал цену"
              ) : (
                <>
                  {account.photoPrice} <Bolt />
                </>
              )
            ) : (
              "…"
            )}
          </dd>
        </dl>
      )}
    </Modal>
  );
}
