import type { Metadata, Viewport } from "next";
import { Sofia_Sans, Sofia_Sans_Condensed } from "next/font/google";
import type { ReactNode } from "react";
import { Sprite } from "@/components/ui/Sprite";
import { assetUrl } from "@/lib/navigation";
import "@/styles/index.css";

const text = Sofia_Sans({ subsets: ["cyrillic", "latin"], variable: "--font-sofia" });
const display = Sofia_Sans_Condensed({
  subsets: ["cyrillic", "latin"],
  weight: ["700", "800"],
  variable: "--font-sofia-condensed",
});

export const metadata: Metadata = {
  title: { default: "Kadro — студия фото", template: "%s — Kadro" },
  description: "Создавайте фото по описанию.",
  applicationName: "Kadro",
  // Манифест — обычный файл в public: адреса в нём относительные, поэтому он работает и в корне
  // сайта, и под /kadro на GitHub Pages. Файл manifest.ts так не умеет: статической сборке нужен
  // dynamic = "force-static", а с cacheComponents этот флаг роняет dev-сервер.
  manifest: assetUrl("/manifest.webmanifest"),
  // Пока идёт разработка, в поиске нас быть не должно.
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  interactiveWidget: "resizes-content",
  themeColor: "#131215",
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
