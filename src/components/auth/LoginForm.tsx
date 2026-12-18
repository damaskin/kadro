"use client";
import { useState } from "react";
import { api } from "@/lib/api/client";
import { reloadAt } from "@/lib/navigation";
import { toast } from "@/store/toast";
import { AuthForm } from "./AuthForm";

export function LoginForm() {
  const [demoBusy, setDemoBusy] = useState(false);

  const enterDemo = async () => {
    if (demoBusy) return;
    setDemoBusy(true);
    try {
      await api.signIn("demo@kadro.test", "kadro-demo-1");
      reloadAt("/");
    } catch {
      setDemoBusy(false);
      toast("Не получилось войти в демо-аккаунт.");
    }
  };

  return (
    <>
      <AuthForm
        fields={["email", "password"]}
        submit="Войти"
        busy="Входим…"
        onSubmit={async ({ email, password }) => {
          await api.signIn(email, password);
          reloadAt("/");
          return true;
        }}
      />
      <button type="button" className="btn demo-enter" disabled={demoBusy} onClick={() => void enterDemo()}>
        {demoBusy ? "Входим в демо…" : "Войти в демо-аккаунт (demo@kadro.test)"}
      </button>
    </>
  );
}
