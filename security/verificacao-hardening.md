# Verificação do hardening do runtime (etapa de produção)

As exceções EXC-001 a EXC-012 só valem **condicionadas** a estes controles no runtime real. Este roteiro é para o operador; todos os
comandos são **somente leitura** (não alteram contêiner, serviço, VPS, DNS nem proxy). Não cole segredos nem variáveis de ambiente
no registro; registre só as respostas abaixo. Substitua `NOME` pelo nome do contêiner do site (`docker ps`).

**Atalho:** `scripts/verificar-hardening.sh servico NOME` (Swarm) ou `container NOME` executa os itens abaixo, em modo somente leitura,
e imprime PASS/FALHA (inclui portas do serviço em `Endpoint.Spec.Ports`, mounts e tmpfs efetivos e `CapEff`, `CapBnd` e `NoNewPrivs` do PID 1).
`NoNewPrivs:1` no PID 1 é **obrigatório** em todos os modos (ausente ou 0 reprova), e o script falha fechado em consulta inconclusiva. No Swarm não há `--security-opt` em serviços: o `NoNewPrivs:1` vem do `setpriv --no-new-privs` que a imagem usa para iniciar o node; sem esse launcher e sem a opção, o script reprova.
Plano e alternativas em `deploy/producao.md`. O modo `servico` não foi exercitado contra um Swarm real.

| # | Controle exigido | Como conferir (somente leitura) | Esperado |
|---|---|---|---|
| 1 | Processo sem root | `docker inspect NOME --format '{{.Config.User}}'` e `docker exec NOME id -u` | `node` ou `1000`; nunca `0` |
| 2 | Sem escalonamento | `docker inspect NOME --format '{{.HostConfig.SecurityOpt}}'` | contém `no-new-privileges` quando o runtime a aplica; **o que é obrigatório é `NoNewPrivs:1` no PID 1** (item de `/proc/1/status`), obtido pela opção do runtime **ou** pelo `setpriv` da imagem |
| 3 | Sem capacidades | `docker inspect NOME --format '{{.HostConfig.CapDrop}} {{.HostConfig.CapAdd}} {{.HostConfig.Privileged}}'` | `[ALL] [] false` |
| 4 | Sistema de arquivos somente leitura | `docker inspect NOME --format '{{.HostConfig.ReadonlyRootfs}}'` | `true` |
| 5 | tmpfs só onde necessário | `docker inspect NOME --format '{{json .HostConfig.Tmpfs}}'` | apenas `/tmp` e `/app/.next/cache` |
| 6 | Sem volumes graváveis compartilhados | `docker inspect NOME --format '{{json .Mounts}}'` | lista vazia (ou só leitura e sem diretório controlável pelo app) |
| 7 | Sem portas do host | `docker inspect NOME --format '{{json .HostConfig.PortBindings}}'` | `{}`/`null` (acesso só pelo proxy) |
| 8 | Sem socket do Docker | o item 6 não pode listar `/var/run/docker.sock` | ausente |
| 9 | Imagem exata | `docker inspect NOME --format '{{.Image}}'` | igual ao ID registrado na promoção (`identidade.txt` do artefato aprovado) |
| 10 | Sem exec como root sobre dados do app | procedimento: não usar `docker exec -u 0`, `cp`, `mv` nem `tar` como root em diretórios que o app grava | cumprido por regra operacional |

Se o EasyPanel não suportar algum item, **não** presuma a mitigação: registre qual item e a alternativa proposta, e devolva a
decisão ao ATLAS e a Fábio. O resultado (por item, sim/não) vai para o registro da missão antes de qualquer tráfego público.

Referência local: o teste de fumaça (`scripts/smoke-container.sh`) sobe a imagem com `--read-only`, `tmpfs` em `/tmp` e
`/app/.next/cache`, `--cap-drop ALL`, `--security-opt no-new-privileges` e limites de memória e CPU. Isso não substitui conferir o
runtime real.
