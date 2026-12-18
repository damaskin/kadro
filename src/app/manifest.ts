import type { MetadataRoute } from "next";
import { assetUrl } from "@/lib/navigation";

export const dynamic = "force-static";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Kadro",
    short_name: "Kadro",
    description: "Студия фото, видео, замены лица и мини-сериалов",
    lang: "ru",
    start_url: assetUrl("/"),
    display: "standalone",
    background_color: "#1B1917",
    theme_color: "#1B1917",
    icons: [{ src: assetUrl("/icon.svg"), sizes: "any", type: "image/svg+xml" }],
  };
}
