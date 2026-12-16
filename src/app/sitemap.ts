import type { MetadataRoute } from "next";
import { SITE } from "@/lib/site";

export const dynamic = "force-static";

const pages = ["", "about/", "support/", "accessibility/", "changelog/", "pricing/", "labs/", "developers/", "impact/", "impact/guidelines/", "impact/apply/for-good/", "impact/apply/grants/", "life/", "privacy/", "terms/", "cookies/"];

export default function sitemap(): MetadataRoute.Sitemap {
  return pages.map((p) => ({ url: `${SITE.url}/${p}`, changeFrequency: p ? "monthly" : "weekly", priority: p ? 0.6 : 1 }));
}
