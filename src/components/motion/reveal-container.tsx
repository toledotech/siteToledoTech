"use client";

import type { ReactNode } from "react";

import { reveal } from "@/components/motion/scroll-effects";
import { cn } from "@/lib/utils";

/** Container de seção que entra suavemente quando chega à tela. */
export function RevealContainer({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <div ref={reveal} className={cn("container-page", className)}>
      {children}
    </div>
  );
}
