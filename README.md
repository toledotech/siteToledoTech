# Site ToledoTech

Site institucional da ToledoTech: Next.js 16, React 19, TypeScript e Tailwind CSS 4.

## Requisitos

Node.js 22.18 ou superior (os testes executam TypeScript direto) e npm 10 ou superior.

Versão de referência: Node 24, registrada em `.nvmrc` e usada pelo CI (`setup-node` lê esse arquivo).
Lint, typecheck, testes e build foram executados e passaram em Node 22.18.0 (piso do `engines`),
24.24.0 e 26.15.1 em 20/12/2026. Para trocar a versão do CI, altere só o `.nvmrc`.

## Homologação local

```bash
npm ci
npm run build
npm run start
```

Abra `http://localhost:3000`. Para desenvolvimento, `npm run dev`.
No Windows, se o PowerShell bloquear `npm.ps1`, use `npm.cmd`.

## Verificações

```bash
npm run lint
npm run typecheck
npm test
npm run build
npm audit
```

## Imagem Docker

O `Dockerfile` gera uma imagem enxuta (Next.js em modo `standalone`, usuário sem privilégios, healthcheck). O build deve rodar
no GitHub Actions (`.github/workflows/docker-image.yml`), não na VPS: 1 vCPU e 2 GB de RAM são justos para compilar o Next.
O fluxo atual só constrói as imagens e roda `scripts/smoke-container.sh`; **não publica imagem em registro e não faz deploy**.
O workflow roda em todo pull request (sem filtro de caminhos, porque o build usa o repositório inteiro) e também manualmente.

```bash
# homologação (padrão: site bloqueado para buscadores, avisos visíveis)
docker build -t toledotech-site:local .
# produção (imagem própria: as variáveis NEXT_PUBLIC_* entram no código durante o build)
docker build -t toledotech-site:prod --build-arg NEXT_PUBLIC_SITE_INDEXABLE=true .
# teste de fumaça (use a imagem de homologação)
bash scripts/smoke-container.sh toledotech-site:local
```

- Argumentos de build: `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_SITE_INDEXABLE`, `NEXT_PUBLIC_SITE_HIDE_HOMOLOGATION_NOTICE` (ver tabela acima).
- A imagem escuta na porta 3000 e foi pensada para ficar atrás de um proxy reverso com TLS (o proxy não deve reescrever os cabeçalhos de segurança). O teste de fumaça fala direto com o container; a homologação já roda atrás do proxy (ver "Estado da homologação").
- Homologação e produção são imagens diferentes (as variáveis `NEXT_PUBLIC_*` entram no código no build). O CI constrói e testa as duas separadamente; o teste de produção exige o oposto da homologação (sem `noindex`, `robots.txt` liberado), mas **mantém os avisos de homologação visíveis** (o teste confere o aviso em `/portfolio` e `/privacidade`). Indexar não remove avisos; escondê-los é decisão explícita e separada.
- Para rodar com sistema de arquivos somente leitura, monte a pasta de cache do Next em `tmpfs`: `--read-only --tmpfs /tmp --tmpfs /app/.next/cache:uid=1000,gid=1000`.
- Medido em 22/12/2026: ~66 MiB de memória em uso com limite de 512 MiB, sob algumas requisições.
- A imagem base é fixada pelo digest no `Dockerfile`; atualize junto com o Node (`.nvmrc`).
- Publicação da imagem de **homologação** (`.github/workflows/publicar-homologacao.yml`, só manual; executado em 28/12/2026 e 29/12/2026, ver "Estado da homologação"): constrói uma vez, testa essa imagem e, só com `publicar` ligado e o commit revisado informado, envia o mesmo conteúdo ao GHCR em **quarentena**, baixa pelo digest, confere identidade (camadas e configuração), plataforma e teste de fumaça, e só então cria a tag final. Antes de enviar, recusa se alguma das duas tags já existir ou se a consulta ao registro for inconclusiva (evita sobrescrita acidental; **não garante imutabilidade**, pois há janela entre consulta e envio). Ao terminar imprime um estado (`APROVADA`, `NAO_ENVIADO`, `INCERTO`, `QUARENTENA`, `TAG_FINAL_POSSIVEL`); qualquer resultado diferente de `APROVADA` significa **não implantar**, mesmo que a imagem ou a tag final apareçam no registro, e nada é apagado automaticamente. O teste de fumaça confere também o canonical e o sitemap com a URL de homologação. Não faz deploy, não publica imagem de produção e não cria tokens. O fluxo todo só roda a partir da `main`, e o job de publicar declara o environment `homologacao`: a pausa manual só existe se esse environment estiver configurado no GitHub (revisor obrigatório, branches de implantação limitadas à `main`); sem a configuração o GitHub o cria sem proteção e nada pausa. Com uma só conta, a aprovação é confirmação deliberada, **não revisão independente**. As conferências estão no próprio workflow e **não são controle independente**. Testes locais: `scripts/test-image-identity.sh <imagem>`. A publicação real exige autorização própria.

