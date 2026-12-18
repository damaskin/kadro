"use client";
import Link from "next/link";
import { useState } from "react";
import { api } from "@/lib/api/client";
import { reloadAt } from "@/lib/navigation";
import { AuthForm } from "./AuthForm";

export function RegisterForm() {
  const [created, setCreated] = useState<string | null>(null);
  if (created) {
    return (
      <p className="notice" role="status">
        Аккаунт {created} создан, подтверждать почту не нужно. <Link href="/login">Войти</Link>
      </p>
    );
  }
  return (
    <AuthForm
      fields={["email", "newPassword"]}
      submit="Создать аккаунт"
      busy="Создаём…"
      onSubmit={async ({ email, password }) => {
        const { signedIn } = await api.register(email, password);
        if (!signedIn) return setCreated(email);
        reloadAt("/");
        return true;
      }}
    />
  );
}
