import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
// @ts-expect-error módulo .mjs sem tipos: o gate roda como script no CI e é importado aqui só para os testes.
import { avaliar, validarExcecoes } from "../scripts/verificar-trivy.mjs";

type Achado = { cve: string; status: string; excecao?: string };
type Resultado = { ok: boolean; erros: string[]; achados: Achado[] };
type Opcoes = Record<string, unknown>;

const ID = `sha256:${"a".repeat(64)}`;
const OUTRO_ID = `sha256:${"b".repeat(64)}`;
const BASE = `sha256:${"c".repeat(64)}`;
const OUTRA_BASE = `sha256:${"d".repeat(64)}`;
const AGORA = new Date("2026-12-30T12:00:00Z");
const CRIADO = "2026-12-30T11:00:00Z";

function vuln(severity: string, fixed?: string, extra: Record<string, unknown> = {}) {
  return {
    VulnerabilityID: "CVE-2026-0001",
    PkgName: "pacote",
    InstalledVersion: "1.0",
    Severity: severity,
    PkgIdentifier: { PURL: "pkg:deb/debian/pacote@1.0?arch=amd64&distro=debian-12.15" },
    ...(fixed ? { FixedVersion: fixed } : {}),
    ...extra,
  };
}

function relatorio(sobrescrever: Record<string, unknown> = {}, vulns: unknown[] = [], resultadosExtras: unknown[] = null as never) {
  return {
    SchemaVersion: 2,
    Trivy: { Version: "0.77.0" },
    CreatedAt: CRIADO,
    ArtifactType: "container_image",
    Metadata: { OS: { Family: "debian", Name: "12.15" }, ImageID: ID },
    Results: [
      { Target: "imagem (debian 12.15)", Class: "os-pkgs", Type: "debian", Vulnerabilities: vulns },
      ...(resultadosExtras ?? [
        { Target: "Node.js", Class: "lang-pkgs", Type: "node-pkg", Packages: [{ Name: "next", Version: "16.5.2" }, { Name: "react", Version: "19.0.0" }] },
      ]),
    ],
    ...sobrescrever,
  };
}

const LOCK = JSON.stringify({ packages: { "node_modules/next": { version: "16.5.2" } } });
const trivyVersao = (db: Record<string, unknown> = {}, raiz: Record<string, unknown> = {}) =>
  JSON.stringify({ Version: "0.77.0", VulnerabilityDB: { Version: 2, UpdatedAt: "2026-12-30T06:00:00Z", DownloadedAt: "2026-12-30T10:59:00Z", ...db }, ...raiz });

function excecao(sobrescrever: Record<string, unknown> = {}, aprovacao: Record<string, unknown> = {}) {
  return {
    id: "EXC-001",
    cve: "CVE-2026-0001",
    pacote: "pacote",
    versao: "1.0",
    severidade: "HIGH",
    arquitetura: "amd64",
    baseImagem: BASE,
    baseSo: "debian 12.15",
    justificativa: "O componente vulnerável não existe na imagem e o app não executa programas externos.",
    evidencias: ["Verificado na imagem final: o binário vulnerável está ausente."],
    responsavel: "Fábio",
    criadoEm: "2026-12-29",
    validadeMaximaDias: 30,
    aprovacao: { situacao: "aprovada", aprovadoPor: "Fábio", aprovadoEm: "2026-12-30", revisaoAtlasEm: "2026-12-30", expiraEm: "2027-01-15", condicoes: "Aceite condicionado ao hardening efetivo antes da exposição pública.", ...aprovacao },
    ...sobrescrever,
  };
}
const arquivo = (...e: unknown[]) => JSON.stringify({ versao: 1, excecoes: e });
const pendente = { situacao: "pendente", aprovadoPor: null, aprovadoEm: null, revisaoAtlasEm: null, expiraEm: null };

