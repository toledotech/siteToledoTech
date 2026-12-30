// Confere, ANTES de qualquer login ou envio, que o environment do GitHub existe e está protegido: revisor obrigatório e
// implantação limitada à branch main. Fail-closed: resposta ausente, malformada ou incompleta reprova.
// Por que existe: se o environment não existir, o GitHub o cria SEM proteção na primeira execução e nada pausaria o envio.
// Este job só chega aqui já "dentro" do environment; se ele estiver sem proteção, esta conferência o reprova antes do login.
// Limites (não é controle independente): não sabe QUEM são os revisores, e quem administra o repositório pode alterar este arquivo e
// o environment. Uma pausa por revisor é uma confirmação deliberada, não revisão independente (conta única).
//
// Uso: node scripts/verificar-environment.mjs <nome> <environment.json> <deployment-branch-policies.json>
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

export function avaliarEnvironment(nome, environment, politicas) {
  const erros = [];
  const objeto = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
  if (!objeto(environment)) return { ok: false, erros: ["resposta do environment ausente ou inválida"] };
  if (environment.name !== nome) erros.push(`o environment retornado não é '${nome}'`);
  const regras = Array.isArray(environment.protection_rules) ? environment.protection_rules : null;
  if (regras === null) erros.push("o environment não informa regras de proteção");
  else {
    const revisores = regras.filter((r) => objeto(r) && r.type === "required_reviewers");
    const comRevisor = revisores.some((r) => Array.isArray(r.reviewers) && r.reviewers.length >= 1);
    if (!comRevisor) erros.push("sem revisor obrigatório (required_reviewers com ao menos um revisor)");
  }
  // Administradores não podem contornar as regras de proteção (can_admins_bypass deve ser exatamente false).
  if (environment.can_admins_bypass !== false) erros.push("administradores podem contornar a proteção (can_admins_bypass deve ser false)");
  const politica = objeto(environment.deployment_branch_policy) ? environment.deployment_branch_policy : null;
  if (politica === null || politica.custom_branch_policies !== true || politica.protected_branches !== false) {
    erros.push("a implantação não está limitada a branches nomeadas (custom_branch_policies deve ser true)");
  }
  const lista = objeto(politicas) && Array.isArray(politicas.branch_policies) ? politicas.branch_policies : null;
  if (lista === null) erros.push("lista de branches permitidas ausente ou inválida");
  else if (lista.length !== 1 || !objeto(lista[0]) || lista[0].name !== "main" || (lista[0].type !== undefined && lista[0].type !== "branch")) {
    erros.push("as branches permitidas devem ser exatamente 'main'");
  }
  return { ok: erros.length === 0, erros };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [nome, arqEnvironment, arqPoliticas] = process.argv.slice(2);
  if (!nome || !arqEnvironment || !arqPoliticas) {
    console.error("uso: node scripts/verificar-environment.mjs <nome> <environment.json> <deployment-branch-policies.json>");
    process.exit(2);
  }
  let resultado;
  try {
    resultado = avaliarEnvironment(nome, JSON.parse(readFileSync(arqEnvironment, "utf8")), JSON.parse(readFileSync(arqPoliticas, "utf8")));
  } catch (erro) {
    resultado = { ok: false, erros: [`não foi possível ler as respostas: ${erro instanceof Error ? erro.message : String(erro)}`] };
  }
  if (!resultado.ok) {
    console.error(`REPROVADO: o environment '${nome}' não está protegido. Nada foi enviado.`);
    for (const e of resultado.erros) console.error(`- ${e}`);
    console.error("Crie/ajuste o environment no GitHub (Settings > Environments) e execute de novo. Não há contorno neste fluxo.");
    process.exit(1);
  }
  console.log(`environment '${nome}': revisor obrigatório e implantação só na main (conferido pela API do GitHub)`);
}
