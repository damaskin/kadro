import type { Metadata } from "next";
import Link from "next/link";
import { AuthBox } from "@/components/auth/AuthBox";

export const metadata: Metadata = { title: "Страница не найдена" };

export default function NotFound() {
  return (
    <AuthBox title="Такой страницы нет" lead="Ссылка устарела или в ней опечатка.">
      <p className="links">
        <Link href="/">В студию</Link>
      </p>
    </AuthBox>
  );
}