/** Opções completas (como na CLI) com o relógio fixo. */
const completas = (extra: Opcoes = {}): Opcoes => ({ agora: AGORA, baseDigest: BASE, trivyVersao: trivyVersao(), packageLock: LOCK, ...extra });
const avaliarTexto = (texto: string, id = ID, bloquear = "true", opcoes: Opcoes = completas()) => avaliar(texto, id, bloquear, opcoes) as Resultado;
const avaliarObj = (obj: unknown, id = ID, bloquear = "true", opcoes: Opcoes = completas()) => avaliarTexto(JSON.stringify(obj), id, bloquear, opcoes);

test("positivo: relatório íntegro, da imagem certa, com cobertura Node e base do Trivy atual, sem CRITICAL/HIGH, é aprovado", () => {
  const r = avaliarObj(relatorio({}, [vuln("MEDIUM"), vuln("LOW", "1.1"), vuln("UNKNOWN")]));
  assert.deepEqual(r.erros, []);
  assert.equal(r.ok, true);
});

test("negativo: relatório ausente, vazio ou só com espaços reprova", () => {
  assert.equal(avaliarTexto("").ok, false);
  assert.equal(avaliarTexto("  \n ").ok, false);
  assert.equal(avaliar(undefined, ID, "true", completas()).ok, false);
});

test("negativo: JSON inválido ou com estrutura inesperada reprova", () => {
  assert.equal(avaliarTexto("{não é json").ok, false);
  assert.equal(avaliarTexto("[]").ok, false);
  assert.equal(avaliarTexto("null").ok, false);
  assert.equal(avaliarTexto('"texto"').ok, false);
});

test("negativo: scan que 'terminou' sem cobrir a base (sem Results, sem os-pkgs, sem SO) reprova", () => {
  assert.equal(avaliarObj(relatorio({ Results: undefined })).ok, false);
  assert.equal(avaliarObj(relatorio({ Results: [] })).ok, false);
  assert.equal(avaliarObj(relatorio({ Results: [{ Target: "Node.js", Class: "lang-pkgs" }] })).ok, false);
  assert.equal(avaliarObj(relatorio({ Metadata: { ImageID: ID } })).ok, false);
});

test("negativo: relatório de outra imagem, de outro tipo, de outro esquema, sem versão ou com data ruim reprova", () => {
  assert.equal(avaliarObj(relatorio(), OUTRO_ID).ok, false);
  assert.equal(avaliarObj(relatorio({ ArtifactType: "filesystem" })).ok, false);
  assert.equal(avaliarObj(relatorio({ SchemaVersion: 1 })).ok, false);
  assert.equal(avaliarObj(relatorio({ Trivy: {} })).ok, false);
  assert.equal(avaliarObj(relatorio({ CreatedAt: "" })).ok, false);
  assert.equal(avaliarObj(relatorio({ CreatedAt: "ontem" })).ok, false);
  assert.equal(avaliarObj(relatorio({ CreatedAt: "2027-01-05T00:00:00Z" })).ok, false, "data no futuro");
  assert.equal(avaliarObj(relatorio({ CreatedAt: "2026-12-20T00:00:00Z" })).ok, false, "relatório antigo");
});

test("negativo: HIGH e CRITICAL reprovam, com ou sem correção disponível", () => {
  assert.equal(avaliarObj(relatorio({}, [vuln("HIGH")])).ok, false);
  assert.equal(avaliarObj(relatorio({}, [vuln("HIGH", "2.0")])).ok, false);
  assert.equal(avaliarObj(relatorio({}, [vuln("CRITICAL")])).ok, false);
  assert.equal(avaliarObj(relatorio({}, [vuln("MEDIUM"), vuln("CRITICAL")])).ok, false);
});

