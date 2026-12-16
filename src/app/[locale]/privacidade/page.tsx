import { PageIntro } from "@/components/sections/page-intro";
import { Container } from "@/components/ui/container";
import { PreviewNotice } from "@/components/ui/preview-notice";
import { getMessages } from "@/i18n/messages";
import { pageMetadata } from "@/lib/metadata";

export const metadata = pageMetadata("/privacidade", "Política de privacidade", "Como o site da ToledoTech trata as informações que você digita.");

export default async function PrivacyPage({ params }: PageProps<"/[locale]/privacidade">) {
  const t = getMessages((await params).locale);

  return (
    <>
      <PageIntro title={t.privacy.title} lead={t.privacy.lead} />
      <section className="surface-white section-space">
        <Container>
          <div className="flex max-w-2xl flex-col gap-10">
            <PreviewNotice>{t.privacy.previewNotice}</PreviewNotice>
            {t.privacy.sections.map((section) => (
              <div key={section.title} className="flex flex-col gap-3">
                <h2 className="text-xl font-semibold text-foreground">{section.title}</h2>
                {section.paragraphs.map((paragraph) => (
                  <p key={paragraph} className="leading-7 text-muted-foreground">
                    {paragraph}
                  </p>
                ))}
              </div>
            ))}
          </div>
        </Container>
      </section>
    </>
  );
}
