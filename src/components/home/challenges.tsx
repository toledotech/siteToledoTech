import { Bottleneck } from "@/components/graphics/bottleneck";
import { ChallengeArt } from "@/components/graphics/challenge-art";
import { RevealContainer } from "@/components/motion/reveal-container";
import { SectionHeading } from "@/components/ui/section-heading";
import type { Messages } from "@/i18n/messages";

export function Challenges({ challenges }: { challenges: Messages["challenges"] }) {
  return (
    <section className="surface-light sheet section-space" aria-labelledby="challenges-title">
      <RevealContainer className="grid gap-12 lg:grid-cols-[1fr_1.35fr] lg:gap-14">
        <div className="flex flex-col justify-between gap-8">
          <SectionHeading id="challenges-title" title={challenges.title} />
          <div className="my-auto w-full max-w-lg">
            <Bottleneck />
          </div>
        </div>
        <ul className="grid gap-4 sm:grid-cols-2">
          {challenges.items.map((item, index) => (
            <li key={item.title} className="challenge-card flex flex-col gap-4 rounded-2xl bg-card p-3 shadow-card">
              <div className="rounded-lg bg-muted/60 p-3">
                <ChallengeArt index={index} />
              </div>
              <div className="flex flex-col gap-2 px-2 pb-2">
                <h3 className="text-xl leading-tight font-semibold tracking-tight text-foreground">{item.title}</h3>
                <p className="text-sm leading-6 text-muted-foreground">{item.description}</p>
              </div>
            </li>
          ))}
        </ul>
      </RevealContainer>
    </section>
  );
}