test("negativo: entradas malformadas reprovam (Results, Vulnerabilities, severidade, campos obrigatórios)", () => {
  assert.equal(avaliarObj(relatorio({ Results: [{ Target: "x", Class: "os-pkgs", Vulnerabilities: "texto" }] })).ok, false);
  assert.equal(avaliarObj(relatorio({}, [], [null])).ok, false);
  assert.equal(avaliarObj(relatorio({}, [], ["texto"])).ok, false);
  assert.equal(avaliarObj(relatorio({}, [], [{ Class: "lang-pkgs" }])).ok, false);
  assert.equal(avaliarObj(relatorio({}, [null])).ok, false);
  assert.equal(avaliarObj(relatorio({}, ["x"])).ok, false);
  assert.equal(avaliarObj(relatorio({}, [vuln("MEDIUM", undefined, { VulnerabilityID: "" })])).ok, false);
  assert.equal(avaliarObj(relatorio({}, [vuln("MEDIUM", undefined, { PkgName: undefined })])).ok, false);
  assert.equal(avaliarObj(relatorio({}, [vuln("MEDIUM", undefined, { InstalledVersion: "" })])).ok, false);
  assert.equal(avaliarObj(relatorio({}, [vuln("MEDIUM", undefined, { FixedVersion: 3 })])).ok, false);
});

test("severidade: UNKNOWN é legítima; qualquer outro valor (ou ausente) reprova e não vira aprovação de CRITICAL", () => {
  assert.equal(avaliarObj(relatorio({}, [vuln("UNKNOWN")])).ok, true);
  for (const s of ["SEVERE", "high", "", "Critical"]) assert.equal(avaliarObj(relatorio({}, [vuln(s)])).ok, false, s);
  assert.equal(avaliarObj(relatorio({}, [vuln("MEDIUM", undefined, { Severity: undefined })])).ok, false);
});

test("sem desvio: valor de bloqueio inválido ou ausente reprova, nunca desliga o bloqueio", () => {
  const comHigh = relatorio({}, [vuln("HIGH")]);
  for (const valor of ["", "TRUE", "True", "1", "yes", "false ", "no", undefined as unknown as string]) {
    assert.equal(avaliar(JSON.stringify(comHigh), ID, valor, completas()).ok, false, String(valor));
    assert.equal(avaliar(JSON.stringify(relatorio()), ID, valor, completas()).ok, false, String(valor));
  }
});

test("modo informativo (false) não reprova por HIGH, mas continua exigindo relatório íntegro da imagem certa", () => {
  assert.equal(avaliarObj(relatorio({}, [vuln("HIGH"), vuln("CRITICAL")]), ID, "false").ok, true);
  assert.equal(avaliarTexto("", ID, "false").ok, false);
  assert.equal(avaliarObj(relatorio(), OUTRO_ID, "false").ok, false);
  assert.equal(avaliarObj(relatorio({ Results: [] }), ID, "false").ok, false);
});

test("negativo: ID esperado inválido reprova", () => {
  assert.equal(avaliarObj(relatorio(), "sha256:curto").ok, false);
  assert.equal(avaliarObj(relatorio(), "").ok, false);
});

test("cobertura Node: sem node-pkg, sem o next ou com versão diferente do package-lock reprova", () => {
  assert.equal(avaliarObj(relatorio({}, [], [])).ok, false, "sem resultado Node");
  assert.equal(avaliarObj(relatorio({}, [], [{ Target: "Node.js", Class: "lang-pkgs", Type: "node-pkg" }])).ok, false, "sem lista de pacotes");
  assert.equal(avaliarObj(relatorio({}, [], [{ Target: "Node.js", Class: "lang-pkgs", Type: "node-pkg", Packages: [{ Name: "react", Version: "19.0.0" }] }])).ok, false);
  assert.equal(avaliarObj(relatorio({}, [], [{ Target: "Node.js", Class: "lang-pkgs", Type: "node-pkg", Packages: [{ Name: "next", Version: "15.0.0" }] }])).ok, false);
  assert.equal(avaliarObj(relatorio(), ID, "true", completas({ packageLock: "{}" })).ok, false, "lock sem next");
  assert.equal(avaliarObj(relatorio(), ID, "true", completas({ packageLock: "" })).ok, false, "lock vazio");
});

