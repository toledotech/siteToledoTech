# Produção: promoção, implantação, hardening, DNS/TLS e reversão

**Estado: PREPARADO, NADA EXECUTADO.** Este documento é o plano para a SITE-008. Ele não autoriza publicar imagem, implantar,
mexer em DNS, na VPS ou na Cloudflare. Cada passo marcado **[Fábio]** exige a ação ou a autorização expressa dele; **[NÃO VERIFICADO]**
marca o que depende de acesso que o repositório não tem. Plano e comandos conferidos até 30/12/2026.

## 0. Pré-requisitos (bloqueiam a publicação)

1. **[Fábio]** ~~Criar o environment `producao`~~ **Criado** (30/12/2026). Conferido por leitura da API do GitHub: revisor obrigatório `toledotech`, *prevent self-review* desmarcado (conta única: aprovação deliberada, não revisão independente), `can_admins_bypass: false`, uma única regra de branch (`main`, zero tags), zero secrets e zero variáveis. A pausa real **ainda não foi exercitada** (nenhuma execução). Requisito original: revisor obrigatório, **branches de implantação só `main`**.
   Sem ele o GitHub cria o environment **sem proteção** e nada pausa. Hoje só existe o `homologacao` (conferido: revisor obrigatório e
   política de branch). O repositório é público, então o recurso está disponível; o ATLAS/VULCAN não criam environments.
   **Fail-closed:** o job `publicar` confere pela API do GitHub, **antes** de baixar o arquivo, entrar no registro ou enviar, que o environment
   existe com revisor obrigatório e implantação limitada exatamente à `main` (`scripts/verificar-environment.mjs`); se faltar, o job
   reprova sem enviar nada. Não prova **quem** revisa nem substitui revisão independente (conta única: é confirmação deliberada).
   Ausente o environment, o GitHub o cria sem proteção e o job roda sem pausa, mas é barrado por essa conferência.
   **Liberação de conteúdo:** publicar também exige `security/liberacao-producao.json` com `politicaPrivacidade` e `conteudo`
   aprovados por Fábio (hoje **ambos `false`**: a publicação está bloqueada), `ocultar_avisos` ligado e a linha de versão da política
   sem o texto de homologação (`scripts/verificar-liberacao.mjs`, antes do build e de novo antes do envio). A mudança do arquivo entra
   por commit revisado junto com o texto final. É declaração registrada, não prova de validação jurídica.
2. Conteúdo aprovado por Fábio e política de privacidade validada (ver `security/privacidade-levantamento.md`, itens P1 a P7).
3. Hardening efetivo conferido no serviço de produção (seção 3) **antes** de qualquer tráfego público: é a condição das exceções
   EXC-001 a EXC-012, válidas até **28/01/2027** (inclusive, UTC), sem renovação automática.
4. Reconferir scan e advisories na promoção (o fluxo reexecuta o gate; uma CRITICAL/HIGH nova ou com correção disponível bloqueia).
5. Backup externo (Gator): pendência **aceita** por Fábio para publicar antes de 01/01/2027, preservando o backup local validado e o
   plano de reversão abaixo. **Não** declarar a cópia validada; conferir o hash quando ela existir.

## 1. Promoção da imagem (fluxo do repositório)

Workflow: `.github/workflows/publicar-producao.yml` (só manual, só `main`). Entradas: `publicar`, `commit_revisado`, `ocultar_avisos`.

1. **[Fábio]** Na aba Actions, executar o fluxo na `main` com `publicar` **desligado**. Resultado esperado: fumaça, gate bloqueante
   aprovado com os 12 achados cobertos e artefatos `relatorio-vulnerabilidades-producao` e `imagem-producao-aprovada` (3 dias).
2. **[Fábio]** Executar de novo com `publicar` **ligado** e `commit_revisado` = SHA completo da `main` revisada. O job `publicar` fica
   pausado até a aprovação do environment `producao` (**[Fábio]**, na interface do GitHub).
3. O job usa o **mesmo arquivo** escaneado na própria execução: confere o `sha256`, confere a identidade (camadas e configuração),
   envia à **quarentena** (`quarentena-prod-<sha>`), baixa **pelo digest**, refaz o teste de fumaça de produção nessa imagem e só então
   cria a tag final `prod-<sha>`. Nada é reconstruído entre o scan e o envio.
