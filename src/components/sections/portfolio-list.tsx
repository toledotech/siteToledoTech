import { ImageIcon } from "lucide-react";

import type { Messages } from "@/i18n/messages";

type PortfolioListProps = {
  portfolio: Messages["portfolio"];
  /** Nível dos títulos de grupo, conforme a hierarquia da página. */
  groupHeading: "h2" | "h3";
};

export function PortfolioList({ portfolio, groupHeading: GroupHeading }: PortfolioListProps) {
  const ItemHeading = GroupHeading === "h2" ? "h3" : "h4";

  return (
    <div className="grid gap-12 lg:grid-cols-3 lg:gap-6">
      {portfolio.groups.map((group, index) => (
        <div key={group.title} className={index === 0 ? "flex flex-col gap-5 lg:col-span-2" : "flex flex-col gap-5"}>
          <GroupHeading className="text-lg font-semibold text-foreground">{group.title}</GroupHeading>
          <ul className={index === 0 ? "grid flex-1 gap-6 sm:grid-cols-2" : "grid flex-1 gap-6"}>
            {group.items.map((item) => (
              <li key={item.name} className="flex flex-col overflow-hidden rounded-xl border border-border bg-card shadow-card">
                <div className="surface-navy tech-grid flex aspect-video flex-col items-center justify-center gap-2 px-4 text-center">
                  <ImageIcon aria-hidden="true" className="size-6 text-cyan" />
                  <p className="text-xs text-muted-foreground">{portfolio.imagePlaceholder}</p>
                </div>
                <div className="flex flex-1 flex-col gap-2 p-5">
                  <p className="text-sm font-medium text-accent">{item.category}</p>
                  <ItemHeading className="text-xl font-semibold text-foreground">{item.name}</ItemHeading>
                  <p className="text-sm leading-6 text-muted-foreground">{item.description}</p>
                  <p className="mt-auto pt-3 text-sm text-foreground">Estágio: {item.stage}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}
