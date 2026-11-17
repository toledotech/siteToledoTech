const whatsappUrl = process.env.NEXT_PUBLIC_WHATSAPP_URL;

function isValidWhatsAppUrl(value: string | undefined) {
  if (!value) {
    return false;
  }

  try {
    const url = new URL(value);

    return (
      url.protocol === "https:" &&
      (url.hostname === "wa.me" || url.hostname === "api.whatsapp.com")
    );
  } catch {
    return false;
  }
}

export const contactConfig = {
  whatsappUrl: isValidWhatsAppUrl(whatsappUrl) ? whatsappUrl : undefined,
} as const;
