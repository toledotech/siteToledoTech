// Sem alias "@/": também é executado pelo `node --test`.
import { isProjectSlug } from "../config/projects.ts";
import { defaultLocale, locales } from "../i18n/config.ts";

export type RouteDecision =
  | { type: "rewrite"; pathname: string }
  | { type: "redirect"; pathname: string; permanent: boolean };

/** O idioma padrão usa URLs sem prefixo; o segmento `[locale]` é interno. */
export function resolveRoute(pathname: string): RouteDecision {
  const [, first = "", ...rest] = pathname.split("/");

  if (locales.some((locale) => locale === first)) {
    // Barras repetidas virariam uma URL relativa a outro host.
    const target = `/${rest.filter(Boolean).join("/")}`;

    return { type: "redirect", pathname: target, permanent: first === defaultLocale };
  }

  // Projeto inexistente vai para uma rota sem correspondência: responde 404 de verdade, e não 200.
  const [project] = rest;
  if (first === "portfolio" && project && !isProjectSlug(project)) {
    return { type: "rewrite", pathname: `/${defaultLocale}/nao-encontrado${pathname}` };
  }

  return { type: "rewrite", pathname: pathname === "/" ? `/${defaultLocale}` : `/${defaultLocale}${pathname}` };
}
