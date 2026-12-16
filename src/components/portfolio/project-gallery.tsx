import Image from "next/image";

import { RevealContainer } from "@/components/motion/reveal-container";
import { SectionHeading } from "@/components/ui/section-heading";
import { projectAssets, projectImage, shotSize, type ProjectSlug } from "@/config/projects";

type ProjectGalleryProps = {
  slug: ProjectSlug;
  title: string;
  note: string;
  shots: { caption: string; alt: string }[];
};

export function ProjectGallery({ slug, title, note, shots }: ProjectGalleryProps) {
  return (
    <section className="surface-light section-space">
      <RevealContainer className="flex flex-col gap-10">
        <SectionHeading title={title} description={note} />
        <div className="grid gap-8 lg:grid-cols-2">
          {projectAssets[slug].shots.map((shot, index) => {
            const copy = shots[index];
            if (!copy) return null;

            return (
              <figure key={shot} className="flex flex-col gap-3 first:lg:col-span-2">
                <a href={projectImage(slug, shot)} target="_blank" rel="noopener noreferrer" className="overflow-hidden rounded-xl border border-border shadow-card">
                  <Image src={projectImage(slug, shot)} {...shotSize} alt={copy.alt} sizes="(min-width: 64rem) 70rem, 100vw" className="h-auto w-full" />
                </a>
                <figcaption className="text-sm text-muted-foreground">{copy.caption}</figcaption>
              </figure>
            );
          })}
        </div>
      </RevealContainer>
    </section>
  );
}
