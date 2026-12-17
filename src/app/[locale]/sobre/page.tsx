import { History } from "@/components/about/history";
import { Culture, Direction, Values } from "@/components/about/identity";
import { Manifesto } from "@/components/about/manifesto";
import { CTASection } from "@/components/sections/cta-section";
import { Ecosystem } from "@/components/sections/ecosystem";
import { Method } from "@/components/sections/method";
import { PageIntro } from "@/components/sections/page-intro";
import { Purpose } from "@/components/sections/purpose";
import { getMessages } from "@/i18n/messages";
import { pageMetadata } from "@/lib/metadata";

export const metadata = pageMetadata("/sobre", "Sobre nós", "História, propósito, valores, método e as seis unidades do ecossistema ToledoTech.");

export default async function AboutPage({ params }: PageProps<"/[locale]/sobre">) {
  const t = getMessages((await params).locale);

  return (
    <>
      <PageIntro title={t.about.title} lead={t.about.lead} />
      <History history={t.institutional.history} pauseLabel={t.ui.pauseMotion} />
      <Purpose purpose={t.institutional.purpose} />
      <Direction institutional={t.institutional} />
      <Values values={t.institutional.values} />
      <Method method={t.method} principles={t.institutional.principles} surface="surface-light" />
      <Culture culture={t.institutional.culture} />
      <Manifesto manifesto={t.institutional.manifesto} signature={t.footer.tagline} />
      <Ecosystem ecosystem={t.ecosystem} pauseLabel={t.ui.pauseMotion} />
      <CTASection closing={t.closing} cta={t.cta} />
    </>
  );
}
