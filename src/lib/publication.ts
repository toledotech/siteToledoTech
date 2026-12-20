/**
 * Regras de publicação. Sem imports, para rodar também no `node --test`.
 *
 * As duas chaves são independentes: liberar os buscadores não remove os avisos de homologação.
 * Ambas falham para o lado seguro: só o valor exato "true" muda o comportamento padrão
 * (qualquer outro valor, inclusive "TRUE", "1" ou vazio, mantém o site bloqueado e com avisos).
 *
 * Atenção: variáveis NEXT_PUBLIC_* entram no código no `next build`, não na execução.
 * E `noindex` só pede aos buscadores que não listem o site: não é controle de acesso.
 */
export type PublicationEnv = {
  /** Valor de NEXT_PUBLIC_SITE_INDEXABLE. */
  indexable?: string;
  /** Valor de NEXT_PUBLIC_SITE_HIDE_HOMOLOGATION_NOTICE. */
  hideHomologationNotice?: string;
};

export function resolvePublication(env: PublicationEnv) {
  return {
    /** Verdadeiro libera buscadores (robots, metadados). Não mexe nos avisos. */
    indexable: env.indexable === "true",
    /** Falso só quando houver decisão explícita de esconder os avisos. Não mexe na indexação. */
    showHomologationNotice: env.hideHomologationNotice !== "true",
  };
}
