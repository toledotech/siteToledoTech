#!/usr/bin/env node
// Gate do scan de vulnerabilidades (fail-closed). Lê o relatório JSON do Trivy e só aprova se TUDO for verdadeiro:
//   - o arquivo existe, não está vazio e é JSON válido, com todas as entradas bem formadas (Results, Vulnerabilities,
//     severidade conhecida; UNKNOWN é uma severidade legítima do Trivy, qualquer outro valor reprova);
//   - é um relatório de imagem de contêiner (container_image), esquema 2, com versão do Trivy e data recente;
//   - o ID da imagem do relatório é IGUAL ao ID esperado (digest da configuração do tar escaneado);
//   - o sistema operacional foi detectado e há resultado de pacotes do sistema (cobertura mínima);
//   - (CLI) a base de vulnerabilidades do Trivy está documentada, é do mesmo Trivy e está atualizada;
//   - (CLI) o scan cobriu o app Node: há resultado node-pkg com o "next" na versão do package-lock.json;
//   - se o bloqueio estiver ligado: não há CRITICAL ou HIGH (com ou sem correção) que não esteja coberto por uma
//     exceção EFETIVA. Exceção efetiva = aprovada por Fábio, revisada pelo ATLAS, dentro da validade (máx. 30 dias de calendário, contando o dia do aceite),
//     do mesmo CVE + pacote + versão + severidade + arquitetura + base (digest e SO), e sem correção disponível.
// Exceção pendente, vencida, malformada, sem evidência ou de outra base NUNCA desbloqueia: o achado continua bloqueando.
// Não há "ignore-unfixed" global nem exceção embutida. O relatório bruto do Trivy não é filtrado nem alterado.
//
// Uso: node scripts/verificar-trivy.mjs <relatorio.json> <id-esperado> <true|false> [saida-resumo.md]
//        --trivy-versao <trivy-versao.json> --package-lock <package-lock.json> --base-digest <sha256:...> [--excecoes <arquivo.json>]
// O terceiro argumento só aceita "true" ou "false" (outro valor reprova). As três opções acima são obrigatórias na CLI.
import { readFileSync, statSync, writeFileSync } from "node:fs";

const SEVERIDADES = ["CRITICAL", "HIGH", "MEDIUM", "LOW", "UNKNOWN"];
const VALIDADE_MAXIMA_DIAS = 30;
const DIA_MS = 24 * 60 * 60 * 1000;
const RELATORIO_MAX_IDADE_MS = DIA_MS; // relatório gerado há mais de 1 dia (frente ao relógio do runner) não vale
const BASE_TRIVY_MAX_IDADE_MS = 3 * DIA_MS; // base de vulnerabilidades atualizada há mais de 3 dias (frente ao relatório) não vale
const TOLERANCIA_RELOGIO_MS = 60 * 60 * 1000;
const RESPONSAVEL = "Fábio";

