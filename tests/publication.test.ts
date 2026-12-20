import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

import { resolvePublication } from "../src/lib/publication.ts";

// Os componentes usam aliases e JSX que o node --test não resolve: leitura como texto, como em privacy.test.ts.
const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

test("sem variáveis, o site fica bloqueado e com avisos (padrão seguro)", () => {
  assert.deepEqual(resolvePublication({}), { indexable: false, showHomologationNotice: true });
  assert.deepEqual(resolvePublication({ indexable: "", hideHomologationNotice: "" }), { indexable: false, showHomologationNotice: true });
});

test("indexar o site não remove os avisos de homologação", () => {
  assert.deepEqual(resolvePublication({ indexable: "true" }), { indexable: true, showHomologationNotice: true });
});

test("esconder os avisos não libera os buscadores", () => {
  assert.deepEqual(resolvePublication({ hideHomologationNotice: "true" }), { indexable: false, showHomologationNotice: false });
});

test("publicação completa exige as duas decisões explícitas", () => {
  assert.deepEqual(resolvePublication({ indexable: "true", hideHomologationNotice: "true" }), { indexable: true, showHomologationNotice: false });
});

test("valores diferentes de \"true\" mantêm o comportamento seguro", () => {
  for (const value of ["TRUE", "True", "1", "yes", "sim", " true", "true ", "false", "on"]) {
    assert.deepEqual(resolvePublication({ indexable: value, hideHomologationNotice: value }), { indexable: false, showHomologationNotice: true }, value);
  }
});

test("o aviso não depende da indexação no código", () => {
  const notice = read("src/components/ui/preview-notice.tsx");
  assert.match(notice, /showHomologationNotice/);
  assert.doesNotMatch(notice, /indexable/);
});

test("robots e metadados dependem só da indexação", () => {
  for (const path of ["src/app/robots.ts", "src/app/[locale]/layout.tsx"]) {
    const source = read(path);
    assert.match(source, /siteConfig\.indexable/, path);
    assert.doesNotMatch(source, /showHomologationNotice/, path);
  }
});

test("as variáveis são lidas por nome literal, para o Next incorporá-las no build", () => {
  const site = read("src/config/site.ts");
  assert.match(site, /process\.env\.NEXT_PUBLIC_SITE_INDEXABLE/);
  assert.match(site, /process\.env\.NEXT_PUBLIC_SITE_HIDE_HOMOLOGATION_NOTICE/);
});

test("o exemplo de ambiente documenta as duas chaves vazias", () => {
  const example = read(".env.example");
  assert.match(example, /^NEXT_PUBLIC_SITE_INDEXABLE=$/m);
  assert.match(example, /^NEXT_PUBLIC_SITE_HIDE_HOMOLOGATION_NOTICE=$/m);
});
