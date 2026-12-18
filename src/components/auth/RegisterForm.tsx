"use client";
import Link from "next/link";
import { useState } from "react";
import { api } from "@/lib/api/client";
import { AuthForm } from "./AuthForm";

export function RegisterForm() {
  const [created, setCreated] = useState<{ email: string; confirmEmail: boolean } | null>(null);
  if (created?.confirmEmail) {
    return (
      <p className="notice" role="status">
        Аккаунт создан. Мы отправили письмо на {created.email}: откройте ссылку из него, чтобы подтвердить
        почту, и войдите.
      </p>
    );
  }
  if (created) {
    return (
      <p className="notice" role="status">
        Аккаунт {created.email} создан. В демо-версии письма не отправляются, подтверждать почту не нужно.{" "}
        <Link href="/login">Войти</Link>
      </p>
    );
  }
  return (
    <AuthForm
      fields={["email", "newPassword"]}
      submit="Создать аккаунт"
      busy="Создаём…"
      onSubmit={async ({ email, password }) => {
        const { confirmEmail } = await api.register(email, password);
        setCreated({ email, confirmEmail });
      }}
    />
  );
}
