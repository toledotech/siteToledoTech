import { cn } from "@/lib/utils";

type SectionHeadingProps = {
  eyebrow?: string;
  title: string;
  description?: string;
  align?: "start" | "center";
  className?: string;
};

export function SectionHeading({
  eyebrow,
  title,
  description,
  align = "start",
  className,
}: SectionHeadingProps) {
  const alignment = align === "center" ? "mx-auto items-center text-center" : "items-start text-start";

  return (
    <div className={cn("flex max-w-2xl flex-col gap-4", alignment, className)}>
      {eyebrow ? (
        <p className="text-xs font-bold tracking-[0.12em] text-action-primary uppercase">{eyebrow}</p>
      ) : null}
      <h2 className="text-display text-3xl font-semibold tracking-[-0.02em] text-foreground sm:text-4xl">{title}</h2>
      {description ? <p className="text-base leading-relaxed text-muted-foreground">{description}</p> : null}
    </div>
  );
}
