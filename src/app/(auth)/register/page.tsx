import type { Metadata } from "next";
import Link from "next/link";
import { AuthBox } from "@/components/auth/AuthBox";
import { RegisterForm } from "@/components/auth/RegisterForm";

export const metadata: Metadata = { title: "Регистрация" };

export default function RegisterPage() {
  return (
    <AuthBox title="Регистрация" lead="Нужны только почта и пароль.">
      <RegisterForm />
      <p className="links">
        <Link href="/login">Уже есть аккаунт</Link>
      </p>
    </AuthBox>
  );
}
