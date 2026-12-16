# CLAUDE.md — site ToledoTech

Estas regras substituem o modelo genérico herdado de `D:\Projetos\CLAUDE.md` onde houver conflito.
Aqui a stack é **Next.js 16 (App Router)**, não React + Vite, e não há Supabase no MVP.

## Antes de codar

- Siga o `AGENTS.md`: leia o guia da API em `node_modules/next/dist/docs/`.
- Missões, decisões e aprovações ficam na Central de Missões do Notion.

## Comandos

`npm run lint`, `npm run typecheck`, `npm test`, `npm run build`. Rode os quatro antes de dizer que terminou.

## Regras do projeto

- Textos da interface em `src/i18n/messages/` (`pt-BR*.ts`). Não publique idioma incompleto.
- As declarações de `pt-BR-institutional.ts` são as oficiais da identidade v1.0 (Notion). Não as reescreva aqui.
- Capturas em `public/portfolio/` só com dados fictícios: o repositório é público.
- Cada seção declara sua superfície (`surface-dark`, `surface-navy`, `surface-light`, `surface-white`).
- Sem `useEffect` direto (regra de lint): use estado derivado, eventos ou ref callbacks.
- Animação contínua em CSS/SVG, dentro de `[data-continuous]`, parada por `prefers-reduced-motion`.
- Logo: só os arquivos oficiais de `public/brand/`, via `src/config/brand.ts`. Nunca recriar.
- Não inventar clientes, métricas, depoimentos ou resultados.
- O site não grava dados do formulário. Persistir leads exige missão própria.
- `src/lib/diagnosis.ts`, `src/lib/routing.ts` e `src/i18n/config.ts` rodam também no `node --test`.
- Nunca commitar na `main`, publicar ou mexer em DNS sem autorização.
