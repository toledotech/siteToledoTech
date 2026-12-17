import { PageIntro } from "@/components/sections/page-intro";
import { Container } from "@/components/ui/container";
import { PreviewNotice } from "@/components/ui/preview-notice";
import { legalEntity } from "@/config/site";
import { getMessages } from "@/i18n/messages";
import { whatsappDisplay } from "@/lib/diagnosis";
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
            <p className="text-sm text-muted-foreground">{t.privacy.version}</p>
            {t.privacy.sections.map((section) => (
              <div key={section.title} className="flex flex-col gap-3">
                <h2 className="text-xl font-semibold text-foreground">{section.title}</h2>
                {section.paragraphs.map((paragraph) => (
                  <p key={paragraph} className="leading-7 text-muted-foreground">
                    {paragraph}
                  </p>
                ))}
                {section.items ? (
                  <ul className="flex list-disc flex-col gap-2 ps-6 leading-7 text-muted-foreground marker:text-accent">
                    {section.items.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                ) : null}
                {section.after?.map((paragraph) => (
                  <p key={paragraph} className="leading-7 text-muted-foreground">
                    {paragraph}
                  </p>
                ))}
                {section.title === t.privacy.sections.at(-1)?.title ? (
                  <p className="leading-7 text-muted-foreground">
                    {t.privacy.channel.lead}{" "}
                    <a href={`mailto:${legalEntity.privacyEmail}`} className="font-semibold text-accent underline">
                      {legalEntity.privacyEmail}
                    </a>{" "}
                    {t.privacy.channel.or} {whatsappDisplay}.
                  </p>
                ) : null}
              </div>
            ))}
          </div>
        </Container>
      </section>
    </>
  );
}
