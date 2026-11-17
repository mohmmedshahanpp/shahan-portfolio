import type { MetadataRoute } from "next";
import { site } from "@/lib/content";

/** A single-page site: one URL, with its preview image for image search. */
export default function sitemap(): MetadataRoute.Sitemap {
  return [
    {
      url: `${site.url}/`,
      changeFrequency: "monthly",
      priority: 1,
      images: [`${site.url}/opengraph-image`],
    },
  ];
}
