import type { MetadataRoute } from "next";

/** Only public pages. Agency pages (/p/...) are kept out of search on purpose. */
export default function sitemap(): MetadataRoute.Sitemap {
  return [{ url: "https://ai.edualist.com/" }];
}
