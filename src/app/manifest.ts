import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Kadro",
    short_name: "Kadro",
    description: "Студия фото, видео и мини-сериалов",
    lang: "ru",
    start_url: "/",
    display: "standalone",
    background_color: "#1B1917",
    theme_color: "#1B1917",
    icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml" }],
  };
}