4. Registrar do resumo: commit, digest (`sha256:…`), ID da imagem (`identidade.txt`), estado `APROVADA`. Qualquer outro estado
   (`NAO_ENVIADO`, `INCERTO`, `QUARENTENA`, `TAG_FINAL_POSSIVEL`) = **não implantar**.
5. `ocultar_avisos` só se liga com a aprovação editorial e jurídica da política. **São dois controles distintos:** a chave esconde os
   avisos "Homologação:", enquanto a linha de versão da política é texto fixo (hoje "Versão revisada em 30 de dezembro de 2026…", sem a palavra homologação; ver o
   levantamento). Para **publicar**, o fluxo exige os dois (chave ligada e versão sem homologação) e a liberação de Fábio; sem isso
   reprova antes do build. O padrão (desligado) serve só para construir e escanear com os avisos visíveis.

## 2. Implantação no EasyPanel (serviço novo, sem DNS)

1. **[Fábio]** Criar um serviço **separado** (`site-producao`), imagem **pelo digest** (`ghcr.io/toledotech/sitetoledotech@sha256:…`),
   com a credencial de leitura do GHCR já usada pela homologação (token de leitura de 30 dias: rotacionar por volta de 28/01/2027).
   Uma réplica. **Sem Basic Auth** (só a homologação tem). **Sem porta publicada no host** (o Traefik chega pela rede interna).
2. Variáveis: nenhuma é necessária (as `NEXT_PUBLIC_*` já estão no código da imagem). Não colocar segredos.
3. Limites: memória 512 MiB e 1 CPU (medido em 22/12/2026: ~66 MiB em uso).
4. Aplicar e **conferir o hardening (seção 3)** com o domínio ainda **sem** apontar para o serviço.
5. Só depois, vincular os domínios (seção 4). O serviço da homologação e a imagem anterior ficam intactos.

## 3. Hardening do contêiner (a condição das exceções)

Controles exigidos: processo sem root, sem capacidades, sem escalonamento de privilégios, raiz somente leitura, `tmpfs` só em `/tmp` e
`/app/.next/cache`, sem volumes graváveis, sem socket do Docker, sem porta no host.