test("base de vulnerabilidades do Trivy: ausente, inválida, de outra versão do Trivy, antiga ou posterior ao relatório reprova", () => {
  const caso = (tv: string) => avaliarObj(relatorio(), ID, "true", completas({ trivyVersao: tv })).ok;
  assert.equal(caso(""), false);
  assert.equal(caso("{"), false);
  assert.equal(caso(JSON.stringify({ Version: "0.77.0" })), false, "sem VulnerabilityDB");
  assert.equal(caso(trivyVersao({ Version: 1 })), false);
  assert.equal(caso(trivyVersao({ UpdatedAt: "nunca" })), false);
  assert.equal(caso(trivyVersao({ DownloadedAt: undefined })), false);
  assert.equal(caso(trivyVersao({}, { Version: "0.70.0" })), false, "outro Trivy");
  assert.equal(caso(trivyVersao({ UpdatedAt: "2026-12-20T00:00:00Z" })), false, "base antiga");
  assert.equal(caso(trivyVersao({ UpdatedAt: "2026-12-31T00:00:00Z" })), false, "base posterior ao relatório");
});

test("exceções: arquivo malformado, sem evidência, sem responsável, com validade acima de 30 dias ou duplicado reprova", () => {
  const caso = (arq: string) => avaliarObj(relatorio({}, [vuln("HIGH")]), ID, "true", completas({ excecoes: arq }));
  assert.equal(caso("").ok, false);
  assert.equal(caso("{").ok, false);
  assert.equal(caso(JSON.stringify({ versao: 2, excecoes: [] })).ok, false);
  assert.equal(caso(arquivo(excecao({ evidencias: [] }))).ok, false, "sem evidência");
  assert.equal(caso(arquivo(excecao({ evidencias: ["curta"] }))).ok, false);
  assert.equal(caso(arquivo(excecao({ justificativa: "curta" }))).ok, false);
  assert.equal(caso(arquivo(excecao({ responsavel: "Outra pessoa" }))).ok, false);
  assert.equal(caso(arquivo(excecao({}, { aprovadoPor: "ATLAS" }))).ok, false, "aprovada por quem não é o responsável");
  assert.equal(caso(arquivo(excecao({}, { expiraEm: "2027-02-15" }))).ok, false, "mais de 30 dias");
  assert.equal(caso(arquivo(excecao({}, { revisaoAtlasEm: null }))).ok, false, "sem revisão do ATLAS");
  assert.equal(caso(arquivo(excecao({}, { condicoes: undefined }))).ok, false, "sem condições do aceite");
  assert.equal(caso(arquivo(excecao({ validadeMaximaDias: 90 }))).ok, false);
  assert.equal(caso(arquivo(excecao({ cve: "xyz" }))).ok, false);
  assert.equal(caso(arquivo(excecao({ severidade: "MEDIUM" }))).ok, false);
  assert.equal(caso(arquivo(excecao(), excecao({ id: "EXC-002" }))).ok, false, "duplicada");
  assert.equal(caso(arquivo(excecao({}, { situacao: "talvez" }))).ok, false);
});

