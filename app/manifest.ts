import type { MetadataRoute } from "next";
import { site } from "@/lib/content";

/** Install metadata; also gives mobile browsers the dark theme colour. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: site.seoTitle,
    short_name: site.name.split(" ")[0],
    description: site.seoDescription,
    start_url: "/",
    display: "standalone",
    background_color: "#09090b",
    theme_color: "#09090b",
    icons: [
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml" },
      { src: "/apple-icon", sizes: "180x180", type: "image/png" },
    ],
  };
}
