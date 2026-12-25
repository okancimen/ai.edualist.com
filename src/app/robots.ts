import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    // Agency pages (/p/...) are not listed here: Google must be able to read their "noindex" tag
    rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/api/"] },
    sitemap: "https://ai.edualist.com/sitemap.xml",
  };
}
