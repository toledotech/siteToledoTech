import type { Metadata } from "next";

import { siteConfig } from "@/config/site";

export function pageMetadata(path: string, title: string, description: string): Metadata {
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: { type: "website", locale: "pt_BR", siteName: siteConfig.name, url: path, title, description },
  };
}
