import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ActivateForm } from "@/components/auth/ActivateForm";
import { AuthBox } from "@/components/auth/AuthBox";

export const metadata: Metadata = { title: "Подтверждение почты" };

export default function ActivatePage() {
  return (
    <AuthBox title="Подтверждение" lead="Проверяем ссылку активации аккаунта.">
      <Suspense fallback={<p className="notice">Проверяем ссылку…</p>}>
        <ActivateForm />
      </Suspense>
      <p className="links">
        <Link href="/login">Войти</Link>
      </p>
    </AuthBox>
  );
}
