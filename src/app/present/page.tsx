import type { Metadata } from "next";
import { Presenter } from "@/components/present/Presenter";

export const metadata: Metadata = { title: "Показ" };

export default function Page() {
  return <Presenter />;
}
