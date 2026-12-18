import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AuthBox } from "@/components/auth/AuthBox";
import { LoginForm } from "@/components/auth/LoginForm";

export const metadata: Metadata = { title: "Вход" };

type Query = Promise<Record<string, string | string[] | undefined>>;

export default function LoginPage({ searchParams }: { searchParams: Query }) {
  return (
    <AuthBox title="Вход" lead="Войдите аккаунтом бэкенда: студия берёт баланс и заказы из его API.">
      <Suspense>
        <Expired query={searchParams} />
      </Suspense>
      <LoginForm />
      <p className="links">
        <Link href="/register">Создать аккаунт</Link>
        <Link href="/recover">Забыли пароль?</Link>
      </p>
    </AuthBox>
  );
}

async function Expired({ query }: { query: Query }) {
  if (!(await query).expired) return null;
  return (
    <p className="notice" role="status">
      Вы давно не заходили, вход закончился. Черновик промпта сохранён.
    </p>
  );
}
