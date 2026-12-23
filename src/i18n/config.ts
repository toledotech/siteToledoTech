// Sem imports: também é executado pelo `node --test`.
export const locales = ["pt-BR", "en"] as const;

export type Locale = (typeof locales)[number];

export const defaultLocale = "pt-BR" satisfies Locale;

/** Só entram aqui idiomas com todo o conteúdo traduzido. */
export const publishedLocales = [defaultLocale] as const;

export type PublishedLocale = (typeof publishedLocales)[number];

export function isPublishedLocale(value: string): value is PublishedLocale {
  return publishedLocales.some((locale) => locale === value);
}
