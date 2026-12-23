import type { MetadataRoute } from "next";
import { ROLES } from "@/content/careers";
import { PILLAR_PAGES } from "@/content/pillars";
import { SITE_URL } from "@/content/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const paths = [
    "",
    "/services",
    ...PILLAR_PAGES.map((p) => `/services/${p.slug}`),
    "/gallery",
    "/about",
    "/careers",
    ...ROLES.map((r) => `/careers/${r.slug}`),
    "/contact",
    "/privacy",
  ];
  return paths.map((p) => ({ url: `${SITE_URL}${p}` }));
}
