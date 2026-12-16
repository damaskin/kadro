import type { Metadata } from "next";
import Link from "next/link";
import { AuthBox } from "@/components/auth/AuthBox";
import { RecoverForm } from "@/components/auth/RecoverForm";

export const metadata: Metadata = { title: "Новый пароль" };

export default function RecoverPage() {
  return (
    <AuthBox title="Новый пароль" lead="Укажите почту аккаунта, и мы пришлём ссылку.">
      <RecoverForm />
      <p className="links">
        <Link href="/login">Вернуться ко входу</Link>
      </p>
    </AuthBox>
  );
}
