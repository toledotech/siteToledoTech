import Image from "next/image";

import { brandAssets } from "@/config/brand";

/** Sempre sobre fundo escuro (cabeçalho e rodapé). */
export function Logo() {
  const { src, width, height } = brandAssets.logoOnDark;

  return <Image src={src} width={width} height={height} alt="ToledoTech" loading="eager" />;
}
