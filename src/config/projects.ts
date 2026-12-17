// Sem imports: também é usado pelo `node --test`.
export const projectSlugs = ["docvelium", "tgestchurch", "toledo-terraplanagem"] as const;
export type ProjectSlug = (typeof projectSlugs)[number];

type ProjectAssets = {
  /** Nome próprio, usado na mensagem do diagnóstico. */
  name: string;
  logo: { width: number; height: number };
  /** Capturas em `public/portfolio/<slug>/<id>.webp`, todas em 1200x750. */
  shots: readonly string[];
};

export const projectAssets: Record<ProjectSlug, ProjectAssets> = {
  docvelium: { name: "DOCVELIUM", logo: { width: 600, height: 137 }, shots: ["painel", "processos", "clientes"] },
  tgestchurch: { name: "TGestChurch", logo: { width: 600, height: 250 }, shots: ["painel", "membros", "eventos"] },
  "toledo-terraplanagem": { name: "Toledo Terraplanagem", logo: { width: 500, height: 330 }, shots: ["inicio", "servicos"] },
};

export const shotSize = { width: 1200, height: 750 } as const;

export function isProjectSlug(value: string | null | undefined): value is ProjectSlug {
  return projectSlugs.some((slug) => slug === value);
}

export const projectImage = (slug: ProjectSlug, file: string) => `/portfolio/${slug}/${file}.webp`;
