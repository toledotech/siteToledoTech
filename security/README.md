# Exceções de vulnerabilidades da imagem (SITE-007)

Este diretório guarda as exceções individualizadas para os achados CRITICAL/HIGH do scan da imagem de produção
(`trivy-excecoes.json`). Em **30/12/2026** Fábio aceitou expressamente **EXC-001 a EXC-012**, conforme o parecer individualizado do
ATLAS, com validade **até 28/01/2027 (inclusive, UTC; 30 dias de calendário contando o dia do aceite)** ou até mudança de base,
versão, arquitetura ou surgimento de correção, o que ocorrer primeiro. Sem renovação automática. O aceite é **condicionado às
proteções obrigatórias de produção** (hardening efetivo antes de qualquer exposição pública, abaixo): o risco residual não é zero e
a implementação operacional **não** foi verificada. O aceite não autoriza merge, publicação, deploy nem mudança de infraestrutura.

## Como o gate trata as exceções

O veredito é de `scripts/verificar-trivy.mjs` (fail-closed). O relatório bruto do Trivy **nunca é filtrado**: ele é guardado como
artefato do CI, com a cópia do arquivo de exceções usado. Não existe `ignore-unfixed` global nem `.trivyignore`.

Um achado CRITICAL/HIGH só deixa de bloquear se existir uma exceção **efetiva** com o mesmo:

- CVE, pacote, versão instalada, severidade e arquitetura (lida do PURL do relatório);
- digest da imagem base (o `ARG NODE_IMAGE` fixado no `Dockerfile`) e sistema operacional (`debian 12.15`).

E a exceção só é efetiva se:

- `aprovacao.situacao` for `aprovada`, com `aprovadoPor` igual a Fábio, `condicoes` do aceite, `aprovadoEm` e `revisaoAtlasEm` preenchidos, em dias reais do calendário e em ordem (proposta ≤ revisão do ATLAS ≤ aceite ≤ hoje);
- `expiraEm` não estiver vencida e o intervalo, **contando o dia do aceite**, for de no máximo 30 dias (aceite em 30/12 vale até 28/01);
- o achado **não tiver correção disponível** (se o Debian publicar versão corrigida, o achado volta a bloquear).

O que **reprova** o gate (mesmo com bloqueio desligado): arquivo de exceções ausente, vazio, malformado ou duplicado; exceção sem
justificativa ou sem evidência; responsável diferente de Fábio; validade acima de 30 dias; exceção aprovada e vencida; exceção
pendente com campos de aprovação preenchidos. O que **continua bloqueando**: exceção pendente, achado novo, versão ou pacote
diferente, base trocada (digest ou versão do Debian), exceção de severidade diferente, achado com correção disponível.

Outras validações do gate: JSON íntegro e entradas bem formadas (`Results`, `Vulnerabilities`, severidade conhecida; `UNKNOWN`
é legítima), ID da imagem igual ao do tar escaneado, data do relatório recente, **evidência da versão e da atualização da base do
Trivy** (`trivy version --format json`: esquema 2 e atualizada até 3 dias antes do scan) e **cobertura do app Node** (resultado
`node-pkg` com o `next` na versão do `package-lock.json`).

## Lista aceita (12 achados, 8 CVEs; EXC-001 a EXC-012, aceitas em 30/12/2026)

Base: `node:24-bookworm-slim@sha256:57701ab7…0202` (Debian 12.15, amd64). Nenhum dos 12 tem correção disponível no Debian 12. Em todos
os casos, a imagem final roda como `uid 1000` (`node`), sem capacidades (`CapEff` e `CapBnd` zerados), com PID 1 igual ao `node`,
e o app não referencia `child_process` nem `iconv`.

| Exceção | CVE | Pacote (versão) | Por que não se aplica ao site (resumo; evidência completa no JSON) | Risco residual |
|---|---|---|---|---|
| EXC-001 | CVE-2023-45853 (CRITICAL) | zlib1g (1:1.2.13.dfsg-1+deb12u1) | MiniZip não é compilado no zlib do Debian 12 (nota do tracker `ignored`); `libz.so.1.2.13` não tem os símbolos `zipOpen*`; o Node usa o zlib embutido | Nenhum identificado |
| EXC-002, EXC-003 | CVE-2026-146838 (HIGH) | libc6, libc-bin (2.36-9+deb12u15) | Só a locale `yi_US` usa CP1255 (CP1258 não tem locale); a imagem só tem C, C.utf8 e POSIX, sem `/usr/share/i18n` e sem `LANG`/`LC_*` | Módulos `CP1255.so`/`CP1258.so` e o `iconv` existem; só alcançáveis por quem tem shell no contêiner |
| EXC-004, 005, 006 | CVE-2025-69720 (HIGH) | libtinfo6, ncurses-base, ncurses-bin (6.4-4) | O defeito é do utilitário `infocmp`, que nenhum processo executa; o Node não liga `libtinfo` | `infocmp` existe; só por quem tem shell |
| EXC-007 | CVE-2026-91094 (HIGH) | dpkg (1.21.23) | Exige `dpkg-source` (pacote-fonte quilt), ausente | Nenhum identificado |
| EXC-008 | CVE-2026-41992 (HIGH) | gzip (1.12-1) | Exige `gzip -d` com arquivo LZW seguido de LZH; o site não chama o `gzip` (a compressão HTTP usa o zlib do Node) | `gzip` existe; só por quem tem shell |
| EXC-009 | CVE-2026-54369 (HIGH) | libacl1 (2.3.1-3) | Exige **chamador privilegiado** com caminho controlado pelo atacante; o app roda sem privilégio, `getfacl`/`setfacl` não existem e nenhum binário SUID/SGID liga a libacl (só `cp`, `install`, `mv`, `sed`, `tar`); sem ACL nos mounts | `cp`/`mv`/`tar` rodados como root sobre diretório controlável pelo app (por exemplo `docker exec` como root) |
| EXC-010, EXC-011 | CVE-2026-16742 (HIGH) | libsystemd0, libudev1 (252.39-1~deb12u2) | O defeito é do `systemd-homed`, ausente (sem `homectl` nem unidades); o contêiner não roda systemd | Nenhum identificado |
| EXC-012 | CVE-2026-9538 (HIGH) | perl-base (5.36.0-7+deb12u4) | `Archive::Tar` não existe na imagem (só `perl-base`); o efeito é exaustão de memória; o site não executa Perl | Nenhum identificado |