const ehTextoNaoVazio = (v) => typeof v === "string" && v.trim() !== "";
const ehObjeto = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
const dataValida = (v) => typeof v === "string" && v !== "" && !Number.isNaN(Date.parse(v));
// Dia de calendário real (AAAA-MM-DD): rejeita 2026-02-30, 2026-13-01 etc. (confere ida e volta, sem depender do analisador de datas).
const diaValido = (v) => {
  if (typeof v !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
  const d = new Date(`${v}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === v;
};
const paraMs = (dia) => Date.parse(`${dia}T00:00:00Z`);
const hojeEmDia = (agora) => agora.toISOString().slice(0, 10);

function lerJson(texto, nome) {
  if (typeof texto !== "string" || texto.trim() === "") return { erro: `${nome} ausente ou vazio` };
  try {
    return { valor: JSON.parse(texto) };
  } catch {
    return { erro: `${nome} não é JSON válido` };
  }
}

/** Valida o arquivo de exceções. Devolve { erros, entradas } (entradas só quando a estrutura é utilizável). */
export function validarExcecoes(texto, agora = new Date()) {
  const lido = lerJson(texto, "arquivo de exceções");
  if (lido.erro) return { erros: [lido.erro], entradas: [] };
  const arq = lido.valor;
  const erros = [];
  if (!ehObjeto(arq) || arq.versao !== 1 || !Array.isArray(arq.excecoes)) {
    return { erros: ["arquivo de exceções com estrutura inesperada (esperado { versao: 1, excecoes: [] })"], entradas: [] };
  }
  const hoje = hojeEmDia(agora);
  const vistos = new Set();
  const entradas = [];
  arq.excecoes.forEach((e, i) => {
    const rot = `exceção #${i + 1}${ehObjeto(e) && typeof e.id === "string" ? ` (${e.id})` : ""}`;
    const falha = (m) => erros.push(`${rot}: ${m}`);
    if (!ehObjeto(e)) return falha("não é um objeto");
    if (!/^EXC-\d{3}$/.test(e.id ?? "")) falha("id inválido (esperado EXC-000)");
    if (!/^CVE-\d{4}-\d{4,}$/.test(e.cve ?? "")) falha("cve inválido");
    for (const campo of ["pacote", "versao"]) if (!ehTextoNaoVazio(e[campo])) falha(`${campo} ausente`);
    if (e.severidade !== "CRITICAL" && e.severidade !== "HIGH") falha("severidade deve ser CRITICAL ou HIGH");
    if (!["amd64", "arm64", "all"].includes(e.arquitetura)) falha("arquitetura inválida");
    if (!/^sha256:[0-9a-f]{64}$/.test(e.baseImagem ?? "")) falha("baseImagem (digest da imagem base) inválida");
    if (!ehTextoNaoVazio(e.baseSo)) falha("baseSo ausente (ex.: debian 12.15)");
    if (!ehTextoNaoVazio(e.justificativa) || e.justificativa.trim().length < 40) falha("justificativa ausente ou curta demais");
    if (!Array.isArray(e.evidencias) || e.evidencias.length === 0 || e.evidencias.some((x) => !ehTextoNaoVazio(x) || x.trim().length < 15)) {
      falha("evidências ausentes ou vazias");
    }
    if (e.responsavel !== RESPONSAVEL) falha(`responsável deve ser ${RESPONSAVEL}`);
    if (!diaValido(e.criadoEm)) falha("criadoEm inválido (AAAA-MM-DD)");
    if (e.validadeMaximaDias !== VALIDADE_MAXIMA_DIAS) falha(`validadeMaximaDias deve ser ${VALIDADE_MAXIMA_DIAS}`);
    const ap = e.aprovacao;
    if (!ehObjeto(ap) || (ap.situacao !== "pendente" && ap.situacao !== "aprovada")) {
      falha("aprovacao.situacao deve ser pendente ou aprovada");
    } else if (ap.situacao === "pendente") {
      if (ap.aprovadoPor !== null || ap.aprovadoEm !== null || ap.revisaoAtlasEm !== null || ap.expiraEm !== null || (ap.condicoes ?? null) !== null) {
        falha("exceção pendente não pode ter aprovador, datas de aprovação, validade ou condições preenchidos");
      }
    } else {
      if (ap.aprovadoPor !== RESPONSAVEL) falha(`aprovação deve ser de ${RESPONSAVEL}`);
      if (!ehTextoNaoVazio(ap.condicoes) || ap.condicoes.trim().length < 20) falha("condições do aceite ausentes (ex.: hardening efetivo antes da exposição)");
      if (!diaValido(ap.aprovadoEm) || !diaValido(ap.revisaoAtlasEm) || !diaValido(ap.expiraEm) || !diaValido(e.criadoEm)) {
        falha("datas inválidas: criadoEm, revisaoAtlasEm, aprovadoEm e expiraEm devem ser dias reais do calendário (AAAA-MM-DD)");
      } else {
        // Cronologia: proposta -> revisão do ATLAS -> aceite; nada no futuro; validade conta o dia do aceite (inclusivo).
        if (e.criadoEm > ap.revisaoAtlasEm) falha("revisão do ATLAS anterior à proposta");
        if (ap.revisaoAtlasEm > ap.aprovadoEm) falha("aceite anterior à revisão do ATLAS");
        if (ap.revisaoAtlasEm > hoje) falha("revisão do ATLAS no futuro");
        if (ap.aprovadoEm > hoje) falha("aprovada no futuro");
        if (ap.expiraEm < ap.aprovadoEm) falha("validade anterior à aprovação");
        if ((paraMs(ap.expiraEm) - paraMs(ap.aprovadoEm)) / DIA_MS + 1 > VALIDADE_MAXIMA_DIAS) {
          falha(`validade acima de ${VALIDADE_MAXIMA_DIAS} dias (contando o dia do aceite)`);
        }
        if (ap.expiraEm < hoje) falha(`VENCIDA em ${ap.expiraEm}`);
      }
    }
    const chave = [e.cve, e.pacote, e.versao, e.arquitetura, e.baseImagem].join("|");
    if (vistos.has(chave)) falha("duplicada (mesmo CVE, pacote, versão, arquitetura e base)");
    vistos.add(chave);
    entradas.push(e);
  });
  return { erros, entradas };
}

