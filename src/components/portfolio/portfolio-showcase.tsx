import Image from "next/image";
import Link from "next/link";

import { projectAssets, projectImage, projectSlugs, shotSize, type ProjectSlug } from "@/config/projects";
import type { Messages } from "@/i18n/messages";
import { cn } from "@/lib/utils";

type ShowcaseProps = {
  portfolio: Messages["portfolio"];
  projects: Messages["projects"];
};

/** Vitrine da Home: um palco por projeto, montado só com as capturas e os logos reais. */
export function PortfolioShowcase({ portfolio, projects }: ShowcaseProps) {
  return (
    <div className="flex flex-col gap-20">
      {portfolio.groups.map((group) => (
        <div key={group.title} className="flex flex-col gap-10">
          <h3 className="flex items-center gap-4 text-lg font-semibold text-foreground after:h-px after:flex-1 after:bg-border">{group.title}</h3>
          <ul className="flex flex-col gap-20 lg:gap-28">
            {projectSlugs
              .filter((slug) => projects[slug].kind === group.kind)
              .map((slug) => (
                <Stage key={slug} slug={slug} item={projects[slug]} portfolio={portfolio} mirrored={projectSlugs.indexOf(slug) % 2 === 1} />
              ))}
          </ul>
        </div>
      ))}
    </div>
  );
}

type StageProps = {
  slug: ProjectSlug;
  item: Messages["projects"][ProjectSlug];
  portfolio: Messages["portfolio"];
  mirrored: boolean;
};

function Stage({ slug, item, portfolio, mirrored }: StageProps) {
  const { name, logo, shots } = projectAssets[slug];
  const [front, back] = shots;

  return (
    <li className="relative grid items-center gap-8 lg:grid-cols-12 lg:gap-12">
      <div className={cn("stage-3d relative isolate pt-8 pr-8 lg:col-span-8", mirrored && "stage-3d-mirrored lg:order-2")}>
        <div aria-hidden="true" className="absolute inset-10 -z-10 rounded-full bg-action-primary/40 blur-3xl" />
        {back ? <Image src={projectImage(slug, back)} {...shotSize} alt="" sizes="(min-width: 64rem) 46rem, 92vw" className="stage-back absolute top-0 right-0 w-[calc(100%-2rem)] rounded-xl border border-border opacity-45" /> : null}
        {front ? <Image src={projectImage(slug, front)} {...shotSize} alt="" sizes="(min-width: 64rem) 46rem, 92vw" className="stage-front relative w-full rounded-xl border border-border-strong shadow-glow" /> : null}
      </div>
      <div className={cn("flex flex-col items-start gap-4 lg:col-span-4", mirrored && "lg:order-1")}>
        <span className="rounded-lg bg-white px-4 py-3">
          <Image src={projectImage(slug, "logo")} {...logo} alt="" className="h-10 w-auto" />
        </span>
        <p className="text-sm font-medium text-accent">{item.category}</p>
        <h4 className="text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">{name}</h4>
        <p className="leading-7 text-muted-foreground">{item.summary}</p>
        <p className="text-sm text-foreground">
          {portfolio.stageLabel}: {item.stage}
        </p>
        <Link href={`/portfolio/${slug}`} className="rounded-sm font-semibold text-accent underline after:absolute after:inset-0">
          {portfolio.details}
          <span className="sr-only">: {name}</span>
        </Link>
      </div>
    </li>
  );
}
