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
- A imagem escuta na porta 3000 e foi pensada para ficar atrás de um proxy reverso com TLS (o proxy não deve reescrever os cabeçalhos de segurança). **Ainda não foi testada atrás do Traefik/EasyPanel nem na VPS**: o teste de fumaça fala direto com o container.
- Homologação e produção são imagens diferentes (as variáveis `NEXT_PUBLIC_*` entram no código no build). O CI constrói e testa as duas separadamente; o teste de produção exige o oposto da homologação (sem `noindex`, `robots.txt` liberado). Identificar e promover cada imagem para o ambiente certo é decisão pendente.
- Para rodar com sistema de arquivos somente leitura, monte a pasta de cache do Next em `tmpfs`: `--read-only --tmpfs /tmp --tmpfs /app/.next/cache:uid=1000,gid=1000`.
- Medido em 22/12/2026: ~66 MiB de memória em uso com limite de 512 MiB, sob algumas requisições.
- A imagem base é fixada pelo digest no `Dockerfile`; atualize junto com o Node (`.nvmrc`).
- Publicação da imagem de **homologação** (`.github/workflows/publicar-homologacao.yml`, só manual, **ainda nunca executado no GitHub**): constrói uma vez, testa essa imagem e, só com `publicar` ligado e o commit revisado informado, envia o mesmo conteúdo ao GHCR em **quarentena**, baixa pelo digest, confere identidade (camadas e configuração), plataforma e teste de fumaça, e só então cria a tag final. Antes de enviar, recusa se alguma das duas tags já existir ou se a consulta ao registro for inconclusiva (evita sobrescrita acidental; **não garante imutabilidade**, pois há janela entre consulta e envio). Ao terminar imprime um estado (`APROVADA`, `NAO_ENVIADO`, `INCERTO`, `QUARENTENA`, `TAG_FINAL_POSSIVEL`); qualquer resultado diferente de `APROVADA` significa **não implantar**, mesmo que a imagem ou a tag final apareçam no registro, e nada é apagado automaticamente. O teste de fumaça confere também o canonical e o sitemap com a URL de homologação. Não faz deploy, não publica imagem de produção e não cria tokens. O fluxo todo só roda a partir da `main`, e o job de publicar declara o environment `homologacao`: a pausa manual só existe se esse environment estiver configurado no GitHub (revisor obrigatório, branches de implantação limitadas à `main`); sem a configuração o GitHub o cria sem proteção e nada pausa. Com uma só conta, a aprovação é confirmação deliberada, **não revisão independente**. As conferências estão no próprio workflow e **não são controle independente**. Testes locais: `scripts/test-image-identity.sh <imagem>`. A publicação real exige autorização própria.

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
- O texto "Versão em homologação" da política de privacidade é conteúdo fixo e não depende dessas chaves.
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

- Capturas do portfólio e autorização de exposição de cada item.
- Confirmação da história e do ano de fundação.
- Revisão jurídica da política de privacidade e identificação da empresa.
- Teste real do WhatsApp em aparelho.
- Plano de migração de DNS e e-mail (o site atual está na HostGator).
