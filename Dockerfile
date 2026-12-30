# syntax=docker/dockerfile:1
#
# Imagem do site ToledoTech (Next.js em modo "standalone").
# O build deve rodar no GitHub Actions, não na VPS (1 vCPU e 2 GB de RAM são justos para compilar o Next).
#
# As variáveis NEXT_PUBLIC_* entram no código durante o build: cada ambiente (homologação, produção)
# precisa da sua própria imagem, construída com os ARGs do ambiente. Os padrões abaixo são os de
# homologação: site bloqueado para buscadores e com os avisos de conteúdo provisório visíveis.
#
# Imagem base fixada pelo digest (Node 24.24.0, Debian bookworm). Para atualizar: conferir a nova
# versão em hub.docker.com/_/node, trocar o digest e o comentário, e rodar o build e o teste de fumaça.
ARG NODE_IMAGE=node:24-bookworm-slim@sha256:57701ab7c5e907b8a28c043c4ae5dad66156fc2016bc05602f07d688cf2c0202

# --- dependências -----------------------------------------------------------------------------------
FROM ${NODE_IMAGE} AS deps
WORKDIR /app
COPY package.json package-lock.json ./
# --ignore-scripts: o projeto não depende de scripts de instalação (conferido no lockfile).
RUN --mount=type=cache,target=/root/.npm npm ci --ignore-scripts --no-audit --no-fund

# --- build ------------------------------------------------------------------------------------------
FROM ${NODE_IMAGE} AS build
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1 NEXT_OUTPUT=standalone
ARG NEXT_PUBLIC_SITE_URL=https://www.toledotech.com.br
ARG NEXT_PUBLIC_SITE_INDEXABLE=
ARG NEXT_PUBLIC_SITE_HIDE_HOMOLOGATION_NOTICE=
ENV NEXT_PUBLIC_SITE_URL=${NEXT_PUBLIC_SITE_URL} \
    NEXT_PUBLIC_SITE_INDEXABLE=${NEXT_PUBLIC_SITE_INDEXABLE} \
    NEXT_PUBLIC_SITE_HIDE_HOMOLOGATION_NOTICE=${NEXT_PUBLIC_SITE_HIDE_HOMOLOGATION_NOTICE}
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npm run build

# --- execução ---------------------------------------------------------------------------------------
FROM ${NODE_IMAGE} AS runner
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 PORT=3000 HOSTNAME=0.0.0.0
# Pasta de cache do Next gravável pelo usuário sem privilégios (permite rodar com sistema de arquivos somente leitura).
# Remove npm, npx, corepack e yarn da imagem final: o site roda com `node server.js` e não usa gerenciador de pacotes em execução.
# Eles vêm na imagem base do Node e trazem dependências próprias (ex.: tar) com vulnerabilidades HIGH que o site nunca executa;
# tirá-los reduz a superfície e o ruído do scan. As dependências do site (já compiladas no standalone) não mudam.
# Também remove os bits setuid/setgid de todos os arquivos (su, mount, passwd etc.): o site roda sem privilégios e não precisa deles.
# Defesa adicional: o `no-new-privileges` NÃO depende do orquestrador. O processo inicia por `setpriv --no-new-privs` (util-linux, já
# presente na base fixada; nenhum pacote novo), que liga o no_new_privs do kernel e faz exec do node: o PID 1 continua sendo o node, com
# NoNewPrivs:1 mesmo quando o runtime não aplica `--security-opt no-new-privileges` (o Docker Swarm não oferece essa opção em serviços).
RUN mkdir -p /app/.next/cache && chown -R node:node /app \
    && rm -rf /usr/local/lib/node_modules /usr/local/bin/npm /usr/local/bin/npx /usr/local/bin/corepack \
              /opt/yarn-v* /usr/local/bin/yarn /usr/local/bin/yarnpkg \
    && find / -xdev -type f -perm /6000 -exec chmod a-s {} +
COPY --from=build --chown=node:node /app/.next/standalone ./
COPY --from=build --chown=node:node /app/.next/static ./.next/static
COPY --from=build --chown=node:node /app/public ./public
USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD ["node", "-e", "fetch('http://127.0.0.1:3000/').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"]
CMD ["setpriv", "--no-new-privs", "node", "server.js"]