### Imagem de produção: construir, testar, escanear e (só com autorização) publicar

`.github/workflows/publicar-producao.yml` é um fluxo **só manual e só a partir da `main`**, separado do de homologação. Constrói a imagem de **produção** uma única vez (sem cache), com `NEXT_PUBLIC_SITE_URL=https://www.toledotech.com.br` e `NEXT_PUBLIC_SITE_INDEXABLE=true`, roda o teste de fumaça nessa imagem (canonical e sitemap de produção, buscadores liberados, avisos de homologação visíveis, a menos que `ocultar_avisos` seja ligado) e escaneia o arquivo da imagem (`docker save`) em busca de vulnerabilidades, no próprio runner do GitHub.

- **Por padrão não publica** (`publicar` desligado): permissões só de leitura, sem login em registro, sem `environment`, sem envio. Não faz deploy e não mexe em DNS, VPS, Cloudflare ou e-mail.
- **Publicação (preparada, nunca executada):** com `publicar` ligado e o commit completo informado em `commit_revisado` (e com a liberação de conteúdo registrada em `security/liberacao-producao.json`, aprovada por Fábio em 30/12/2026, e `ocultar_avisos` ligado), o job `publicar` declara o environment `producao`, confere pela API do GitHub que ele tem revisor obrigatório e só a `main` (antes de qualquer login ou envio), reaproveita o **arquivo escaneado da mesma execução** (confere o `sha256` e a identidade), envia à quarentena do GHCR, baixa pelo digest, refaz o teste de fumaça de produção nessa imagem e só então cria a tag final `prod-<sha>`. Nunca reconstrói a imagem. O environment `producao` existe (revisor obrigatório, só `main`, sem bypass de administradores); sem essa proteção o job reprova antes de enviar. A pausa real ainda não foi exercitada. Plano completo, hardening, DNS e reversão em `deploy/producao.md`.
- **Análise de vulnerabilidades** (`.github/actions/escanear-imagem`): Trivy (ação v0.36.0 fixada pelo SHA do commit; Trivy v0.77.0). O resumo traz o sha256 do arquivo, o ID da imagem, a versão do scanner, a data e a contagem por severidade; o relatório JSON completo fica como artefato por 30 dias. **CRITICAL ou HIGH bloqueia, inclusive sem correção, exceto os 12 achados cobertos por exceção individualizada aprovada por Fábio** (`security/trivy-excecoes.json`, EXC-001 a EXC-012, válidas até 28/01/2027 inclusive, sem renovação automática; ver `security/README.md`). Resultado ausente ou inválido também reprova. Cobertura: pacotes do sistema (Debian) e dependências Node da imagem; **não** cobre configuração, segredos nem comportamento.
- **Nos PRs** o CI (`docker-image.yml`) escaneia a imagem `ci-prod` apenas de forma informativa (não bloqueia, para que uma vulnerabilidade nova na base não trave PRs sem relação). O bloqueio vale no fluxo manual de produção, que **só roda na `main`**: por isso o fluxo de produção **não é exercitado no PR** (NÃO VERIFICADO até a primeira execução).
- **Hardening do contêiner:** a imagem roda como `node` (uid 1000) e inicia por `setpriv --no-new-privs node server.js`, de modo que o PID 1 tem `NoNewPrivs:1` mesmo sem `--security-opt` do runtime (o Swarm não oferece essa opção em serviços). Também não tem arquivos setuid/setgid. O teste de fumaça prova isso com e sem a opção do runtime. O orquestrador ainda precisa aplicar somente leitura, `cap-drop ALL` e `tmpfs` com limite: `scripts/verificar-hardening.sh` confere (somente leitura, falha fechado; `NoNewPrivs:1` é obrigatório) e `deploy/producao.md` detalha.

### Estado da homologação (evidências de 29 e 30/12/2026)

