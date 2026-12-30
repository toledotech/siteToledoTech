#!/usr/bin/env node
// Gate do scan de vulnerabilidades (fail-closed). Lê o relatório JSON do Trivy e só aprova se TUDO for verdadeiro:
//   - o arquivo existe, não está vazio e é JSON válido;
//   - é um relatório de imagem de contêiner (container_image), esquema 2, com versão do Trivy e data;
//   - o ID da imagem do relatório é IGUAL ao ID esperado (digest da configuração do tar escaneado);
//   - o sistema operacional foi detectado e há resultado de pacotes do sistema (cobertura mínima);
//   - se o bloqueio estiver ligado: não há nenhuma vulnerabilidade CRITICAL ou HIGH (com ou sem correção).
// Qualquer outra situação termina com código diferente de zero. Não há exceção embutida: aceitar achados é decisão
// registrada fora deste script, nunca um valor padrão.
//
// Uso: node scripts/verificar-trivy.mjs <relatorio.json> <id-esperado> <true|false> [saida-resumo.md]
// O terceiro argumento é obrigatório e só aceita "true" ou "false" (outro valor reprova): sem padrão que desligue o bloqueio.
import { readFileSync, statSync, writeFileSync } from "node:fs";

const SEVERIDADES = ["CRITICAL", "HIGH", "MEDIUM", "LOW", "UNKNOWN"];

/** Avalia o relatório. Devolve { ok, erros, contagem, resumo }. Não lê o disco (testável). */
export function avaliar(texto, idEsperado, bloquear) {
  const erros = [];
  const contagem = Object.fromEntries(SEVERIDADES.map((s) => [s, { total: 0, comCorrecao: 0 }]));

  if (bloquear !== "true" && bloquear !== "false") {
    return { ok: false, erros: [`valor de "bloquear" inválido: ${JSON.stringify(bloquear)} (use true ou false)`], contagem };
  }
  if (!/^sha256:[0-9a-f]{64}$/.test(idEsperado ?? "")) {
    return { ok: false, erros: [`ID esperado da imagem inválido: ${JSON.stringify(idEsperado)}`], contagem };
  }
  if (typeof texto !== "string" || texto.trim() === "") {
    return { ok: false, erros: ["relatório vazio"], contagem };
  }

  let rel;
  try {
    rel = JSON.parse(texto);
  } catch {
    return { ok: false, erros: ["relatório não é JSON válido"], contagem };
  }
  if (rel === null || typeof rel !== "object" || Array.isArray(rel)) {
    return { ok: false, erros: ["relatório com estrutura inesperada"], contagem };
  }

  if (rel.SchemaVersion !== 2) erros.push(`SchemaVersion inesperado: ${JSON.stringify(rel.SchemaVersion)}`);
  if (rel.ArtifactType !== "container_image") erros.push(`ArtifactType inesperado: ${JSON.stringify(rel.ArtifactType)}`);
  if (typeof rel.Trivy?.Version !== "string" || rel.Trivy.Version === "") erros.push("versão do Trivy ausente");
  if (typeof rel.CreatedAt !== "string" || rel.CreatedAt === "") erros.push("data do relatório ausente");

  const idRelatorio = rel.Metadata?.ImageID;
  if (idRelatorio !== idEsperado) {
    erros.push(`ID da imagem do relatório (${JSON.stringify(idRelatorio)}) difere do ID do arquivo escaneado (${idEsperado})`);
  }
  const so = rel.Metadata?.OS;
  if (typeof so?.Family !== "string" || so.Family === "" || typeof so?.Name !== "string" || so.Name === "") {
    erros.push("sistema operacional da imagem não detectado (cobertura insuficiente)");
  }
  if (!Array.isArray(rel.Results)) {
    erros.push("lista de resultados ausente");
  } else if (!rel.Results.some((r) => r?.Class === "os-pkgs")) {
    erros.push("nenhum resultado de pacotes do sistema (os-pkgs): o scan não cobriu a base da imagem");
  }

  if (Array.isArray(rel.Results)) {
    for (const r of rel.Results) {
      if (r?.Vulnerabilities !== undefined && !Array.isArray(r.Vulnerabilities)) {
        erros.push(`resultado com Vulnerabilities inválido em ${JSON.stringify(r?.Target)}`);
        continue;
      }
      for (const v of r?.Vulnerabilities ?? []) {
        const sev = SEVERIDADES.includes(v?.Severity) ? v.Severity : "UNKNOWN";
        contagem[sev].total += 1;
        if (typeof v?.FixedVersion === "string" && v.FixedVersion !== "") contagem[sev].comCorrecao += 1;
      }
    }
  }

  const graves = contagem.CRITICAL.total + contagem.HIGH.total;
  if (bloquear === "true" && graves > 0) {
    erros.push(`${contagem.CRITICAL.total} CRITICAL e ${contagem.HIGH.total} HIGH (bloqueio ligado; inclui achados sem correção)`);
  }

  return {
    ok: erros.length === 0,
    erros,
    contagem,
    resumo: { trivy: rel.Trivy?.Version, criadoEm: rel.CreatedAt, so: so ? `${so.Family} ${so.Name}` : undefined, id: idRelatorio },
  };
}

function principal(argv) {
  const [caminho, idEsperado, bloquear, saidaResumo] = argv;
  if (!caminho || !idEsperado || bloquear === undefined) {
    console.error("uso: verificar-trivy.mjs <relatorio.json> <id-esperado> <true|false> [saida-resumo.md]");
    return 2;
  }
  let texto = "";
  try {
    if (statSync(caminho).size > 0) texto = readFileSync(caminho, "utf8");
  } catch {
    texto = "";
  }
  const r = avaliar(texto, idEsperado, bloquear);

  const titulo = !r.ok ? "REPROVADO" : bloquear === "true" ? "APROVADO" : "relatório válido (modo informativo: NÃO aprova a imagem)";
  const linhas = [`### Gate do scan: ${titulo}`];
  if (r.resumo) {
    linhas.push(`- Trivy ${r.resumo.trivy ?? "?"}, relatório de ${r.resumo.criadoEm ?? "?"}, base ${r.resumo.so ?? "não detectada"}`);
    linhas.push(`- ID da imagem no relatório: \`${r.resumo.id ?? "ausente"}\` (esperado \`${idEsperado}\`)`);
  }
  for (const s of SEVERIDADES) {
    linhas.push(`- ${s}: ${r.contagem[s].total} (com correção disponível: ${r.contagem[s].comCorrecao})`);
  }
  linhas.push(`- Bloqueio por CRITICAL/HIGH: ${bloquear}`);
  for (const e of r.erros) linhas.push(`- **Motivo da reprovação:** ${e}`);
  const resumo = linhas.join("\n") + "\n";

  console.log(resumo);
  if (saidaResumo) writeFileSync(saidaResumo, resumo, { flag: "a" });
  return r.ok ? 0 : 1;
}

if (process.argv[1]?.endsWith("verificar-trivy.mjs")) {
  process.exitCode = principal(process.argv.slice(2));
}
