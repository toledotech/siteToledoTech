import { Container } from "@/components/ui/container";

export function PageIntro({ title, lead }: { title: string; lead: string }) {
  return (
    <section className="surface-dark tech-grid py-16 sm:py-24">
      <Container>
        <div className="hero-enter flex max-w-3xl flex-col gap-5">
          <h1 className="text-4xl font-semibold tracking-tight text-foreground sm:text-5xl">{title}</h1>
          <p className="max-w-2xl text-lg leading-relaxed text-muted-foreground">{lead}</p>
        </div>
      </Container>
    </section>
  );
}
