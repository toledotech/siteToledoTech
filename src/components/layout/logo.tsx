import Image from "next/image";

import { brandAssets } from "@/config/brand";

/** Sempre sobre fundo escuro (cabeçalho e rodapé). */
export function Logo({ provisionalLabel }: { provisionalLabel: string }) {
  const logo = brandAssets.logoOnDark;

  if (logo) {
    return <Image src={logo.src} width={logo.width} height={logo.height} alt="ToledoTech" className="h-8 w-auto" loading="eager" />;
  }

  return (
    <span className="flex flex-col leading-none">
      <span className="text-lg font-semibold tracking-tight">ToledoTech</span>
      <span className="mt-1 text-[0.6875rem] text-muted-foreground">{provisionalLabel}</span>
    </span>
  );
}