test("datas: calendário real, cronologia proposta -> revisão -> aceite e limite inclusivo de 30 dias", () => {
  const ok = (ap: Record<string, unknown>, extra: Record<string, unknown> = {}) => (validarExcecoes(arquivo(excecao(extra, ap)), AGORA) as { erros: string[] }).erros;
  assert.deepEqual(ok({ aprovadoEm: "2026-12-30", expiraEm: "2027-01-28" }), [], "30 dias contando o dia do aceite");
  assert.notDeepEqual(ok({ aprovadoEm: "2026-12-30", expiraEm: "2027-01-29" }), [], "31 dias inclusivos");
  assert.notDeepEqual(ok({ expiraEm: "2027-02-30" }), [], "dia inexistente");
  assert.notDeepEqual(ok({ aprovadoEm: "2026-02-30" }), [], "aceite em dia inexistente");
  assert.notDeepEqual(ok({ revisaoAtlasEm: "2026-13-01" }), [], "mês inexistente");
  assert.notDeepEqual(ok({ revisaoAtlasEm: "30/12/2026" }), [], "formato inválido");
  assert.notDeepEqual(ok({ revisaoAtlasEm: "2026-12-31", aprovadoEm: "2026-12-31" }), [], "revisão do ATLAS no futuro");
  assert.notDeepEqual(ok({ aprovadoEm: "2026-12-29", revisaoAtlasEm: "2026-12-30" }), [], "aceite antes da revisão do ATLAS");
  assert.notDeepEqual(ok({}, { criadoEm: "2026-12-31" }), [], "revisão antes da proposta");
  assert.notDeepEqual(ok({ aprovadoEm: "2027-01-02", revisaoAtlasEm: "2026-12-30", expiraEm: "2027-01-20" }), [], "aceite no futuro");
  assert.notDeepEqual(ok({ expiraEm: "2026-12-29" }), [], "validade anterior ao aceite / vencida");
});

test("exceção pendente nunca desbloqueia: o achado continua bloqueando e aparece como pendente", () => {
  const r = avaliarObj(relatorio({}, [vuln("HIGH")]), ID, "true", completas({ excecoes: arquivo(excecao({}, pendente)) }));
  assert.equal(r.ok, false);
  assert.equal(r.achados[0]?.status, "excecao-pendente");
  assert.match(r.erros.join(" "), /pendente/);
  const mal = avaliarObj(relatorio({}, [vuln("HIGH")]), ID, "true", completas({ excecoes: arquivo(excecao({}, { ...pendente, aprovadoPor: "Fábio" })) }));
  assert.equal(mal.ok, false, "pendente com campos de aprovação preenchidos");
});

test("exceção vencida reprova (e não cobre)", () => {
  const r = avaliarObj(relatorio({}, [vuln("HIGH")]), ID, "true", completas({ excecoes: arquivo(excecao({}, { aprovadoEm: "2026-11-01", expiraEm: "2026-11-30" })) }));
  assert.equal(r.ok, false);
  assert.match(r.erros.join(" "), /VENCIDA/);
});

test("positivo controlado: exceção aprovada e válida cobre exatamente o achado correspondente", () => {
  const r = avaliarObj(relatorio({}, [vuln("HIGH")]), ID, "true", completas({ excecoes: arquivo(excecao()) }));
  assert.deepEqual(r.erros, []);
  assert.equal(r.ok, true);
  assert.deepEqual(r.achados.map((a) => [a.status, a.excecao]), [["coberto", "EXC-001"]]);
});

test("a exceção não cobre achado novo, outra versão, outro pacote, outra severidade, outra arquitetura ou outro CVE", () => {
  const arq = arquivo(excecao());
  const com = (v: unknown[]) => avaliarObj(relatorio({}, v), ID, "true", completas({ excecoes: arq }));
  assert.equal(com([vuln("HIGH"), vuln("HIGH", undefined, { VulnerabilityID: "CVE-2026-0002" })]).ok, false, "achado novo");
  assert.equal(com([vuln("HIGH", undefined, { InstalledVersion: "1.1" })]).ok, false, "versão divergente");
  assert.equal(com([vuln("HIGH", undefined, { PkgName: "outro" })]).ok, false, "pacote divergente");
  assert.equal(com([vuln("CRITICAL")]).ok, false, "severidade divergente");
  assert.equal(com([vuln("HIGH", undefined, { PkgIdentifier: { PURL: "pkg:deb/debian/pacote@1.0?arch=arm64" } })]).ok, false, "arquitetura divergente");
  assert.equal(com([vuln("HIGH", undefined, { PkgIdentifier: undefined })]).ok, false, "sem arquitetura no relatório");
});

