export const siteConfig = {
  name: "ToledoTech",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "https://toledotech.com.br",
  locales: ["pt-BR", "en"] as const,
} as const;
