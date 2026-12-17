import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";

import { RevealContainer } from "@/components/motion/reveal-container";
import { ProjectGallery } from "@/components/portfolio/project-gallery";
import { buttonVariants } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { PreviewNotice } from "@/components/ui/preview-notice";
import { isProjectSlug, projectAssets, projectImage, projectSlugs } from "@/config/projects";
import { getMessages } from "@/i18n/messages";
import { pageMetadata } from "@/lib/metadata";

export function generateStaticParams() {
  return projectSlugs.map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps<"/[locale]/portfolio/[slug]">): Promise<Metadata> {
  const { locale, slug } = await params;
  if (!isProjectSlug(slug)) return {};

  return pageMetadata(`/portfolio/${slug}`, projectAssets[slug].name, getMessages(locale).projects[slug].summary);
}

export default async function ProjectPage({ params }: PageProps<"/[locale]/portfolio/[slug]">) {
  const { locale, slug } = await params;
  if (!isProjectSlug(slug)) notFound();

  const t = getMessages(locale);
  const project = t.projects[slug];
  const { name, logo } = projectAssets[slug];
  const labels = t.projectPage;

  return (
    <>
      <section className="surface-dark tech-grid py-14 sm:py-20">
        <Container className="grid items-center gap-10 lg:grid-cols-[1.3fr_1fr]">
          <div className="hero-enter flex flex-col items-start gap-4">
            <Link href="/portfolio" className="rounded-sm text-sm font-medium text-accent underline">
              {labels.back}
            </Link>
            <h1 className="text-4xl font-semibold tracking-tight text-foreground sm:text-5xl">{name}</h1>
            <p className="max-w-xl text-lg leading-relaxed text-muted-foreground">{project.summary}</p>
            <p className="text-sm text-foreground">
              {project.category}. {t.portfolio.stageLabel}: {project.stage}.
            </p>
          </div>
          <div className="surface-white flex justify-center rounded-2xl p-8">
            <Image src={projectImage(slug, "logo")} {...logo} alt={`Logo ${name}`} preload className="h-auto max-h-40 w-auto max-w-full" />
          </div>
        </Container>
      </section>

      <section className="surface-white section-space">
        <RevealContainer className="grid gap-12 lg:grid-cols-2">
          <div className="flex flex-col gap-8">
            <div className="flex flex-col gap-4">
              <h2 className="text-2xl font-semibold tracking-tight text-foreground">{labels.problemTitle}</h2>
              <p className="max-w-xl leading-relaxed text-muted-foreground">{project.problem}</p>
            </div>
            <div className="flex flex-col gap-4">
              <h2 className="text-2xl font-semibold tracking-tight text-foreground">{labels.technologiesTitle}</h2>
              <ul className="flex flex-wrap gap-2">
                {project.technologies.map((technology) => (
                  <li key={technology} className="rounded-md border border-border-strong px-3 py-1.5 text-sm text-foreground">
                    {technology}
                  </li>
                ))}
              </ul>
            </div>
            <PreviewNotice>{t.portfolio.previewNotice}</PreviewNotice>
          </div>
          <div className="flex flex-col gap-4">
            <h2 className="text-2xl font-semibold tracking-tight text-foreground">{labels.featuresTitle}</h2>
            <ul className="divide-y divide-border border-y border-border">
              {project.features.map((feature) => (
                <li key={feature} className="py-3 text-foreground">
                  {feature}
                </li>
              ))}
            </ul>
          </div>
        </RevealContainer>
      </section>

      <ProjectGallery slug={slug} title={labels.galleryTitle} note={project.shotsNote} shots={project.shots} labels={labels.lightbox} />

      <section className="surface-navy section-space">
        <RevealContainer className="flex flex-col items-start gap-6">
          <h2 className="max-w-2xl text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">{project.ctaTitle}</h2>
          <p className="max-w-xl leading-relaxed text-muted-foreground">{labels.ctaDescription}</p>
          <Link href={`/contato?projeto=${slug}#diagnostico`} className={buttonVariants({ size: "lg" })}>
            {labels.ctaLabel}
          </Link>
        </RevealContainer>
      </section>
    </>
  );
}
