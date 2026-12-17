import { siteConfig } from "@/config/site";

/** Só aparece em homologação (site não indexável). */
export function PreviewNotice({ children }: { children: string }) {
  if (siteConfig.indexable) return null;

  return <p className="max-w-2xl rounded-md border border-dashed border-border-strong px-4 py-3 text-sm text-muted-foreground">{children}</p>;
}