test("a exceção não vale para outra base (digest ou SO) nem para achado com correção disponível", () => {
  const arq = arquivo(excecao());
  assert.equal(avaliarObj(relatorio({}, [vuln("HIGH")]), ID, "true", completas({ excecoes: arq, baseDigest: OUTRA_BASE })).ok, false, "digest da base mudou");
  assert.equal(avaliarObj(relatorio({ Metadata: { OS: { Family: "debian", Name: "12.16" }, ImageID: ID } }, [vuln("HIGH")]), ID, "true", completas({ excecoes: arq })).ok, false, "versão do SO mudou");
  const comCorrecao = avaliarObj(relatorio({}, [vuln("HIGH", "1.0-1")]), ID, "true", completas({ excecoes: arq }));
  assert.equal(comCorrecao.ok, false, "correção disponível sempre bloqueia");
  assert.equal(comCorrecao.achados[0]?.status, "bloqueia");
});

/** Aceite expresso de Fábio (30/12/2026) para exatamente estas 12 entradas; qualquer outra mudança no arquivo reprova este teste. */
const ACEITAS = [
  ["EXC-001", "CVE-2023-45853", "zlib1g", "1:1.2.13.dfsg-1+deb12u1", "CRITICAL", "amd64"],
  ["EXC-002", "CVE-2026-146838", "libc6", "2.36-9+deb12u15", "HIGH", "amd64"],
  ["EXC-003", "CVE-2026-146838", "libc-bin", "2.36-9+deb12u15", "HIGH", "amd64"],
  ["EXC-004", "CVE-2025-69720", "libtinfo6", "6.4-4", "HIGH", "amd64"],
  ["EXC-005", "CVE-2025-69720", "ncurses-base", "6.4-4", "HIGH", "all"],
  ["EXC-006", "CVE-2025-69720", "ncurses-bin", "6.4-4", "HIGH", "amd64"],
  ["EXC-007", "CVE-2026-91094", "dpkg", "1.21.23", "HIGH", "amd64"],
  ["EXC-008", "CVE-2026-41992", "gzip", "1.12-1", "HIGH", "amd64"],
  ["EXC-009", "CVE-2026-54369", "libacl1", "2.3.1-3", "HIGH", "amd64"],
  ["EXC-010", "CVE-2026-16742", "libsystemd0", "252.39-1~deb12u2", "HIGH", "amd64"],
  ["EXC-011", "CVE-2026-16742", "libudev1", "252.39-1~deb12u2", "HIGH", "amd64"],
  ["EXC-012", "CVE-2026-9538", "perl-base", "5.36.0-7+deb12u4", "HIGH", "amd64"],
] as const;
const BASE_DOCKERFILE = "sha256:57701ab7c5e907b8a28c043c4ae5dad66156fc2016bc05602f07d688cf2c0202";
type EntradaArquivo = { id: string; cve: string; pacote: string; versao: string; severidade: string; arquitetura: string; baseImagem: string; baseSo: string; aprovacao: Record<string, unknown> };
const textoRepo = () => readFileSync(new URL("../security/trivy-excecoes.json", import.meta.url), "utf8");
const entradasRepo = () => (validarExcecoes(textoRepo(), AGORA) as { erros: string[]; entradas: EntradaArquivo[] });

