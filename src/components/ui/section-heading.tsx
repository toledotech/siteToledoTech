import { cn } from "@/lib/utils";

type SectionHeadingProps = {
  title: string;
  description?: string;
  id?: string;
  className?: string;
};

export function SectionHeading({ title, description, id, className }: SectionHeadingProps) {
  return (
    <div className={cn("flex max-w-2xl flex-col gap-4", className)}>
      <h2 id={id} className="text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
        {title}
      </h2>
      {description ? <p className="text-base leading-relaxed text-muted-foreground">{description}</p> : null}
    </div>
  );
}
