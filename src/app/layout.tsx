import type { Metadata, Viewport } from "next";
import { Sofia_Sans, Sofia_Sans_Condensed } from "next/font/google";
import type { ReactNode } from "react";
import { Sprite } from "@/components/ui/Sprite";
import "@/styles/index.css";

const text = Sofia_Sans({ subsets: ["cyrillic", "latin"], variable: "--font-sofia" });
const display = Sofia_Sans_Condensed({
  subsets: ["cyrillic", "latin"],
  weight: ["700", "800"],
  variable: "--font-sofia-condensed",
});

export const metadata: Metadata = {
  title: { default: "Kadro — студия фото, видео и мини-сериалов", template: "%s — Kadro" },
  description: "Создавайте фото и видео по описанию, меняйте лицо с согласия и собирайте мини-сериалы.",
  applicationName: "Kadro",
  // Пока идёт разработка, в поиске нас быть не должно.
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  interactiveWidget: "resizes-content",
  themeColor: "#1B1917",
  colorScheme: "dark",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ru" className={`${text.variable} ${display.variable}`}>
      <body>
        <Sprite />
        {children}
      </body>
    </html>
  );
}