Os "riscos residuais" dependem dos requisitos de hardening abaixo (sem shell exposto, sem `docker exec` como root).

## Como renovar ou mudar (nova decisão de Fábio, depois da revisão do ATLAS)

- Não há renovação automática. Antes de 28/01/2027, reconferir os advisories do Debian e o scan e, se Fábio decidir de novo, registrar
  em commit próprio novas datas (aceite, revisão do ATLAS e validade), mantendo escopo, justificativas e evidências.
- O teste `trava` em `tests/trivy-gate.test.ts` fixa as 12 entradas aceitas e as datas: qualquer outra mudança no arquivo
  (nova exceção, outro pacote, outra data) o reprova e exige revisão explícita.
- Trocar o digest da base, a versão do Debian ou surgir correção disponível invalida o que não bater: o gate volta a bloquear.
- O registro de aprovação é controle processual versionado (revisão de PR), não autenticação independente.

## Requisitos de hardening operacional antes de expor a imagem de produção

Sem eles, os riscos residuais acima deixam de estar mitigados. Não foram aplicados nem alterados nesta etapa (sem acesso à VPS):

- processo `nonroot` (a imagem já usa `USER node`, uid 1000) e `no-new-privileges`;
- sistema de arquivos somente leitura, com `tmpfs` apenas onde necessário (`/tmp`; o cache do Next fica em `/app/.next/cache`);
- `cap-drop ALL` (nenhuma capacidade adicionada);
- nenhuma porta do host além da exposta pelo proxy e nenhum acesso ao socket do Docker;
- sem `docker exec` como root nem volumes graváveis compartilhados com o app;
- se o EasyPanel não suportar algum item, decidir uma alternativa segura antes de expor; não presumir a mitigação.

O teste de fumaça do CI (`scripts/smoke-container.sh`) já sobe o contêiner com sistema de arquivos somente leitura, `tmpfs` em `/tmp` e
`/app/.next/cache`, `--cap-drop ALL`, `no-new-privileges` e limites de memória e CPU, e passa. Isso **não** prova a configuração da VPS.

## Atualização futura da homologação (arquivos e cache)

A homologação em uso roda a imagem anterior à remoção do npm e às novas capturas. Ao atualizar, em implantação protegida e
com autorização: nova imagem (digest novo), conferir que os arquivos novos são servidos (`inicio.webp` e `servicos.webp` da Toledo
Terraplanagem) e tratar o cache do otimizador de imagens do Next (`/_next/image` responde `Cache-Control: public, max-age=14400`
e guarda em `.next/cache/images`; contêiner novo começa sem esse cache, mas navegadores e o proxy podem manter a versão antiga
por até 4 horas). Preferir nomes de arquivo versionados nas imagens ou invalidar o cache sob autorização.

## Limites conhecidos

- O digest da base vem do `Dockerfile` (é o que o build usa); o relatório do Trivy não carrega o digest da base.
- Um scanner que falha de verdade não foi testado: nesse caso o runner derruba o job antes do gate.
- O fluxo de produção só roda na `main`; no PR, o scan de produção é informativo e o gate valida o relatório.
- O gate não prova a configuração do runtime real: a verificação do hardening está em `security/verificacao-hardening.md`.
- Na promoção, exigir build com a base fixada, sem override do `NODE_IMAGE`, na mesma execução do scan, com hash e identidade do tar aprovado.

## Outros documentos desta pasta e do plano de produção

- `verificacao-hardening.md` e `../scripts/verificar-hardening.sh`: conferência somente leitura do hardening efetivo (condição das exceções).
- `privacidade-levantamento.md`: fatos técnicos verificados e pendências do operador para a política de privacidade.
- `../deploy/producao.md`: promoção, implantação no EasyPanel, DNS/TLS e reversão (preparado, nada executado).
