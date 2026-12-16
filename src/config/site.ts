export const siteConfig = {
  name: "ToledoTech",
  slogan: "Soluções Integradas em Tecnologia",
  url: process.env.NEXT_PUBLIC_SITE_URL || "https://www.toledotech.com.br",
  /** Falso em homologação: bloqueia buscadores e mostra os avisos de conteúdo provisório. */
  indexable: process.env.NEXT_PUBLIC_SITE_INDEXABLE === "true",
} as const;
