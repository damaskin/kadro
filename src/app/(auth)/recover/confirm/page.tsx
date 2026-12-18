import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AuthBox } from "@/components/auth/AuthBox";
import { RecoverConfirmForm } from "@/components/auth/RecoverConfirmForm";

export const metadata: Metadata = { title: "Задать новый пароль" };

export default function RecoverConfirmPage() {
  return (
    <AuthBox title="Новый пароль" lead="Придумайте новый пароль для входа в Kadro.">
      <Suspense fallback={<p className="notice">Проверяем ссылку…</p>}>
        <RecoverConfirmForm />
      </Suspense>
      <p className="links">
        <Link href="/login">Вернуться ко входу</Link>
        <Link href="/recover">Запросить ссылку заново</Link>
      </p>
    </AuthBox>
  );
}
