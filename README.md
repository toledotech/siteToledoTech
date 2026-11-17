# ToledoTech Digital Hub

Fundação do site institucional bilíngue da ToledoTech, construída com Next.js, TypeScript, Tailwind CSS e shadcn/ui.

## Requisitos

- Node.js 22 ou superior
- npm 10 ou superior

## Instalação

```bash
npm install
```

No Windows, se a política do PowerShell bloquear `npm.ps1`, use `npm.cmd` no lugar de `npm`.

Copie `.env.example` para `.env.local` e preencha somente as variáveis necessárias para a fase em execução. Nunca versione `.env.local`.

## Comandos

```bash
npm run dev
npm run lint
npm run build
npm run start
```

O servidor de desenvolvimento fica disponível em `http://localhost:3000`. A rota raiz redireciona para `/pt-BR`; a versão em inglês estará em `/en`.

## Estrutura

```text
src/
  app/[locale]/       # Rotas e layout por idioma
  components/
    layout/           # Estrutura compartilhada da interface
    sections/         # Seções institucionais reutilizáveis
    ui/               # Componentes shadcn/ui
  config/             # Configurações estáveis do produto
  i18n/               # Locales e mensagens tipadas
  lib/                # Utilitários de baixo nível
  services/supabase/  # Futura integração de dados
```

## Internacionalização

Os idiomas suportados são `pt-BR` (padrão) e `en`. O roteamento utiliza o segmento `[locale]`, configurado em `src/i18n/config.ts`, e `src/proxy.ts` direciona rotas sem idioma ao idioma padrão.

## Supabase e Vercel

As variáveis necessárias para Supabase estão declaradas em `.env.example`, sem valores sensíveis. A integração de cliente, autenticação e persistência será adicionada apenas na fase de backend. O projeto está pronto para deploy na Vercel sem configuração adicional.

## Estado atual

Esta entrega contém somente a fundação técnica. A interface institucional, conteúdo, logotipo e componentes de página permanecem deliberadamente fora desta fase.