| Controle | Na imagem | No orquestrador (Docker Swarm do EasyPanel) |
|---|---|---|
| Sem root | `USER node` (uid 1000), PID 1 = `node server.js`, verificado no smoke | herdado da imagem; o script confere |
| Sem capacidades | processo sem capacidades por ser uid 1000; smoke confere `CapEff` e `CapBnd` zerados | `--cap-drop ALL` no serviço (suportado pelo Swarm desde a API 1.41) |
| Raiz somente leitura | smoke roda com `--read-only` e passa | `--read-only` no serviço (suportado) |
| `tmpfs` | smoke usa `/tmp` e `/app/.next/cache` | `--mount type=tmpfs,…` (o Swarm não aceita `uid=`: usar `tmpfs-mode=1777`) |
| **`no-new-privileges`** | **efetivo na própria imagem:** o contêiner inicia por `setpriv --no-new-privs node server.js` (util-linux, já na base fixada; nenhum pacote novo). O `setpriv` liga `PR_SET_NO_NEW_PRIVS` e faz `exec`: o PID 1 é o `node` com `NoNewPrivs:1`, **sem** depender de `--security-opt` (o Swarm não oferece essa opção em `docker service`; fonte: moby/moby#25209, estado atual **[NÃO VERIFICADO]**) | **obrigatório e verificado:** `NoNewPrivs:1` no PID 1 é exigido em todos os modos do script (ausente ou 0 reprova). Setuid removido e `CapBnd` zerado ficam como defesa adicional, **não** como substituição |
| Sem porta no host | — | serviço sem `Ports`; o script confere `Endpoint.Spec.Ports` (a malha do Swarm publica por ali, não pelo contêiner) |

**Suporte no EasyPanel: [NÃO VERIFICADO].** Não achei documentação pública que confirme que a interface do EasyPanel expõe
`read-only`, `cap-drop` ou `tmpfs`. Ordem de tentativa: (a) campos "avançados" do serviço, se existirem; (b) o operador aplica no
serviço já criado, **só no `site-producao`**, e repete a conferência a cada novo deploy (um deploy pelo EasyPanel pode regravar a
especificação):

```bash
# NÃO EXECUTADO. Altera o serviço de PRODUÇÃO NOVO (nunca a homologação). Autorização de Fábio.
docker service update \
  --read-only \
  --cap-drop ALL \
  --mount-add type=tmpfs,destination=/tmp,tmpfs-size=64m,tmpfs-mode=1777 \
  --mount-add type=tmpfs,destination=/app/.next/cache,tmpfs-size=128m,tmpfs-mode=1777 \
  --limit-memory 512m --limit-cpu 1 \
  NOME_DO_SERVICO
```

Se **nem (a) nem (b)** se sustentarem (por exemplo, o EasyPanel desfaz a configuração), **não afrouxar**: devolver ao ATLAS e a Fábio. A
alternativa seria executar o contêiner fora do EasyPanel (compose do Docker com `read_only`, `cap_drop` e `security_opt`) atrás do mesmo
Traefik, mudança de infraestrutura que exige decisão própria.

**Conferência (somente leitura):** `scripts/verificar-hardening.sh servico NOME_DO_SERVICO` (ou `container NOME`). Imprime PASS/FALHA por
controle, nunca imprime variáveis de ambiente e **falha fechado**: consulta que falha ou volta vazia nunca vira PASS; exige também imagem fixada
pelo digest e limite de tamanho em todo `tmpfs`. O modo `servico` ainda **não foi exercitado contra um Swarm real** (**NÃO VERIFICADO**).
O modo `container` foi testado localmente em contêineres reais: com a imagem sem `--security-opt` (NoNewPrivs:1 pelo `setpriv`), sem o
launcher e sem a opção (NoNewPrivs:0, reprova), e só com `--security-opt` (NoNewPrivs:1). Como `tmpfs` do Swarm não aceita `uid=`, o
comando de `docker service update` acima usa `tmpfs-size` e `tmpfs-mode=1777`.

## 4. DNS, HTTPS e domínio oficial

Observado por consulta DNS pública em 30/12/2026 (nada alterado): `toledotech.com.br` e `www` respondem por IPs da Cloudflare (proxy
ligado), NS na Cloudflare (`ashton` e `melody`), TTL 300 s; `homolog` aponta direto para o IP da VPS (somente DNS), TTL 300 s;
MX único, SPF presente e **sem DMARC nem CAA** (observação apenas: não faz parte desta missão e não deve ser alterada sem decisão própria).

**Antes da virada [Fábio]:**
1. Exportar a zona atual (Cloudflare → DNS → Registros → Exportar) e anotar os **valores atuais de origem** de `@` e `www` (a consulta
   pública só mostra os IPs da Cloudflare). Guardar fora do repositório.
2. Manter o proxy atual da Cloudflare (recomendação do ATLAS, condicionada a TLS seguro; impacta a privacidade: item P2) e **confirmar que o modo SSL atual é Full (strict)**, sem baixá-lo.
3. Não tocar em MX, SPF, DKIM, DMARC nem em outros TXT.

**Modo SSL da Cloudflare: não baixar.** Manter **Full (strict)** o tempo todo: `Full` não valida o certificado de origem (aceita
qualquer um, inclusive autoassinado) e não deve ser usado nem temporariamente. O proxy atual de `@` e `www` fica como está (proposta do
ATLAS, condicionada a TLS seguro; nenhuma alteração na Cloudflare nesta rodada). Estratégia de certificado de origem, em ordem de preferência:

1. **Emissão antecipada por DNS-01** (o certificado existe antes de o tráfego chegar): exige que o Traefik do EasyPanel use um resolvedor
   DNS-01 com token da Cloudflare (um **segredo que só Fábio cria**, com permissão mínima de edição de DNS da zona; não o crio, não o
   registro). **[NÃO VERIFICADO: se o EasyPanel suporta DNS-01.]**
2. **Certificado de origem da Cloudflare (Origin CA)**, aceito em Full (strict), instalado como certificado personalizado.
   **[NÃO VERIFICADO: se o EasyPanel aceita certificado personalizado.]**
3. **Janela com HTTP-01** (nenhum suporte extra necessário; é o que a homologação já usa, sem proxy): o domínio é adicionado ao serviço
   no EasyPanel **antes** da virada; na virada, `www` passa a apontar para a VPS e o Let's Encrypt emite pela rota
   `/.well-known/acme-challenge/` (a rota precisa chegar à origem sem redirecionamento nem bloqueio: conferir "Always Use HTTPS" e regras
   de WAF da zona). **Até o certificado existir, visitantes recebem erro de TLS da Cloudflare (526) em vez de uma conexão insegura**:
   é uma janela de indisponibilidade planejada, em horário combinado, com o site anterior preservado e a reversão abaixo pronta. Não
   há promessa de duração: a emissão depende do Let's Encrypt e da propagação. **[NÃO VERIFICADO: o comportamento exato do Traefik do EasyPanel.]**

**Virada (com go/no-go de Fábio), nesta ordem:**
1. No EasyPanel, vincular `www.toledotech.com.br` ao `site-producao` com HTTPS (Let's Encrypt), com a estratégia 1, 2 ou 3 acima já definida.
2. No Cloudflare, apontar `www` (e a origem de `@`) para o IP da VPS, **sem mudar o modo SSL**. Conferir o certificado emitido (teste externo abaixo).
3. Raiz → `www`: regra de redirecionamento 301 na Cloudflare de `toledotech.com.br/*` para `https://www.toledotech.com.br/$1`.
4. Não ativar "Cache Everything" para HTML: a resposta do Next traz `s-maxage=86400, stale-while-revalidate=518400` e uma página
   desatualizada ficaria até 7 dias no cache. Revisar a política de cache antes de qualquer cache de HTML.

**Teste externo logo depois (sem credencial, qualquer máquina):**
```bash
curl -sI http://www.toledotech.com.br/ | head -3                        # 301/308 para https
curl -sI https://www.toledotech.com.br/ | grep -iE "^HTTP|content-security|strict-transport|x-frame|x-robots"   # 200; sem noindex
curl -s https://www.toledotech.com.br/robots.txt                          # Allow: / e Sitemap: https://www...
curl -s https://www.toledotech.com.br/sitemap.xml | grep -c "<loc>https://www.toledotech.com.br/"   # 9
curl -sI https://toledotech.com.br/ | grep -iE "^HTTP|^location"          # 301 para https://www.toledotech.com.br/
curl -sI https://www.toledotech.com.br/galeria | grep -iE "^HTTP|^location"   # 308 para /portfolio
echo | openssl s_client -connect www.toledotech.com.br:443 -servername www.toledotech.com.br 2>/dev/null | openssl x509 -noout -issuer -enddate
```

## 5. Reversão

| Situação | Ação | Tempo |
|---|---|---|
| Problema após a virada de DNS | restaurar em `@` e `www` os valores de origem anotados no passo 1; o site anterior segue intacto até a decisão final. O tempo depende da propagação e do cache da Cloudflare: **sem promessa de duração** (o TTL de 300 s só limita o cache de resolvedores) | variável |
| Imagem de produção com defeito | no EasyPanel, trocar a imagem do `site-producao` pelo digest anterior (anotar o digest vigente antes de cada troca) | depende do deploy |
| Imagem reprovada ou em estado incerto | não implantar; manter a quarentena; decisão de uma pessoa sobre o registro | — |
| Tudo | remover só o `site-producao`; homologação e site anterior não são afetados | — |

Digests de referência (homologação; **nenhum é a imagem de produção**): em uso `sha256:aff4f8c37eedf3a0952c8e26809f8432e4a78c14849cade13ffe0542031b76b6` (main `20623be`, implantada em 30/12/2026);
anterior, para reverter a homologação, `sha256:f491196ccf84b5e08ac149c7df0bcf7fd5f11ed6a499988ae5285c9d76b181e8`. O digest de produção só existe depois do passo B.

## 6. Atualização protegida da homologação

Para a homologação ficar na mesma versão do conteúdo e do hardening: **[Fábio]** executar `publicar-homologacao.yml` na `main` com
`publicar` ligado e o commit completo, aprovar o environment `homologacao`, e só então trocar a imagem do serviço `homolog` pelo
digest novo, **mantendo** Basic Auth, `noindex` e os avisos. Reversão: voltar ao digest anterior da seção 5. (A homologação já está no digest atual da seção 5; repita este passo só se a `main` mudar.)

## 7. Comandos de leitura para o operador (um bloco, nada altera)

```bash
docker version --format 'Docker {{.Server.Version}} API {{.Server.APIVersion}}'
docker info --format 'swarm={{.Swarm.LocalNodeState}} logging={{.LoggingDriver}}'
docker service ls --format '{{.Name}}  {{.Image}}  {{.Replicas}}'
# Confira o script antes de executar (fixe no commit revisado) e use o modo do serviço de produção:
#   curl -fsSLo vh.sh https://raw.githubusercontent.com/toledotech/siteToledoTech/<commit>/scripts/verificar-hardening.sh
#   sha256sum vh.sh && less vh.sh && bash vh.sh servico NOME_DO_SERVICO
# Privacidade P1 (SEM imprimir logs): o proxy registra acessos? Mostre só as linhas de log de acesso dos argumentos:
docker service inspect traefik --format '{{json .Spec.TaskTemplate.ContainerSpec.Args}}' | tr ',' '\n' | grep -i accesslog
docker info --format '{{json .Plugins.Log}}' ; ls -l /etc/docker/daemon.json 2>/dev/null
```

Registre só as respostas (PASS/FALHA, versões e a presença ou ausência de `accesslog`); não cole variáveis de ambiente, tokens nem logs.

## 8. Intervenções que dependem só de Fábio

1. ~~Criar o environment `producao`~~ (feito; ver seção 0). Falta exercitar a pausa real na primeira publicação.
2. Aprovar o environment `homologacao` e depois o `producao` quando o fluxo pausar.
3. Responder P1 a P7 do levantamento de privacidade e aprovar o texto final (e a assessoria, no que for jurídico).
4. Criar o serviço no EasyPanel, aplicar e conferir o hardening (seções 2 e 3).
5. Exportar a zona DNS, confirmar Full (strict), escolher a estratégia de certificado de origem e fazer a virada (seção 4). Go/no-go final.
6. Verificar a cópia do Gator quando existir (01/01/2027) e anotar o resultado; rotacionar o token de leitura do GHCR em ~28/01/2027.

## 9. Sequência agrupada (ordem de execução; nada disto foi executado)

**A. Atualizar a homologação por digest (Fábio, com autorização):**
1. Actions → `Publicar imagem de homologação` na `main`: `publicar` ligado, `commit_revisado` = SHA completo; aprovar o environment `homologacao`.
2. Do resumo, copiar `ghcr.io/toledotech/sitetoledotech@sha256:…` (estado `APROVADA`). Qualquer outro estado: não implantar.
3. No EasyPanel, no serviço `site-homolog`, trocar a imagem pelo digest; **manter** Basic Auth, `noindex` e avisos. Conferir: `curl -s -o /dev/null -w '%{http_code}\n' https://homolog.toledotech.com.br/` → `401` sem credencial.
4. Reversão: voltar ao digest anterior da seção 5 (`sha256:f491196c…`); o atual é `sha256:aff4f8c3…`.

**B. Imagem definitiva (só depois de a liberação existir em `security/liberacao-producao.json`, por commit revisado):**
1. Actions → `Imagem de produção` na `main`, `publicar` **desligado**: conferir gate (12 cobertos, 0 não cobertos) e fumaça.
2. Mesma tela com `publicar` ligado, `ocultar_avisos` ligado e `commit_revisado`; aprovar o environment `producao` (pausa real; a conferência do environment e da liberação roda antes de qualquer envio).
3. Do resumo: `ghcr.io/toledotech/sitetoledotech@sha256:…`, estado `APROVADA`, tag `prod-<sha>`.

**C. Serviço de produção no EasyPanel (Fábio), em serviço distinto, sem DNS:** imagem pelo digest de B3; sem porta no host; sem Basic Auth;
`docker service update` da seção 3 (somente leitura, `cap-drop ALL`, `tmpfs` com limite, 512 MiB, 1 CPU); depois
`bash vh.sh servico NOME_DO_SERVICO`: deve terminar com "Todos os controles obrigatórios passaram" (inclui `NoNewPrivs:1` e digest). Qualquer FALHA: não prosseguir.

**D. Virada DNS (Fábio, janela combinada, go/no-go):** exportar a zona e anotar origens de `@` e `www`; confirmar Full (strict); estratégia de certificado de
origem da seção 4; vincular `www` ao serviço no EasyPanel; apontar `www`/`@` para a VPS **mantendo o proxy**; regra 301 raiz → `www`; rodar o teste externo da
seção 4; reversão: restaurar as origens anotadas (sem promessa de tempo).

## 10. Comandos exatos do serviço distinto de produção (preparados; NADA executado)

Conferido localmente apenas o seguinte: o CLI do Docker (28.x) aceita `docker service update` com `--read-only`, `--cap-drop`, `--mount-add`
(`type=tmpfs`, `tmpfs-size`, `tmpfs-mode`), `--limit-memory`, `--limit-cpu` e `--rollback`, e **não** tem `--security-opt` (por isso o `NoNewPrivs:1` vem do
`setpriv` da imagem). **Não** foi testado contra o Swarm da VPS.

### 10.1 Isolamento antes do hardening (obrigatório)

O serviço de produção **não pode** ser alcançável antes do hardening aprovado e do go/no-go. No EasyPanel, ao criar o serviço:

- **Nenhum domínio**: nem `toledotech.com.br`/`www`, nem o domínio automático `*.easypanel.host`, nem qualquer outro. Remova qualquer domínio que o EasyPanel
  gere por padrão e confira na aba de domínios que a lista está vazia.
- **Nenhuma porta publicada** no host e nenhuma rota do Traefik para o serviço (sem labels de roteamento).
- Conferir de fora que não há rota: o nome do serviço não resolve publicamente e o IP da VPS não serve o site por `Host` desconhecido.
- **Se o isolamento de todas as rotas não puder ser garantido**, manter a autenticação provisória (Basic Auth no Traefik, a mesma da homologação) **até** o
  hardening ser aprovado e o go/no-go; só então remover a autenticação, como parte da virada (seção 9-D), nunca antes.

### 10.2 Criação e hardening

```bash
# 1) [Fábio] No EasyPanel: criar o serviço "site-producao" (App, imagem pelo digest de B3, 1 réplica), com o isolamento da seção 10.1.
#    O nome real do serviço Swarm aparece em:  docker service ls --format '{{.Name}}  {{.Image}}'
SVC="<nome exato do serviço de produção>"

# 2) Estado de partida (leitura): anote a imagem e a especificação atuais antes de mexer.
docker service inspect "$SVC" --format '{{.Spec.TaskTemplate.ContainerSpec.Image}}'

# 3) Hardening (ALTERA somente o serviço de produção; nunca a homologação):
docker service update \
  --read-only --cap-drop ALL \
  --mount-add type=tmpfs,destination=/tmp,tmpfs-size=64m,tmpfs-mode=1777 \
  --mount-add type=tmpfs,destination=/app/.next/cache,tmpfs-size=128m,tmpfs-mode=1777 \
  --limit-memory 512m --limit-cpu 1 --reserve-memory 128m \
  "$SVC"

# 4) Verificação (leitura): deve terminar com "Todos os controles obrigatórios passaram" (NoNewPrivs:1, digest, tmpfs com limite, sem porta).
bash vh.sh servico "$SVC"
```

O EasyPanel pode regravar a especificação num novo deploy: repetir os passos 3 e 4 depois de cada deploy. Se o passo 3 for desfeito ou o passo 4 falhar,
**parar** (não expor ao público): decisão do ATLAS e de Fábio. Alternativa fora do EasyPanel (compose do Docker com `read_only`, `cap_drop`, `security_opt`)
exige decisão própria de infraestrutura.

### 10.3 Reversão (bloco SEPARADO e CONDICIONAL; não executar junto do hardening)

Use **somente** se o passo 3 deixar o serviço indisponível e houver decisão de reverter. **Atenção:** `--rollback` restaura a especificação anterior e por isso
**pode remover as proteções do hardening** (somente leitura, `cap-drop`, `tmpfs`, limites). Executar isolado, com o serviço ainda sem rota pública, e refazer o
hardening antes de qualquer exposição.

```bash
# CONDICIONAL: só com decisão de reverter; nunca como continuação automática do bloco 10.2.
docker service update --rollback "$SVC"
```

Para trocar a imagem por defeito da própria imagem (e não do hardening), use a troca de digest da seção 5, não este comando.
