import type { MetadataRoute } from "next";

import { projectSlugs } from "@/config/projects";
import { siteConfig } from "@/config/site";

const paths = ["/", "/solucoes", "/sobre", "/portfolio", "/contato", "/privacidade", ...projectSlugs.map((slug) => `/portfolio/${slug}`)];

export default function sitemap(): MetadataRoute.Sitemap {
  return paths.map((path) => ({ url: new URL(path, siteConfig.url).toString() }));
}
