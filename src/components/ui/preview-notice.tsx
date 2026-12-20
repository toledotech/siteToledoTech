import { siteConfig } from "@/config/site";

/** Aparece enquanto os avisos de homologação estiverem ativos. Não depende de o site ser indexável. */
export function PreviewNotice({ children }: { children: string }) {
  if (!siteConfig.showHomologationNotice) return null;

  return <p className="max-w-2xl rounded-md border border-dashed border-border-strong px-4 py-3 text-sm text-muted-foreground">{children}</p>;
}
