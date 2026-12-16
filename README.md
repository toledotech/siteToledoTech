# Site ToledoTech

Site institucional da ToledoTech: Next.js 16, React 19, TypeScript e Tailwind CSS 4.

## Requisitos

Node.js 22.18 ou superior (os testes executam TypeScript direto) e npm 10 ou superior.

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

## Variáveis de ambiente

Ver `.env.example`. Nenhuma é obrigatória para homologar. Sem `NEXT_PUBLIC_SITE_INDEXABLE=true`
o site bloqueia buscadores e mostra os avisos de conteúdo provisório.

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

Copie os arquivos oficiais para `public/brand/` e informe a logo em `src/config/brand.ts`.
`favicon.ico` vai em `src/app/` e o Apple Touch Icon em `src/app/apple-icon.png`.

## Pendências antes de publicar

- Logos e ícones oficiais.
- Capturas do portfólio e autorização de exposição de cada item.
- Confirmação da história e do ano de fundação.
- Revisão jurídica da política de privacidade e identificação da empresa.
- Teste real do WhatsApp em aparelho.
- Plano de migração de DNS e e-mail (o site atual está na HostGator).
