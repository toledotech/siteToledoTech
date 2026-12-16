import { RevealContainer } from "@/components/motion/reveal-container";
import { CTASection } from "@/components/sections/cta-section";
import { PageIntro } from "@/components/sections/page-intro";
import { PortfolioList } from "@/components/portfolio/portfolio-list";
import { PreviewNotice } from "@/components/ui/preview-notice";
import { getMessages } from "@/i18n/messages";
import { pageMetadata } from "@/lib/metadata";

export const metadata = pageMetadata("/portfolio", "Portfólio", "Produtos próprios e projetos desenvolvidos pela ToledoTech.");

export default async function PortfolioPage({ params }: PageProps<"/[locale]/portfolio">) {
  const t = getMessages((await params).locale);

  return (
    <>
      <PageIntro title={t.portfolioPage.title} lead={t.portfolioPage.lead} />
      <section className="surface-light section-space">
        <RevealContainer className="flex flex-col gap-10">
          <PreviewNotice>{t.portfolio.previewNotice}</PreviewNotice>
          <PortfolioList portfolio={t.portfolio} projects={t.projects} groupHeading="h2" />
        </RevealContainer>
      </section>
      <CTASection closing={t.closing} cta={t.cta} />
    </>
  );
}