function efetiva(e, hoje) {
  const ap = e.aprovacao;
  return ap?.situacao === "aprovada" && typeof ap.expiraEm === "string" && ap.expiraEm >= hoje;
}

function arquiteturaDoPurl(v) {
  const purl = v?.PkgIdentifier?.PURL;
  const m = typeof purl === "string" ? /[?&]arch=([^&]+)/.exec(purl) : null;
  return m ? m[1] : undefined;
}

/**
 * Avalia o relatório. Não lê o disco (testável).
 * opcoes: { agora?: Date, baseDigest?, excecoes?: texto, trivyVersao?: texto, packageLock?: texto }
 * Devolve { ok, erros, contagem, achados, resumo }. Cada opção ausente simplesmente não liga a verificação correspondente;
 * a CLI exige todas (exceto excecoes), então o gate de produção nunca roda sem elas.
 */
export function avaliar(texto, idEsperado, bloquear, opcoes = {}) {
  const agora = opcoes.agora ?? new Date();
  const erros = [];
  const achados = [];
  const contagem = Object.fromEntries(SEVERIDADES.map((s) => [s, { total: 0, comCorrecao: 0 }]));
  const reprova = (e) => ({ ok: false, erros: [e], contagem, achados });

  if (bloquear !== "true" && bloquear !== "false") return reprova(`valor de "bloquear" inválido: ${JSON.stringify(bloquear)} (use true ou false)`);
  if (!/^sha256:[0-9a-f]{64}$/.test(idEsperado ?? "")) return reprova(`ID esperado da imagem inválido: ${JSON.stringify(idEsperado)}`);
  if (typeof texto !== "string" || texto.trim() === "") return reprova("relatório vazio");

  let rel;
  try {
    rel = JSON.parse(texto);
  } catch {
    return reprova("relatório não é JSON válido");
  }
  if (!ehObjeto(rel)) return reprova("relatório com estrutura inesperada");

  if (rel.SchemaVersion !== 2) erros.push(`SchemaVersion inesperado: ${JSON.stringify(rel.SchemaVersion)}`);
  if (rel.ArtifactType !== "container_image") erros.push(`ArtifactType inesperado: ${JSON.stringify(rel.ArtifactType)}`);
  if (!ehTextoNaoVazio(rel.Trivy?.Version)) erros.push("versão do Trivy ausente");
  if (!dataValida(rel.CreatedAt)) {
    erros.push("data do relatório ausente ou inválida");
  } else {
    const criado = Date.parse(rel.CreatedAt);
    if (criado > agora.getTime() + TOLERANCIA_RELOGIO_MS) erros.push("data do relatório no futuro");
    if (agora.getTime() - criado > RELATORIO_MAX_IDADE_MS) erros.push("relatório antigo demais (mais de 1 dia): não vale para esta execução");
  }

  const idRelatorio = rel.Metadata?.ImageID;
  if (idRelatorio !== idEsperado) {
    erros.push(`ID da imagem do relatório (${JSON.stringify(idRelatorio)}) difere do ID do arquivo escaneado (${idEsperado})`);
  }
  const so = rel.Metadata?.OS;
  if (!ehTextoNaoVazio(so?.Family) || !ehTextoNaoVazio(so?.Name)) {
    erros.push("sistema operacional da imagem não detectado (cobertura insuficiente)");
  }
  const soTexto = ehTextoNaoVazio(so?.Family) && ehTextoNaoVazio(so?.Name) ? `${so.Family} ${so.Name}` : undefined;

  const resultados = [];
  if (!Array.isArray(rel.Results)) {
    erros.push("lista de resultados ausente");
  } else {
    rel.Results.forEach((r, i) => {
      if (!ehObjeto(r) || !ehTextoNaoVazio(r.Target) || !ehTextoNaoVazio(r.Class)) {
        erros.push(`resultado #${i + 1} malformado (Target e Class são obrigatórios)`);
        return;
      }
      if (r.Vulnerabilities !== undefined && r.Vulnerabilities !== null && !Array.isArray(r.Vulnerabilities)) {
        erros.push(`resultado com Vulnerabilities inválido em ${JSON.stringify(r.Target)}`);
        return;
      }
      resultados.push(r);
    });
    if (!resultados.some((r) => r.Class === "os-pkgs")) {
      erros.push("nenhum resultado de pacotes do sistema (os-pkgs): o scan não cobriu a base da imagem");
    }
  }

  for (const r of resultados) {
    (r.Vulnerabilities ?? []).forEach((v, i) => {
      const onde = `${JSON.stringify(r.Target)} #${i + 1}`;
      if (!ehObjeto(v) || !/^[A-Za-z0-9][A-Za-z0-9._:-]*$/.test(v.VulnerabilityID ?? "") || !ehTextoNaoVazio(v.PkgName) || !ehTextoNaoVazio(v.InstalledVersion)) {
        erros.push(`vulnerabilidade malformada em ${onde}`);
        return;
      }
      if (!SEVERIDADES.includes(v.Severity)) {
        erros.push(`severidade inválida em ${onde} (${v.VulnerabilityID}): ${JSON.stringify(v.Severity)}`);
        return;
      }
      if (v.FixedVersion !== undefined && typeof v.FixedVersion !== "string") {
        erros.push(`FixedVersion inválido em ${onde} (${v.VulnerabilityID})`);
        return;
      }
      const corrigida = typeof v.FixedVersion === "string" && v.FixedVersion !== "";
      contagem[v.Severity].total += 1;
      if (corrigida) contagem[v.Severity].comCorrecao += 1;
      if (v.Severity === "CRITICAL" || v.Severity === "HIGH") {
        achados.push({
          cve: v.VulnerabilityID,
          pacote: v.PkgName,
          versao: v.InstalledVersion,
          severidade: v.Severity,
          arquitetura: arquiteturaDoPurl(v),
          corrigida,
          status: "bloqueia",
          excecao: undefined,
        });
      }
    });
  }

  // Cobertura do app Node: resultado node-pkg com o "next" na versão que o package-lock.json fixa.
  if (opcoes.packageLock !== undefined) {
    const lock = lerJson(opcoes.packageLock, "package-lock.json");
    const esperada = lock.valor?.packages?.["node_modules/next"]?.version;
    if (lock.erro || !ehTextoNaoVazio(esperada)) {
      erros.push(lock.erro ?? "package-lock.json sem a versão do next");
    } else {
      const node = resultados.filter((r) => r.Class === "lang-pkgs" && r.Type === "node-pkg");
      if (node.length === 0) {
        erros.push("o scan não cobriu o app Node (nenhum resultado lang-pkgs/node-pkg)");
      } else if (!node.some((r) => Array.isArray(r.Packages) && r.Packages.some((p) => p?.Name === "next" && p?.Version === esperada))) {
        erros.push(`cobertura do app Node incompatível: next@${esperada} (package-lock.json) não aparece nos pacotes escaneados`);
      }
    }
  }

  // Base de vulnerabilidades do Trivy: versão, esquema e atualização documentadas.
  let baseTrivy;
  if (opcoes.trivyVersao !== undefined) {
    const tv = lerJson(opcoes.trivyVersao, "evidência da versão do Trivy");
    const db = tv.valor?.VulnerabilityDB;
    if (tv.erro) {
      erros.push(tv.erro);
    } else if (!ehObjeto(db) || db.Version !== 2 || !dataValida(db.UpdatedAt) || !dataValida(db.DownloadedAt)) {
      erros.push("evidência da base de vulnerabilidades do Trivy ausente ou malformada (Version 2, UpdatedAt e DownloadedAt)");
    } else {
      baseTrivy = { versao: db.Version, atualizadaEm: db.UpdatedAt, baixadaEm: db.DownloadedAt };
      if (tv.valor?.Version !== rel.Trivy?.Version) erros.push("versão do Trivy da evidência difere da versão do relatório");
      if (dataValida(rel.CreatedAt)) {
        const criado = Date.parse(rel.CreatedAt);
        const atualizada = Date.parse(db.UpdatedAt);
        if (atualizada > criado + TOLERANCIA_RELOGIO_MS) erros.push("base de vulnerabilidades do Trivy posterior ao relatório");
        if (criado - atualizada > BASE_TRIVY_MAX_IDADE_MS) erros.push("base de vulnerabilidades do Trivy desatualizada (mais de 3 dias antes do scan)");
      }
    }
  }

  // Exceções: só as EFETIVAS (aprovadas, revisadas, dentro da validade) cobrem achados; as demais só aparecem no relatório.
  let excecoes = { erros: [], entradas: [] };
  if (opcoes.excecoes !== undefined) {
    excecoes = validarExcecoes(opcoes.excecoes, agora);
    erros.push(...excecoes.erros);
  }
  const hoje = hojeEmDia(agora);
  for (const a of achados) {
    const candidatas = excecoes.entradas.filter(
      (e) =>
        e.cve === a.cve &&
        e.pacote === a.pacote &&
        e.versao === a.versao &&
        e.severidade === a.severidade &&
        e.arquitetura === a.arquitetura &&
        e.baseSo === soTexto &&
        e.baseImagem === opcoes.baseDigest,
    );
    if (candidatas.length === 0 || a.corrigida) continue; // achado com correção disponível nunca é coberto
    const ativa = candidatas.find((e) => efetiva(e, hoje));
    if (ativa) {
      a.status = "coberto";
      a.excecao = ativa.id;
    } else {
      a.status = "excecao-pendente";
      a.excecao = candidatas[0].id;
    }
  }

  const bloqueiam = achados.filter((a) => a.status !== "coberto");
  if (bloquear === "true" && bloqueiam.length > 0) {
    const c = bloqueiam.filter((a) => a.severidade === "CRITICAL").length;
    const h = bloqueiam.length - c;
    const pend = bloqueiam.filter((a) => a.status === "excecao-pendente").length;
    erros.push(
      `${c} CRITICAL e ${h} HIGH sem exceção efetiva (bloqueio ligado; inclui achados sem correção${pend ? `; ${pend} com exceção proposta ainda pendente de aprovação, que não vale` : ""})`,
    );
  }

  return {
    ok: erros.length === 0,
    erros,
    contagem,
    achados,
    resumo: { trivy: rel.Trivy?.Version, criadoEm: rel.CreatedAt, so: soTexto, id: idRelatorio, baseTrivy },
  };
}

