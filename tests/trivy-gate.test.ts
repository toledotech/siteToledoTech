import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
// @ts-expect-error módulo .mjs sem tipos: o gate roda como script no CI e é importado aqui só para os testes.
import { avaliar } from "../scripts/verificar-trivy.mjs";

type Resultado = { ok: boolean; erros: string[] };

const ID = `sha256:${"a".repeat(64)}`;
const OUTRO_ID = `sha256:${"b".repeat(64)}`;

function vuln(severity: string, fixed?: string) {
  return { VulnerabilityID: "CVE-0000-0000", PkgName: "pacote", InstalledVersion: "1", Severity: severity, ...(fixed ? { FixedVersion: fixed } : {}) };
}

function relatorio(sobrescrever: Record<string, unknown> = {}, vulns: unknown[] = []) {
  return {
    SchemaVersion: 2,
    Trivy: { Version: "0.77.0" },
    CreatedAt: "2026-12-30T03:38:59Z",
    ArtifactType: "container_image",
    Metadata: { OS: { Family: "debian", Name: "12.15" }, ImageID: ID },
    Results: [{ Target: "imagem (debian 12.15)", Class: "os-pkgs", Type: "debian", Vulnerabilities: vulns }],
    ...sobrescrever,
  };
}

const avaliarTexto = (texto: string, id = ID, bloquear = "true") => avaliar(texto, id, bloquear) as Resultado;
const avaliarObj = (obj: unknown, id = ID, bloquear = "true") => avaliarTexto(JSON.stringify(obj), id, bloquear);

test("positivo: relatório íntegro, da imagem certa e sem CRITICAL/HIGH é aprovado", () => {
  const r = avaliarObj(relatorio({}, [vuln("MEDIUM"), vuln("LOW", "1.1")]));
  assert.deepEqual(r.erros, []);
  assert.equal(r.ok, true);
});

test("negativo: relatório ausente, vazio ou só com espaços reprova", () => {
  assert.equal(avaliarTexto("").ok, false);
  assert.equal(avaliarTexto("  \n ").ok, false);
  assert.equal(avaliar(undefined, ID, "true").ok, false);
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

test("negativo: relatório de outra imagem, de outro tipo, de outro esquema ou sem versão reprova", () => {
  assert.equal(avaliarObj(relatorio(), OUTRO_ID).ok, false);
  assert.equal(avaliarObj(relatorio({ Metadata: { OS: { Family: "debian", Name: "12" }, ImageID: OUTRO_ID } })).ok, false);
  assert.equal(avaliarObj(relatorio({ ArtifactType: "filesystem" })).ok, false);
  assert.equal(avaliarObj(relatorio({ SchemaVersion: 1 })).ok, false);
  assert.equal(avaliarObj(relatorio({ Trivy: {} })).ok, false);
  assert.equal(avaliarObj(relatorio({ CreatedAt: "" })).ok, false);
});

test("negativo: HIGH e CRITICAL reprovam, com ou sem correção disponível", () => {
  assert.equal(avaliarObj(relatorio({}, [vuln("HIGH")])).ok, false);
  assert.equal(avaliarObj(relatorio({}, [vuln("HIGH", "2.0")])).ok, false);
  assert.equal(avaliarObj(relatorio({}, [vuln("CRITICAL")])).ok, false);
  assert.equal(avaliarObj(relatorio({}, [vuln("MEDIUM"), vuln("CRITICAL")])).ok, false);
});

test("negativo: achado com Vulnerabilities malformado reprova e severidade desconhecida não vira aprovação de CRITICAL", () => {
  const malformado = relatorio({ Results: [{ Target: "x", Class: "os-pkgs", Vulnerabilities: "texto" }] });
  assert.equal(avaliarObj(malformado).ok, false);
});

test("sem desvio: valor de bloqueio inválido ou ausente reprova, nunca desliga o bloqueio", () => {
  const comHigh = relatorio({}, [vuln("HIGH")]);
  for (const valor of ["", "TRUE", "True", "1", "yes", "false ", "no", undefined as unknown as string]) {
    assert.equal(avaliar(JSON.stringify(comHigh), ID, valor).ok, false, String(valor));
    assert.equal(avaliar(JSON.stringify(relatorio()), ID, valor).ok, false, String(valor));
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

test("a linha de comando devolve código diferente de zero em cada falha e zero só na aprovação", () => {
  const dir = mkdtempSync(join(tmpdir(), "gate-"));
  try {
    const script = new URL("../scripts/verificar-trivy.mjs", import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1");
    const roda = (args: string[]) => spawnSync(process.execPath, [script, ...args], { encoding: "utf8" });
    const bom = join(dir, "bom.json");
    const grave = join(dir, "grave.json");
    const vazio = join(dir, "vazio.json");
    const invalido = join(dir, "invalido.json");
    writeFileSync(bom, JSON.stringify(relatorio()));
    writeFileSync(grave, JSON.stringify(relatorio({}, [vuln("HIGH")])));
    writeFileSync(vazio, "");
    writeFileSync(invalido, "{");
    assert.equal(roda([bom, ID, "true"]).status, 0);
    assert.equal(roda([grave, ID, "true"]).status, 1);
    assert.equal(roda([grave, ID, "false"]).status, 0);
    assert.equal(roda([vazio, ID, "true"]).status, 1);
    assert.equal(roda([invalido, ID, "true"]).status, 1);
    assert.equal(roda([join(dir, "nao-existe.json"), ID, "true"]).status, 1);
    assert.equal(roda([bom, OUTRO_ID, "true"]).status, 1);
    assert.equal(roda([bom, ID]).status, 2);
    assert.equal(roda([bom, ID, "talvez"]).status, 1);
    assert.match(roda([grave, ID, "true"]).stdout, /REPROVADO/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
