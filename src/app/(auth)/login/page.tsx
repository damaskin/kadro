import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AuthBox } from "@/components/auth/AuthBox";
import { ExpiredNotice } from "@/components/auth/ExpiredNotice";
import { LoginForm } from "@/components/auth/LoginForm";

export const metadata: Metadata = { title: "Вход" };

export default function LoginPage() {
  return (
    <AuthBox
      title="Вход"
      lead="Войдите, чтобы сохранять заказы, референсы и баланс — или сразу нажмите «Войти в демо-аккаунт»."
    >
      <Suspense>
        <ExpiredNotice />
      </Suspense>
      <LoginForm />
      <p className="links">
        <Link href="/register">Создать аккаунт</Link>
        <Link href="/recover">Забыли пароль?</Link>
      </p>
    </AuthBox>
  );
}
