// Controle de liberação de CONTEÚDO antes de publicar a imagem de produção. Fail-closed.
// Publicar exige, no commit revisado: (1) liberação registrada em security/liberacao-producao.json por Fábio, para a política de
// privacidade e para o conteúdo; (2) os avisos de homologação escondidos (ocultar_avisos); (3) a linha de versão da política
// sem o texto de homologação. Mudar o arquivo de liberação exige um commit revisado: um clique no despacho não basta.
// Limite: o arquivo é uma DECLARAÇÃO registrada no repositório; não prova validação jurídica nem editorial. Quem altera o
// arquivo na main altera a regra. Ninguém (agente) preenche a aprovação por Fábio.
//
// Uso: node scripts/verificar-liberacao.mjs <liberacao.json> <pt-BR.ts> <ocultar_avisos: true|false> [agora-ISO]
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

const diaValido = (v) => {
  if (typeof v !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return null;
  const d = new Date(`${v}T00:00:00Z`);
  return Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== v ? null : d;
};

export function avaliarLiberacao(liberacao, textoPtBR, ocultarAvisos, agora = new Date()) {
  const erros = [];
  const objeto = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
  if (ocultarAvisos !== "true") erros.push("os avisos de homologação continuam ativos (ocultar_avisos deve ser true para publicar)");
  if (!objeto(liberacao) || liberacao.versao !== 1) erros.push("arquivo de liberação ausente ou inválido");
  else {
    for (const chave of ["politicaPrivacidade", "conteudo"]) {
      const item = liberacao[chave];
      if (!objeto(item) || item.aprovada !== true) { erros.push(`${chave}: não aprovada em security/liberacao-producao.json`); continue; }
      if (item.aprovadoPor !== "Fábio") erros.push(`${chave}: só Fábio aprova (aprovadoPor)`);
      const dia = diaValido(item.aprovadoEm);
      if (dia === null) erros.push(`${chave}: data de aprovação inválida`);
      else if (dia.getTime() > agora.getTime()) erros.push(`${chave}: data de aprovação no futuro`);
    }
  }
  const secao = textoPtBR.slice(textoPtBR.indexOf("  privacy: {"));
  const linha = /^\s*version:\s*(.*)$/m.exec(secao)?.[1] ?? "";
  if (linha === "") erros.push("linha de versão da política não encontrada");
  else if (/homologa/i.test(linha)) erros.push("a linha de versão da política ainda é a de homologação (texto fixo, independe da chave de avisos)");
  return { ok: erros.length === 0, erros };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [arqLiberacao, arqTexto, ocultar, agora] = process.argv.slice(2);
  if (!arqLiberacao || !arqTexto || !ocultar) {
    console.error("uso: node scripts/verificar-liberacao.mjs <liberacao.json> <pt-BR.ts> <true|false> [agora-ISO]");
    process.exit(2);
  }
  let resultado;
  try {
    resultado = avaliarLiberacao(JSON.parse(readFileSync(arqLiberacao, "utf8")), readFileSync(arqTexto, "utf8"), ocultar, agora ? new Date(agora) : new Date());
  } catch (erro) {
    resultado = { ok: false, erros: [`não foi possível ler os arquivos: ${erro instanceof Error ? erro.message : String(erro)}`] };
  }
  if (!resultado.ok) {
    console.error("REPROVADO: a liberação de conteúdo para produção não está completa. Nada será construído para publicar.");
    for (const e of resultado.erros) console.error(`- ${e}`);
    process.exit(1);
  }
  console.log("liberação de conteúdo registrada por Fábio; avisos escondidos; versão da política sem texto de homologação");
}
