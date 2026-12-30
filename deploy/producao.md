# Produção: promoção, implantação, hardening, DNS/TLS e reversão

**Estado: PREPARADO, NADA EXECUTADO.** Este documento é o plano para a SITE-008. Ele não autoriza publicar imagem, implantar,
mexer em DNS, na VPS ou na Cloudflare. Cada passo marcado **[Fábio]** exige a ação ou a autorização expressa dele; **[NÃO VERIFICADO]**
marca o que depende de acesso que o repositório não tem. Plano e comandos conferidos até 30/12/2026.

## 0. Pré-requisitos (bloqueiam a publicação)

1. **[Fábio]** Criar o environment `producao` no GitHub (Settings → Environments): revisor obrigatório, **branches de implantação só `main`**.
   Sem ele o GitHub cria o environment **sem proteção** e nada pausa. Hoje só existe o `homologacao` (conferido: revisor obrigatório e
   política de branch). O repositório é público, então o recurso está disponível; o ATLAS/VULCAN não criam environments.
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
5. `ocultar_avisos` só se liga com a aprovação editorial e jurídica da política (os avisos "Homologação:" e a linha de versão da
   política mudam de texto: ver o levantamento). O padrão (desligado) mantém os avisos visíveis.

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
| **`no-new-privileges`** | **não há como exigir em serviço Swarm** (a opção `--security-opt` de `docker run` não existe em `docker service`; fonte: moby/moby#25209, estado atual **[NÃO VERIFICADO]**) | **compensação comprovada na imagem:** todos os bits setuid/setgid foram removidos (`Dockerfile`; o smoke exige zero arquivos setuid/setgid) e `CapBnd` é zero. Sem setuid e sem capacidades, o `no-new-privileges` perde o único caminho que protege |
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
controle e nunca imprime variáveis de ambiente. O modo `servico` ainda **não foi exercitado contra um Swarm real**; o modo `container`
foi testado localmente contra um contêiner com e sem os controles.

## 4. DNS, HTTPS e domínio oficial

Observado por consulta DNS pública em 30/12/2026 (nada alterado): `toledotech.com.br` e `www` respondem por IPs da Cloudflare (proxy
ligado), NS na Cloudflare (`ashton` e `melody`), TTL 300 s; `homolog` aponta direto para o IP da VPS (somente DNS), TTL 300 s;
MX único, SPF presente e **sem DMARC nem CAA** (observação apenas: não faz parte desta missão e não deve ser alterada sem decisão própria).

**Antes da virada [Fábio]:**
1. Exportar a zona atual (Cloudflare → DNS → Registros → Exportar) e anotar os **valores atuais de origem** de `@` e `www` (a consulta
   pública só mostra os IPs da Cloudflare). Guardar fora do repositório.
2. Decidir se o proxy da Cloudflare continua ligado em produção (impacta a privacidade: item P2) e o modo SSL.
3. Não tocar em MX, SPF, DKIM, DMARC nem em outros TXT.

**Virada (com go/no-go de Fábio), nesta ordem:**
1. No EasyPanel, vincular `www.toledotech.com.br` ao `site-producao` com HTTPS (Let's Encrypt, HTTP-01).
2. No Cloudflare, apontar `www` (e a origem de `@`) para o IP da VPS. **TLS:** o Let's Encrypt só emite depois que o nome chega à VPS;
   até lá o Traefik serve o certificado padrão. Para não derrubar o site, deixar o SSL da Cloudflare em **Full** durante a emissão e
   mudar para **Full (strict)** assim que o certificado válido existir **[NÃO VERIFICADO: o comportamento exato do Traefik do EasyPanel]**.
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
| Problema após a virada de DNS | restaurar em `@` e `www` os valores de origem anotados no passo 1 (TTL 300 s); o site anterior segue intacto até a decisão final | ~5 a 10 min |
| Imagem de produção com defeito | no EasyPanel, trocar a imagem do `site-producao` pelo digest anterior (anotar o digest vigente antes de cada troca) | ~2 min |
| Imagem reprovada ou em estado incerto | não implantar; manter a quarentena; decisão de uma pessoa sobre o registro | — |
| Tudo | remover só o `site-producao`; homologação e site anterior não são afetados | — |

Digests de referência: homologação em uso `sha256:f491196ccf84b5e08ac149c7df0bcf7fd5f11ed6a499988ae5285c9d76b181e8` (imagem anterior às mudanças desta
etapa; **não** é a de produção).

## 6. Atualização protegida da homologação

Para a homologação ficar na mesma versão do conteúdo e do hardening: **[Fábio]** executar `publicar-homologacao.yml` na `main` com
`publicar` ligado e o commit completo, aprovar o environment `homologacao`, e só então trocar a imagem do serviço `homolog` pelo
digest novo, **mantendo** Basic Auth, `noindex` e os avisos. Reversão: voltar ao digest `sha256:f491196c…` acima.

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

1. Criar o environment `producao` com revisor e `main` (seção 0).
2. Aprovar o environment `homologacao` e depois o `producao` quando o fluxo pausar.
3. Responder P1 a P7 do levantamento de privacidade e aprovar o texto final (e a assessoria, no que for jurídico).
4. Criar o serviço no EasyPanel, aplicar e conferir o hardening (seções 2 e 3).
5. Exportar a zona DNS, decidir o proxy da Cloudflare e fazer a virada (seção 4). Go/no-go final.
6. Verificar a cópia do Gator quando existir (01/01/2027) e anotar o resultado; rotacionar o token de leitura do GHCR em ~28/01/2027.