const ROTULO_STATUS = {
  bloqueia: "BLOQUEIA (sem exceção)",
  "excecao-pendente": "BLOQUEIA (exceção proposta, pendente de aprovação: não vale)",
  coberto: "coberto por exceção aprovada",
};

function lerOpcional(caminho) {
  try {
    return statSync(caminho).size > 0 ? readFileSync(caminho, "utf8") : "";
  } catch {
    return "";
  }
}

function lerOpcoes(args) {
  const o = {};
  for (let i = 0; i < args.length; i += 2) {
    if (!args[i].startsWith("--") || args[i + 1] === undefined) return { erro: `opção inválida: ${args[i]}` };
    o[args[i].slice(2)] = args[i + 1];
  }
  return { o };
}

function principal(argv) {
  const [caminho, idEsperado, bloquear, ...resto] = argv;
  const saidaResumo = resto[0] && !resto[0].startsWith("--") ? resto.shift() : undefined;
  const { o, erro } = lerOpcoes(resto);
  const uso = "uso: verificar-trivy.mjs <relatorio.json> <id-esperado> <true|false> [saida-resumo.md] --trivy-versao <arq> --package-lock <arq> --base-digest <sha256:...> [--excecoes <arq>]";
  if (!caminho || !idEsperado || bloquear === undefined || erro || !o?.["trivy-versao"] || !o["package-lock"] || !o["base-digest"]) {
    console.error(erro ?? uso);
    return 2;
  }
  const r = avaliar(lerOpcional(caminho), idEsperado, bloquear, {
    baseDigest: o["base-digest"],
    trivyVersao: lerOpcional(o["trivy-versao"]),
    packageLock: lerOpcional(o["package-lock"]),
    excecoes: o.excecoes === undefined ? undefined : lerOpcional(o.excecoes),
  });

  const titulo = !r.ok ? "REPROVADO" : bloquear === "true" ? "APROVADO" : "relatório válido (modo informativo: NÃO aprova a imagem)";
  const linhas = [`### Gate do scan: ${titulo}`];
  if (r.resumo) {
    linhas.push(`- Trivy ${r.resumo.trivy ?? "?"}, relatório de ${r.resumo.criadoEm ?? "?"}, base ${r.resumo.so ?? "não detectada"}`);
    if (r.resumo.baseTrivy) {
      linhas.push(`- Base de vulnerabilidades do Trivy: versão ${r.resumo.baseTrivy.versao}, atualizada em ${r.resumo.baseTrivy.atualizadaEm}, baixada em ${r.resumo.baseTrivy.baixadaEm}`);
    }
    linhas.push(`- ID da imagem no relatório: \`${r.resumo.id ?? "ausente"}\` (esperado \`${idEsperado}\`)`);
    linhas.push(`- Imagem base fixada: \`${o["base-digest"]}\``);
  }
  for (const s of SEVERIDADES) {
    linhas.push(`- ${s}: ${r.contagem[s].total} (com correção disponível: ${r.contagem[s].comCorrecao})`);
  }
  linhas.push(`- Bloqueio por CRITICAL/HIGH: ${bloquear}`);
  if (r.achados.length > 0) {
    linhas.push("", "| Severidade | CVE | Pacote | Versão | Resultado |", "|---|---|---|---|---|");
    for (const a of r.achados) {
      linhas.push(`| ${a.severidade} | ${a.cve} | ${a.pacote} | ${a.versao} | ${ROTULO_STATUS[a.status]}${a.excecao ? ` (${a.excecao})` : ""} |`);
    }
    linhas.push("");
  }
  for (const e of r.erros) linhas.push(`- **Motivo da reprovação:** ${e}`);
  const resumo = linhas.join("\n") + "\n";

  console.log(resumo);
  if (saidaResumo) writeFileSync(saidaResumo, resumo, { flag: "a" });
  return r.ok ? 0 : 1;
}

if (process.argv[1]?.endsWith("verificar-trivy.mjs")) {
  process.exitCode = principal(process.argv.slice(2));
}
