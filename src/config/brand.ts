/**
 * Ponto único para os arquivos oficiais da marca (copiar para `public/brand/`).
 * Enquanto um caminho for `null`, o site mostra um nome provisório identificado.
 * Não recriar nem redesenhar a logo.
 */
export const brandAssets: {
  /** Logo horizontal sem descritor, variante clara, para fundos escuros. */
  logoOnDark: { src: string; width: number; height: number } | null;
} = {
  logoOnDark: null,
};
