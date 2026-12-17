export const siteConfig = {
  name: "ToledoTech",
  slogan: "Soluções Integradas em Tecnologia",
  url: process.env.NEXT_PUBLIC_SITE_URL || "https://www.toledotech.com.br",
  /** Falso em homologação: bloqueia buscadores e mostra os avisos de conteúdo provisório. */
  indexable: process.env.NEXT_PUBLIC_SITE_INDEXABLE === "true",
} as const;

/** Identificação da pessoa jurídica (cartão CNPJ de 18/09/2025, autorizada por Fábio em 17/12/2026). */
export const legalEntity = {
  name: "TOLEDO NEGOCIOS DIGITAIS LTDA",
  cnpj: "30.005.066/0001-35",
  city: "Goiânia (GO)",
  /** Canal oficial para pedidos de privacidade e proteção de dados, confirmado por Fábio. */
  privacyEmail: "toledotech.oficial@gmail.com",
} as const;
