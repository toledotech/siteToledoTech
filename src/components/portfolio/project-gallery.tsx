import { RevealContainer } from "@/components/motion/reveal-container";
import { LightboxGallery } from "@/components/portfolio/lightbox-gallery";
import { SectionHeading } from "@/components/ui/section-heading";
import { projectAssets, projectImage, type ProjectSlug } from "@/config/projects";
import type { Messages } from "@/i18n/messages";

type ProjectGalleryProps = {
  slug: ProjectSlug;
  title: string;
  note: string;
  shots: { caption: string; alt: string }[];
  labels: Messages["projectPage"]["lightbox"];
};

export function ProjectGallery({ slug, title, note, shots, labels }: ProjectGalleryProps) {
  const items = projectAssets[slug].shots.flatMap((shot, index) => {
    const copy = shots[index];
    return copy ? [{ src: projectImage(slug, shot), ...copy }] : [];
  });

  return (
    <section className="surface-light section-space">
      <RevealContainer className="flex flex-col gap-10">
        <SectionHeading title={title} description={note} />
        <LightboxGallery shots={items} labels={labels} />
      </RevealContainer>
    </section>
  );
}