test("trava: o arquivo do repositório contém exatamente as 12 exceções aceitas por Fábio, com as datas do aceite", () => {
  const v = entradasRepo();
  assert.deepEqual(v.erros, []);
  assert.deepEqual(v.entradas.map((e) => [e.id, e.cve, e.pacote, e.versao, e.severidade, e.arquitetura]), ACEITAS.map((a) => [...a]));
  for (const e of v.entradas) {
    assert.equal(e.baseImagem, BASE_DOCKERFILE);
    assert.equal(e.baseSo, "debian 12.15");
    assert.deepEqual(
      { ...e.aprovacao, condicoes: typeof e.aprovacao.condicoes },
      { situacao: "aprovada", aprovadoPor: "Fábio", aprovadoEm: "2026-12-30", revisaoAtlasEm: "2026-12-30", expiraEm: "2027-01-28", condicoes: "string" },
      e.id,
    );
  }
  const dockerfile = readFileSync(new URL("../Dockerfile", import.meta.url), "utf8");
  assert.equal(/^ARG NODE_IMAGE=\S+@(sha256:[0-9a-f]{64})$/m.exec(dockerfile)?.[1], BASE_DOCKERFILE, "base do Dockerfile igual à base aceita");
});

/** Relatório sintético com exatamente os 12 achados da lista aceita (mesmo formato do Trivy), para exercitar o arquivo REAL. */
function relatorioDaLista(extra: Record<string, unknown>[] = [], editar?: (v: Record<string, unknown>) => void) {
  const vulns = ACEITAS.map(([, cve, pacote, versao, sev, arq]) => {
    const v: Record<string, unknown> = { VulnerabilityID: cve, PkgName: pacote, InstalledVersion: versao, Severity: sev, PkgIdentifier: { PURL: `pkg:deb/debian/${pacote}@${versao}?arch=${arq}&distro=debian-12.15` } };
    return v;
  });
  if (editar) editar(vulns[0]!);
  return relatorio({}, [...vulns, ...extra]);
}
const comListaReal = (rel: unknown, extra: Opcoes = {}) => avaliarObj(rel, ID, "true", completas({ excecoes: textoRepo(), baseDigest: BASE_DOCKERFILE, ...extra }));

test("lista real aceita: cobre exatamente os 12 achados e o gate aprova (1 CRITICAL + 11 HIGH cobertos, 0 sem cobertura)", () => {
  const r = comListaReal(relatorioDaLista());
  assert.deepEqual(r.erros, []);
  assert.equal(r.ok, true);
  assert.equal(r.achados.length, 12);
  assert.ok(r.achados.every((a) => a.status === "coberto"));
});

test("lista real aceita: nova CVE grave, correção disponível, base divergente e relatório inválido continuam bloqueando", () => {
  const nova = { VulnerabilityID: "CVE-2026-99999", PkgName: "openssl", InstalledVersion: "3.0.0", Severity: "HIGH", PkgIdentifier: { PURL: "pkg:deb/debian/openssl@3.0.0?arch=amd64" } };
  const r = comListaReal(relatorioDaLista([nova]));
  assert.equal(r.ok, false, "nova CVE grave");
  assert.equal(r.achados.filter((a) => a.status === "coberto").length, 12);
  assert.equal(comListaReal(relatorioDaLista([], (v) => (v.FixedVersion = "1:1.2.13.dfsg-1+deb12u2"))).ok, false, "correção disponível");
  assert.equal(comListaReal(relatorioDaLista(), { baseDigest: OUTRA_BASE }).ok, false, "base divergente");
  assert.equal(comListaReal(relatorioDaLista([], (v) => (v.InstalledVersion = "1:1.2.14"))).ok, false, "versão divergente");
  assert.equal(comListaReal("{ relatório truncado").ok, false, "relatório inválido");
  // Limite inclusivo: em 28/01/2027 (30º dia, contando 30/12) ainda vale; em 29/01/2027 vence.
  const em = (dia: string, hora: string) =>
    avaliarObj({ ...relatorioDaLista(), CreatedAt: `${dia}T${hora}:00:00Z` }, ID, "true", completas({ excecoes: textoRepo(), baseDigest: BASE_DOCKERFILE, agora: new Date(`${dia}T23:00:00Z`), trivyVersao: trivyVersao({ UpdatedAt: `${dia}T06:00:00Z`, DownloadedAt: `${dia}T${hora}:00:00Z` }) }));
  assert.equal(em("2027-01-28", "22").ok, true, "último dia de validade");
  const vencida = em("2027-01-29", "01");
  assert.equal(vencida.ok, false, "exceções vencidas em 29/01/2027");
  assert.match(vencida.erros.join(" "), /VENCIDA/);
});

