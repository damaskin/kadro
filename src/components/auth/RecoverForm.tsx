"use client";
import { useState } from "react";
import { api } from "@/lib/api/client";
import { AuthForm } from "./AuthForm";

export function RecoverForm() {
  const [sentTo, setSentTo] = useState<string | null>(null);
  if (sentTo) {
    return (
      <p className="notice" role="status">
        Если аккаунт с почтой {sentTo} есть, на неё придёт ссылка для нового пароля. Проверьте и папку «Спам».
      </p>
    );
  }
  return (
    <AuthForm
      fields={["email"]}
      submit="Прислать ссылку"
      busy="Отправляем…"
      onSubmit={async ({ email }) => {
        await api.recover(email);
        setSentTo(email);
      }}
    />
  );
}
