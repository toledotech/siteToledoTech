import Link from "next/link";

import { SolutionArt } from "@/components/graphics/solution-art";
import { cn } from "@/lib/utils";

type ServiceCardProps = {
  id: string;
  title: string;
  description: string;
  href: string;
};

// Cada oferta tem tamanho, superfície e composição próprios.
const layouts: Record<string, { card: string; art: string }> = {
  "inteligencia-artificial": { card: "surface-dark tech-grid justify-between lg:col-span-7 lg:row-span-2 sm:p-10", art: "mx-auto my-auto w-full max-w-lg" },
  automacao: { card: "surface-dark lg:col-span-5", art: "w-full max-w-sm" },
  sistemas: { card: "surface-blue lg:col-span-5", art: "w-full max-w-sm self-end" },
  diagnostico: { card: "surface-light lg:col-span-12 md:flex-row-reverse md:items-center md:justify-between sm:p-10", art: "w-full max-w-sm shrink-0" },
};

export function ServiceCard({ id, title, description, href }: ServiceCardProps) {
  const layout = layouts[id] ?? { card: "surface-dark lg:col-span-6", art: "" };
  const featured = id === "inteligencia-artificial";

  return (
    <Link
      href={href}
      className={cn("art-card relative flex flex-col gap-8 overflow-hidden rounded-2xl border border-border p-6 transition-[border-color,box-shadow] duration-250 hover:border-cyan hover:shadow-glow", layout.card)}
    >
      <SolutionArt id={id} className={layout.art} />
      <span className="flex flex-col gap-3">
        <h3 className={cn("text-2xl font-semibold tracking-tight text-foreground", featured && "text-3xl sm:text-5xl")}>{title}</h3>
        <span className={cn("max-w-xl text-base leading-7 text-muted-foreground", featured && "sm:text-lg")}>{description}</span>
      </span>
    </Link>
  );
}
