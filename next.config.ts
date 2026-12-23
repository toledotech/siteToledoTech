import type { NextConfig } from "next";

// CSP sem nonce: as páginas são estáticas (prerender parcial) e o Next injeta scripts inline com os dados da página.
// Testado em 17/12/2026: nonce exige renderização dinâmica; SRI do Next não cobre scripts inline e o
// `script-src 'self'` bloqueia todas as páginas. `'unsafe-inline'` em scripts fica como risco residual
// documentado; os estilos já não o aceitam em elementos, só em atributos `style` (renderizados pelo React).
const isDevelopment = process.env.NODE_ENV === "development";

const contentSecurityPolicy = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDevelopment ? " 'unsafe-eval'" : ""}`,
  // No desenvolvimento, o Next injeta elementos <style> a cada alteração.
  isDevelopment ? "style-src 'self' 'unsafe-inline'" : "style-src 'self'",
  "style-src-attr 'unsafe-inline'",
  "img-src 'self' data:",
  "font-src 'self'",
  "connect-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: contentSecurityPolicy },
  { key: "Strict-Transport-Security", value: "max-age=31536000" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
];

// URLs do site atual (construtor HostGator), para não perder links na migração.
const legacyRedirects = [
  { source: "/galeria", destination: "/portfolio" },
  { source: "/localizacao", destination: "/contato" },
  { source: "/contate-nos", destination: "/contato" },
  { source: "/blog", destination: "/" },
];

const nextConfig: NextConfig = {
  // Só a imagem Docker liga este modo (NEXT_OUTPUT=standalone no Dockerfile); o build normal não muda.
  output: process.env.NEXT_OUTPUT === "standalone" ? "standalone" : undefined,
  cacheComponents: true,
  partialPrefetching: true,
  poweredByHeader: false,
  experimental: { globalNotFound: true },
  headers: async () => [{ source: "/:path*", headers: securityHeaders }],
  redirects: async () => legacyRedirects.map((redirect) => ({ ...redirect, permanent: true })),
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
