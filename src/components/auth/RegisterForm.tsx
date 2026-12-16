"use client";
import { useState } from "react";
import { api } from "@/lib/api/client";
import { AuthForm } from "./AuthForm";

export function RegisterForm() {
  const [sentTo, setSentTo] = useState<string | null>(null);
  if (sentTo) {
    return (
      <p className="notice" role="status">
        Аккаунт создан. Мы отправили письмо на {sentTo}: откройте ссылку из него, чтобы подтвердить почту, и
        войдите.
      </p>
    );
  }
  return (
    <AuthForm
      fields={["email", "newPassword"]}
      submit="Создать аккаунт"
      busy="Создаём…"
      onSubmit={async ({ email, password }) => {
        await api.register(email, password);
        setSentTo(email);
      }}
    />
  );
}
