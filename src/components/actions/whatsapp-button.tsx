import { MessageCircle } from "lucide-react";

import { Button } from "@/components/ui/button";
import { contactConfig } from "@/config/contact";

type WhatsAppButtonProps = {
  href?: string;
  label?: string;
};

export function WhatsAppButton({ href = contactConfig.whatsappUrl, label = "Falar pelo WhatsApp" }: WhatsAppButtonProps) {
  if (!href) {
    return null;
  }

  return (
    <Button render={<a href={href} target="_blank" rel="noreferrer" />} nativeButton={false} variant="secondary">
      <MessageCircle aria-hidden="true" data-icon="inline-start" />
      {label}
    </Button>
  );
}
