import type { ReactNode } from "react";
import { Logo } from "@/components/ui/Logo";
import { Corners } from "@/components/ui/Corners";

export function AuthBox(props: { title: string; lead?: ReactNode; children: ReactNode }) {
  return (
    <main className="auth">
      <div className="auth-box">
        <Corners />
        <Logo />
        <h1>{props.title}</h1>
        {props.lead && <p className="lead">{props.lead}</p>}
        {props.children}
      </div>
    </main>
  );
}
