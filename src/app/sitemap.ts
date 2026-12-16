import type { MetadataRoute } from "next";

import { siteConfig } from "@/config/site";

const paths = ["/", "/solucoes", "/sobre", "/portfolio", "/contato", "/privacidade"];

export default function sitemap(): MetadataRoute.Sitemap {
  return paths.map((path) => ({ url: new URL(path, siteConfig.url).toString() }));
}