test("a linha de comando devolve código diferente de zero em cada falha e zero só na aprovação", () => {
  const dir = mkdtempSync(join(tmpdir(), "gate-"));
  try {
    const script = new URL("../scripts/verificar-trivy.mjs", import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1");
    const agoraReal = new Date();
    const criado = new Date(agoraReal.getTime() - 60_000).toISOString();
    const dia = (n: number) => new Date(agoraReal.getTime() + n * 86_400_000).toISOString().slice(0, 10);
    const grava = (nome: string, conteudo: string) => {
      const p = join(dir, nome);
      writeFileSync(p, conteudo);
      return p;
    };
    const bom = grava("bom.json", JSON.stringify(relatorio({ CreatedAt: criado })));
    const grave = grava("grave.json", JSON.stringify(relatorio({ CreatedAt: criado }, [vuln("HIGH")])));
    const vazio = grava("vazio.json", "");
    const invalido = grava("invalido.json", "{");
    const lock = grava("lock.json", LOCK);
    const tv = grava("tv.json", trivyVersao({ UpdatedAt: new Date(agoraReal.getTime() - 3_600_000).toISOString(), DownloadedAt: criado }));
    const aprovada = grava("exc-ok.json", arquivo(excecao({ criadoEm: dia(-1) }, { aprovadoEm: dia(-1), revisaoAtlasEm: dia(-1), expiraEm: dia(10) })));
    const pend = grava("exc-pend.json", arquivo(excecao({ criadoEm: dia(-1) }, pendente)));
    const opcoes = ["--trivy-versao", tv, "--package-lock", lock, "--base-digest", BASE];
    const roda = (args: string[]) => spawnSync(process.execPath, [script, ...args], { encoding: "utf8" });
    assert.equal(roda([bom, ID, "true", ...opcoes]).status, 0);
    assert.equal(roda([grave, ID, "true", ...opcoes]).status, 1);
    assert.equal(roda([grave, ID, "false", ...opcoes]).status, 0);
    assert.equal(roda([grave, ID, "true", ...opcoes, "--excecoes", aprovada]).status, 0, "exceção aprovada cobre");
    assert.equal(roda([grave, ID, "true", ...opcoes, "--excecoes", pend]).status, 1, "exceção pendente não cobre");
    assert.equal(roda([grave, ID, "true", ...opcoes, "--excecoes", join(dir, "nao-existe.json")]).status, 1, "arquivo de exceções ausente");
    assert.equal(roda([vazio, ID, "true", ...opcoes]).status, 1);
    assert.equal(roda([invalido, ID, "true", ...opcoes]).status, 1);
    assert.equal(roda([join(dir, "nao-existe.json"), ID, "true", ...opcoes]).status, 1);
    assert.equal(roda([bom, OUTRO_ID, "true", ...opcoes]).status, 1);
    assert.equal(roda([bom, ID, "true", "--trivy-versao", join(dir, "nao-existe.json"), "--package-lock", lock, "--base-digest", BASE]).status, 1, "sem evidência da base do Trivy");
    assert.equal(roda([bom, ID]).status, 2);
    assert.equal(roda([bom, ID, "true"]).status, 2, "sem as opções obrigatórias");
    assert.equal(roda([bom, ID, "true", "--trivy-versao", tv, "--package-lock", lock]).status, 2, "sem o digest da base");
    assert.equal(roda([bom, ID, "talvez", ...opcoes]).status, 1);
    const saida = roda([grave, ID, "true", ...opcoes, "--excecoes", pend]).stdout;
    assert.match(saida, /REPROVADO/);
    assert.match(saida, /pendente de aprovação/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