- Imagem de homologação publicada no GHCR em 29/12/2026 pelo fluxo manual: execução 52411007612 na `main` (commit `4f60fbf`), estado `APROVADA`, digest `sha256:f491196ccf84b5e08ac149c7df0bcf7fd5f11ed6a499988ae5285c9d76b181e8`. O pacote é **privado** (a primeira publicação ficou pública por alguns minutos, com 2 downloads exibidos; foi tornado privado e o acesso anônimo foi verificado como bloqueado).
- Implantada em `homolog.toledotech.com.br` na VPS própria, atrás do proxy, com HTTPS (certificado Let's Encrypt válido) e acesso restrito por autenticação. Verificado de fora, sem credencial: HTTP redireciona para HTTPS e todas as rotas respondem 401. Cabeçalhos de segurança conferidos pelo operador no navegador autenticado. O serviço roda com o digest acima, uma réplica, usuário sem privilégios e sem porta publicada no host.
- Em 30/12/2026 a homologação passou a rodar a `main` `20623be` (digest `sha256:aff4f8c37eedf3a0952c8e26809f8432e4a78c14849cade13ffe0542031b76b6`); o digest anterior, `sha256:f491196c…`, serve de reversão.
- Diferença em relação ao teste de fumaça (registrada, não corrigida): o serviço da VPS **não** usa sistema de arquivos somente leitura, `cap-drop` nem `no-new-privileges`; o fumaça da CI usa. Ver "Pendências antes de publicar".
- O DNS de `homolog` está apenas em modo "somente DNS" (o IP de origem é público). Backup externo do provedor: primeira cópia real prevista para 01/01/2027, ainda não validada.

## Variáveis de ambiente

Ver `.env.example`. Nenhuma é obrigatória para homologar. Duas chaves independentes controlam a publicação
(a lógica está em `src/lib/publication.ts` e é testada):

| `NEXT_PUBLIC_SITE_INDEXABLE` | `NEXT_PUBLIC_SITE_HIDE_HOMOLOGATION_NOTICE` | Buscadores (robots e metadados) | Avisos de homologação |
| --- | --- | --- | --- |
| vazio | vazio | bloqueados | visíveis (padrão) |
| `true` | vazio | liberados | visíveis |
| vazio | `true` | bloqueados | escondidos |
| `true` | `true` | liberados | escondidos |

- Só o valor exato `true` muda o padrão. Qualquer outro valor (`TRUE`, `1`, `yes`, espaço) mantém o site bloqueado e com avisos.
- Indexar o site não remove os avisos. Esconder os avisos exige decisão explícita, depois de resolvidas as pendências abaixo.
- `noindex` só pede aos buscadores que não listem o site: não é controle de acesso.
- As variáveis `NEXT_PUBLIC_*` entram no código no `npm run build`. Mudar o valor exige novo build.
- A linha de versão da política de privacidade ("Versão revisada em 30 de dezembro de 2026. Vigente a partir da sua publicação neste site.") é texto fixo e não depende dessas chaves; só o aviso "Homologação:" some com `NEXT_PUBLIC_SITE_HIDE_HOMOLOGATION_NOTICE=true`.
- O `sitemap.xml` é servido mesmo com o site bloqueado; o bloqueio vem do `robots.txt` e do `noindex`.

## Estrutura

```text
src/app/[locale]/   páginas (a URL pública não leva o prefixo pt-BR)
src/components/     layout, seções, cards, movimento, formulário, ui
src/config/         site e marca
src/i18n/           idiomas e textos
src/lib/            diagnóstico, roteamento, metadados
tests/              testes com node:test
```

## Marca

Os arquivos oficiais ficam em `public/brand/` e são usados sem alteração; os caminhos estão em
`src/config/brand.ts`. `src/app/favicon.ico`, `icon.png` e `apple-icon.png` são cópias idênticas.

## Pendências antes de publicar

Resolvido ou aprovado por Fábio (declaração, sem documento independente): teste real do WhatsApp em aparelho (envio e recebimento, 30/12/2026), autorização para expor os três projetos e as capturas, desktop e celular em homologação.

Ainda pendente:

- **Conteúdo:** conferir direitos de uso das fotos de terceiros nas capturas da Toledo Terraplanagem e a presença de pessoas identificáveis; confirmação da história e do ano de fundação (2018, conferida pelo ATLAS); estágios dos projetos de forma conservadora.
- **Política de privacidade:** Fábio aprovou a versão atual da política e do conteúdo para produção em 30/12/2026, após retorno favorável do advogado sobre os três pontos (legítimo interesse nos contatos B2B, eventual guarda de registros de acesso, transferências internacionais), e isso está registrado em `security/liberacao-producao.json`. É declaração do titular: o parecer **não** está neste repositório e nada aqui afirma conformidade. A vigência é "a partir da publicação"; data certa só se exigida, no dia da publicação. Os avisos de homologação ficam na homologação e são escondidos só na imagem de produção (`ocultar_avisos`). Detalhes em `security/privacidade-levantamento.md`.
- **Imagem de produção:** o fluxo foi executado só sem publicação (30/12/2026, run 52813205163); falta a execução com `publicar` ligado, que pausa no environment `producao` (já criado) e exige a autorização de publicação (SITE-008). Plano em `deploy/producao.md`.
- **Infraestrutura (fora deste repositório):** hardening do serviço (somente leitura, `cap-drop`, `no-new-privileges`), proteção da origem, rotação ou revogação do token de leitura do GHCR (validade de 30 dias), rotação dos logs, cópia externa validada.
- **DNS e e-mail:** plano de migração de `www` e raiz (o site atual está na HostGator; o DNS está na Cloudflare), preservando MX/TXT, com TLS e reversão.
- **Cache:** `Cache-Control` com `s-maxage` na resposta do Next; revisar a política de cache de produção antes de qualquer CDN ou proxy com cache.
- **Acessibilidade:** auditoria com leitor de tela e verificação automatizada ainda não feitas.
