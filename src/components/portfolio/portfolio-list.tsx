import Image from "next/image";
import Link from "next/link";

import { projectAssets, projectImage, projectSlugs, shotSize } from "@/config/projects";
import type { Messages } from "@/i18n/messages";

type PortfolioListProps = {
  portfolio: Messages["portfolio"];
  projects: Messages["projects"];
  /** Nível dos títulos de grupo, conforme a hierarquia da página. */
  groupHeading: "h2" | "h3";
};

export function PortfolioList({ portfolio, projects, groupHeading: GroupHeading }: PortfolioListProps) {
  const ItemHeading = GroupHeading === "h2" ? "h3" : "h4";

  return (
    <div className="grid gap-12 lg:grid-cols-3 lg:gap-6">
      {portfolio.groups.map((group, index) => (
        <div key={group.title} className={index === 0 ? "flex flex-col gap-5 lg:col-span-2" : "flex flex-col gap-5"}>
          <GroupHeading className="text-lg font-semibold text-foreground">{group.title}</GroupHeading>
          <ul className={index === 0 ? "grid flex-1 gap-6 sm:grid-cols-2" : "grid flex-1 gap-6"}>
            {projectSlugs
              .filter((slug) => projects[slug].kind === group.kind)
              .map((slug) => {
                const item = projects[slug];
                const [cover] = projectAssets[slug].shots;

                return (
                  <li key={slug} className="relative flex flex-col overflow-hidden rounded-xl border border-border bg-card shadow-card transition-[border-color,transform] duration-250 hover:-translate-y-1 hover:border-cyan">
                    {cover ? <Image src={projectImage(slug, cover)} {...shotSize} alt="" sizes="(min-width: 64rem) 24rem, (min-width: 40rem) 50vw, 100vw" className="aspect-video w-full border-b border-border object-cover object-top" /> : null}
                    <div className="flex flex-1 flex-col gap-2 p-5">
                      <p className="text-sm font-medium text-accent">{item.category}</p>
                      <ItemHeading className="text-xl font-semibold text-foreground">{projectAssets[slug].name}</ItemHeading>
                      <p className="text-sm leading-6 text-muted-foreground">{item.summary}</p>
                      <p className="mt-auto pt-3 text-sm text-foreground">
                        {portfolio.stageLabel}: {item.stage}
                      </p>
                      <Link href={`/portfolio/${slug}`} className="text-sm font-semibold text-accent underline after:absolute after:inset-0">
                        {portfolio.details}
                        <span className="sr-only">: {projectAssets[slug].name}</span>
                      </Link>
                    </div>
                  </li>
                );
              })}
          </ul>
        </div>
      ))}
    </div>
  );
}
