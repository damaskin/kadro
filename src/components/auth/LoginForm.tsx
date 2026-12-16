"use client";
import { api } from "@/lib/api/client";
import { reloadAt } from "@/lib/navigation";
import { AuthForm } from "./AuthForm";

export function LoginForm() {
  return (
    <AuthForm
      fields={["email", "password"]}
      submit="Войти"
      busy="Входим…"
      onSubmit={async ({ email, password }) => {
        await api.signIn(email, password);
        reloadAt("/");
        return true;
      }}
    />
  );
}
