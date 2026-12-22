# Handoff — 2026-12-22 — Trava de cota do Claude se solta sozinha (v3 e cópias) e push dos três repos parados

## Projeto e escopo
Projeto openpcbotv3, raiz ~/projetos/openpcbotv3. O usuário relatou que o v3 dizia "sem cota" com a conta inematds tendo cota. Pediu depois: a trava se soltar sozinha no v3 e nas cópias do `ia_motor.py`, refazer o pedido do Facebook, e enviar os commits parados de ~/projetos/wifi, ~/projetos/inemanews e ~/projetos/verdade-das-redes.

## Objetivo atual
Tudo o que foi pedido nesta sessão foi entregue. Critério: v3 3.51.43 no ar, cópias corrigidas e testadas, três repos iguais ao origin. O vídeo do Facebook segue em produção fora desta sessão.

## Estado aceito
- [confirmed] Causa: trava da inematds gravada em 21/12 até 24/12 11:00 por limite semanal real; a cota voltou antes e nada soltava a trava — evidência: arquivo: `FALHAS.md`
- [confirmed] v3 3.51.43 com soltura automática, instalado e ativo — `src/fila/cota.ts` — evidência: commit 2924d4f; teste: `npx vitest run` → 475 passed
- [confirmed] 45 cópias do `ia_motor.py` corrigidas à mão pelo mesmo patch, mais o segundo clone do finviral (~/projetos/chat-agentes-docker/projetos/finviral) por pull — evidência: teste da soltura → 44 passaram; a de ~/projetos/wifi/provedores-independentes/ferramentas tem o mesmo md5 de uma testada
- [confirmed] Push feito: wifi (24 commits, HEAD 8411418), inemanews (ace1e88), verdade-das-redes (rebase sobre o commit de licença, HEAD 0aac4cf) — evidência: `git ls-remote origin main` igual ao HEAD local nos três
- [confirmed] Pedido do Facebook (job #229779) reenfileirado como #230701, terminou `done` e respondeu no Telegram; a produção foi para o serviço `ev-ia-faculdade-lives3` — evidência: arquivo: ~/projetos/explicavideos/textos/ia-faculdade-lives3/avatar.log (avatar enviado ao HeyGen 05:27)

## Proposto / tentado, não confirmado
- [unverified] Login da conta padrão do Claude, usada pelo vigia, vence entre 27 e 30/12 — dito pelo v3 na resposta do #230701, data não conferida
- [unverified] Vídeo da faculdade: montagem, fila do lives3, tópico no INEMA.IA CONCEITOS e portal — em andamento na última checagem, não publicado

## Decisões
- Soltura só 1 hora depois da última recusa ou soltura da conta — evita repetir o laço de chamadas recusadas de novembro
- Com medição de uso de até 30 min (`/tmp/cc_limits_*`), solta se todos os limites estiverem abaixo de 90%; sem medição, passa uma chamada como sonda — para não depender de terminal aberto
- Bloqueio manual, 429 curto e Codex não se soltam sozinhos
- A mesma regra vive em `src/fila/cota.ts` e no `ia_motor.py`: mudou em um, mudar no outro
- "verbo" no pedido do Facebook foi lido pelo v3 como vídeo; "ela é mais Flávia" como Elon Musk

## Não fazer (restrições e travas)
- Não usar API de modelos sem autorização explícita; Claude e Codex só pela assinatura — fonte: ~/.claude/CLAUDE.md
- Não usar AskUserQuestion; perguntar em texto livre — fonte: ~/.claude/CLAUDE.md
- Commits com autor inematds; nunca mexer no Vercel — fonte: ~/.claude/CLAUDE.md
- Não mandar ao v3 avisos de andamento ou término — fonte: ~/.claude/CLAUDE.md
- Remoção no Telegram só com aprovação individual — fonte: ~/.claude/CLAUDE.md
- Vídeo para canal ativo no x3 entra pela fila do x3, não direto no YouTube — fonte: ~/.claude/CLAUDE.md
- Fase 8 (corte do v2) só com ordem explícita — fonte: `CLAUDE.md`
- O pedido desta cópia da sessão foi só gravar o handoff, sem push — fonte: só nesta conversa

## Arquivos alterados
- `src/fila/cota.ts`, `src/fila/cota.test.ts` — soltura automática e testes
- `package.json`, `package-lock.json`, `src/config/env.ts`, `CHANGELOG.md` — versão 3.51.43
- `FALHAS.md`, `CLAUDE.md` — falha registrada e lição nova
- Pré-existentes, não tocados nesta sessão: `agents/comms/CLAUDE.md`, `config/ollama.yaml`, `evolution/docker-compose.yml`, `skills/session-handoff/`, `docs/projetos-n8n/`, `extrator_errors.log`, um backup de `.env` não rastreado
- Fora do projeto: `ia_motor.py` em 18 repositórios git (com commit) e em 19 pastas ~/projetos/yt-pub-lives* (sem git, só o arquivo)
- Fora do projeto: ~/.local/state/enginebridge/state.sqlite — prazo da inematds zerado, tabela `solturas` nova quando houver recusa ou soltura; cópia anterior em state.sqlite.bak-20261222-trava-inematds, na mesma pasta

## Memória e regras duráveis tocadas
- `CLAUDE.md` — lição: antes de dizer qual conta travou, ler o `CLAUDE_CONFIG_DIR` do processo do v3 e a tabela `pools`

## Verificação
- Rodado: `npx vitest run` → 67 arquivos, 475 testes ok
- Rodado: `npx tsc --noEmit -p .` → sem erros
- Rodado: teste da soltura nas 45 cópias → 44 ok; 1 sem `ia.yaml` na pasta (instalador), conferida por md5
- Rodado: 10 testes já existentes (`teste_ia.py` e `teste_roteiro_ia.py`) → todos OK
- Rodado: `claude -p` real na inematds com Sonnet 5.6 → respondeu "ok"
- Rodado: procura de chaves e senhas nos commits antes do push dos três → nada encontrado
- Não rodado: soltura automática com uma recusa real em produção — ainda não ocorreu
- Não rodado: situação do vídeo depois das 06:02 — esta cópia só grava o handoff

## Estado em execução
- Processos em segundo plano: `ev-ia-faculdade-lives3.service` (systemd do usuário), ativo na última checagem; parar com `systemctl --user stop ev-ia-faculdade-lives3`. O vigia `continua` tem o registro `ia-faculdade-lives3` em ~/projetos/wifi/continua/estado.json
- Servidores / portas: openpcbotv3 (systemd do usuário), porta local 3142
- Worktrees / branches abertos: nenhum

## Perguntas abertas e adiados
- Aberta: "ela é mais Flávia" era mesmo Elon Musk? — sem resposta, o v3 segue com Elon Musk, só com fala original e fonte
- Aberta: o usuário precisa rodar `claude auth login` antes de 27/12, segundo o v3
- Adiado: job #230647 ("então refaça ele lá") não foi reenviado — o usuário só pediu o do Facebook
- Adiado: `yt-pub-livesx`, `yt-pub-livesx-master` e `yt-pub-x3` usam `ia_motor.py` antigo, sem trava nenhuma — não mexidos
- Adiado: EngineBridge e ~/projetos/execucao-longa/tools/cota.py só consultam a trava, não soltam por conta própria

## Pela metade
- Vídeo da faculdade — parou em: avatar enviado ao HeyGen às 05:27 de 22/12 — falta: montagem, fila do lives3, tópico e portal (serviço e vigia levam)

## Próxima ação exata
Nenhuma obrigatória nesta sessão. Se o usuário perguntar do vídeo, ler ~/projetos/explicavideos/textos/ia-faculdade-lives3/cadeia.log e o registro no vigia; isso é só leitura e não precisa de aprovação. Os commits de handoff do v3 estão só locais; push depende do usuário.

## Mapa de retomada
- `src/fila/cota.ts` — regra da trava e da soltura
- `FALHAS.md` — a falha e a correção
- `CHANGELOG.md` — versão 3.51.43
- ~/projetos/wifi/minha-escada/ia_motor.py — a mesma regra em Python

## Perguntas-teste
1. Qual é a tarefa atual e o critério de pronto? → soltura automática da trava de cota, entregue na 3.51.43 — fonte: `CHANGELOG.md` — chave: `3.51.43`
2. Qual foi a última decisão e por quê? → só tentar soltar 1 hora depois da última recusa ou soltura, para evitar laço — fonte: `src/fila/cota.ts` — chave: `3600` | `1 hora` | `1 h`
3. O que não pode mudar (restrição do usuário ou trava)? → bloqueio manual nunca é solto sozinho — fonte: `src/fila/cota.ts` — chave: `manual`
4. O que está pela metade? → o vídeo da faculdade para o lives3 — fonte: ~/projetos/explicavideos/textos/ia-faculdade-lives3/cadeia.log — chave: `ia-faculdade-lives3`
5. Qual é a próxima ação, por quê, e ela precisa de aprovação? → nenhuma obrigatória; acompanhar o vídeo é só leitura, push do handoff depende do usuário — fonte: só nesta conversa — chave: —

## Checagem de compartilhamento
- Sem segredos, tokens, cookies, dados pessoais ou endpoints privados: sim


<!-- handoff-estado:inicio -->
## Estado gravado pelo script (não editar)

Gravado por handoff-grava.py no momento do handoff. `--conferir` compara com o projeto agora.

- commit: 53723d9b71321ffd65b6b921bd37820de40daf04 · branch: main
- arquivos sujos fora de handoffs/: 10
- `.env.bak-20261119-token` · sha256:db72a13feb82 · sujo
- `agents/comms/CLAUDE.md` · sha256:e711b5e3ac81 · sujo
- `config/ollama.yaml` · sha256:95ec59c0ff50 · sujo
- `docs/projetos-n8n/FONTES_PROJETOS_N8N.csv` · sha256:4e779929e3d3 · sujo
- `docs/projetos-n8n/PROJETOS_N8N_POSSIVEIS_SOLUCOES.md` · sha256:c62fe37c223f · sujo
- `docs/projetos-n8n/README.md` · sha256:bae949689d49 · sujo
- `evolution/docker-compose.yml` · sha256:7532e288b1c2 · sujo
- `extrator_errors.log` · sha256:9bb46bf8929c · sujo
- `skills/session-handoff/SKILL.md` · sha256:49f806bb6fd9 · sujo
- `skills/session-handoff/scripts/handoff-grava.py` · sha256:e190597f5762 · sujo
- `FALHAS.md` · sha256:4b42962a3555 · citado
- `src/fila/cota.ts` · sha256:a2353a52b336 · citado
- `CLAUDE.md` · sha256:cad27e6cbe87 · citado
- `src/fila/cota.test.ts` · sha256:e21784a30ca7 · citado
- `package.json` · sha256:d91a2367183e · citado
- `package-lock.json` · sha256:a8e303faadaf · citado
- `src/config/env.ts` · sha256:1c731fa96858 · citado
- `CHANGELOG.md` · sha256:7148be10fa00 · citado
- `.env` · sha256:282106e09f36 · citado

### Repo do trabalho: /home/nmaldaner/projetos/wifi
- commit: 98c953b5728d4cd39efe40156786413f863ffebf · branch: main
- arquivos sujos: 2444 (lista cortada)
- impressão de todos os sujos: da9a898443625c69
- `.handoff-corpo-padrao-guia.md` · sha256:cb1b440ce625 · sujo
- `.handoff-corpo-presenca.md` · sha256:3a23282b52ff · sujo
- `.handoff-corpo-v3.md` · sha256:0ae7ad802a19 · sujo
- `.limites-remaster.lock` · sha256:e3b0c44298fc · sujo
- `.limites-write.lock` · sha256:e3b0c44298fc · sujo
- `.limites.lock` · sha256:e3b0c44298fc · sujo
- `ANALISE-FALHAS-PUBLICACAO-2026-12-16.md` · sha256:5f8322573d21 · sujo
- `ANALISE-RECUSAS-PUBLICACAO-2026-11-30.md` · sha256:e3485f8dba73 · sujo
- `AUDITORIA-PROMPTS-2026-12-22.md` · sha256:5c4b84c41794 · sujo
- `CLAUDE-CONTA-AUTOMATICO.md` · sha256:6e1171f524c9 · sujo
- `COMPARACAO-CLAUDE-CODEX-SHORTS.md` · sha256:7cc4d62c99ae · sujo
- `DICAS.md` · sha256:39542e68f4c2 · sujo
- `ESTUDO-NOTA-BAIXA-2026-12-16.md` · sha256:c33c4cb4dd10 · sujo
- `FALHAS.md` · sha256:153c9e8f1e5f · sujo
- `FALHAS.md.lock` · sha256:e3b0c44298fc · sujo
- `GUIAS-SEM-VIDEO.md` · sha256:e212a84ff9a6 · sujo
- `GUIAS-VIDEO-PROBLEMAS.md` · sha256:ce079662d71c · sujo
- `LESSONS.md` · sha256:2d8b8fcaa5f8 · sujo
- `LESSONS.md.lock` · sha256:e3b0c44298fc · sujo
- `LIMITES.md` · sha256:af093ee1bf97 · sujo
- `LIMITES.md.lock` · sha256:e3b0c44298fc · sujo
- `MELHORIAS-BOTS-VIDEOS-2026-11-09.md` · sha256:0115a2636a69 · sujo
- `PRODUCOES-VIDEO.md` · sha256:e3be596465bd · sujo
- `PRODUCOES-VIDEO.md.lock` · sha256:e3b0c44298fc · sujo
- `VPS.md` · sha256:6c5671442ad0 · sujo
- `continua/.vistoria-avisos.json` · sha256:44136fa355b3 · sujo
- `continua/estado.json.bak` · sha256:0e659e6000bf · sujo
- `continua/ia.yaml.antes-niveis-20261124` · sha256:27d052e638ca · sujo
- `continua/ia_motor.py.antes-niveis-20261124` · sha256:de4a441507cb · sujo
- `docs/nod-vps6-2026-11-15.md` · sha256:ec7164f8c4f5 · sujo
- `err_es.txt` · sha256:49aa712bc911 · sujo
- `figuras-humanas/00-retratos-grade-10.png` · sha256:99ca7a0bf671 · sujo
- `figuras-humanas/H1-moreno-barba-camiseta-preta.png` · sha256:128ffdbb141a · sujo
- `figuras-humanas/H2-negro-oculos-sueter-escuro.png` · sha256:de24996347f3 · sujo
- `figuras-humanas/H3-grisalho-barba-camisa-jeans.png` · sha256:c38dec339fb4 · sujo
- `figuras-humanas/H4-cacheado-camiseta-clara.png` · sha256:2207ff5c145d · sujo
- `figuras-humanas/H5-cabelo-curto-moletom-preto.png` · sha256:542828f9d2b9 · sujo
- `figuras-humanas/M1-morena-ondulado-blazer-preto.png` · sha256:1167f101e018 · sujo
- `figuras-humanas/M2-negra-cachos-regata-branca.png` · sha256:88a93beabab3 · sujo
- `figuras-humanas/M3-ruiva-sardas-blusa-preta.png` · sha256:05ba3f40ab99 · sujo
- `figuras-humanas/M4-castanha-mechas-blazer-bege.png` · sha256:8cd5b1e120c4 · sujo
- `figuras-humanas/M5-coque-oculos-gola-alta.png` · sha256:4df685bebc7c · sujo
- `figuras-humanas/README.md` · sha256:798f1b0da32b · sujo
- `fila-cidades/.lock` · sha256:e3b0c44298fc · sujo
- `fila-cidades/fila.json` · sha256:20dd2c582b01 · sujo
- `fila-cidades/fila_cidades.py` · sha256:64e76cc750ac · sujo
- `fila-espanhol/canal-verificado` · sha256:e3b0c44298fc · sujo
- `fila-espanhol/fila.json.bak-20261110` · sha256:4fb8137ab1a4 · sujo
- `fila-espanhol/fila.json.bak-20261125-antes-reenfileirar` · sha256:5a31ade2d601 · sujo
- `fila-espanhol/fila.json.bak-20261126-sem-legenda` · sha256:384fde5cce49 · sujo
- `fila-espanhol/fila_es.py` · sha256:abec324a7a78 · sujo
- `fila-espanhol/ia-execucoes.jsonl` · sha256:8ecbe37aa39c · sujo
- `fila-lives7/.lock` · sha256:e3b0c44298fc · sujo
- `fila-lives7/fila.json.antigo` · sha256:8869bb8b0f30 · sujo
- `heygen-aviso/envios/aviso-202612150831.jpg` · sha256:3feb39d947d3 · sujo
- `heygen-aviso/envios/aviso-202612150831.jpg.envio-v3.json` · sha256:b4883906b37c · sujo
- `heygen-aviso/envios/aviso-202612151200.jpg` · sha256:650114b7de11 · sujo
- `heygen-aviso/envios/aviso-202612151200.jpg.envio-v3.json` · sha256:34c328d966d1 · sujo
- `heygen-aviso/envios/aviso-202612151219.jpg` · sha256:b7b83a0a8232 · sujo
- `heygen-aviso/envios/aviso-202612151219.jpg.envio-v3.json` · sha256:3f87bd31a590 · sujo
- `heygen-aviso/envios/aviso-teste-202610181749.jpg` · sha256:88a0ddb5462f · sujo
- `heygen-aviso/envios/aviso-teste-202610181749.jpg.envio-v3.json` · sha256:c74ed6557bc4 · sujo
- `heygen-aviso/envios/rascunho-ADVVIRAL-2026-11-24-diario.jpg` · sha256:05e478c661f6 · sujo
- `heygen-aviso/envios/rascunho-ADVVIRAL-2026-11-24-diario.jpg.envio-v3.json` · sha256:ec9849768a9d · sujo
- `heygen-aviso/envios/rascunho-CONTAVIRAL-2026-11-30-diario.jpg` · sha256:b124868f01bc · sujo
- `heygen-aviso/envios/rascunho-CONTAVIRAL-2026-11-30-diario.jpg.envio-v3.json` · sha256:9679fb16f04e · sujo
- `heygen-aviso/envios/rascunho-EVX-2026-10-19-ultimas-24h-teste-131014.jpg` · sha256:af347a7cc2a3 · sujo
- `heygen-aviso/envios/rascunho-EVX-2026-10-19-ultimas-24h-teste-131014.jpg.envio-v3.json` · sha256:c0ce64ef5ac9 · sujo
- `heygen-aviso/envios/rascunho-EVX-2026-11-17-alerta-7d.jpg` · sha256:8835559364b4 · sujo
- `heygen-aviso/envios/rascunho-EVX-2026-11-17-alerta-7d.jpg.envio-v3.json` · sha256:afcae4b619c6 · sujo
- `heygen-aviso/envios/rascunho-EXPLICA-EMPRESA-CHATGPT-LIVES8-20261124-PT-B01-v1.jpg` · sha256:7635f950b46e · sujo
- `heygen-aviso/envios/rascunho-EXPLICA-EMPRESA-CHATGPT-LIVES8-20261124-PT-B01-v1.jpg.envio-v3.json` · sha256:a04ab41b1768 · sujo
- `heygen-aviso/envios/rascunho-EXPLICA-FORM-GESTAO-PT-B01-v1.jpg` · sha256:691de5f0a758 · sujo
- `heygen-aviso/envios/rascunho-EXPLICA-FORM-GESTAO-PT-B01-v1.jpg.envio-v3.json` · sha256:d54842f18b79 · sujo
- `heygen-aviso/envios/rascunho-EXPLICA-GEMINI-4-NA-PRATICA-916-PT-B01-v1.jpg` · sha256:f92e48c297d8 · sujo
- `heygen-aviso/envios/rascunho-EXPLICA-IA-CRESCENDO-PT-B01-v1.jpg` · sha256:75f4a2cea5c4 · sujo
- `heygen-aviso/envios/rascunho-EXPLICA-IA-CRESCENDO-PT-B01-v1.jpg.envio-v3.json` · sha256:cf62c3cf3353 · sujo
- `heygen-aviso/envios/rascunho-EXPLICA-IZA-IA-OFFLINE-NOMAD-20261113-PT-B01-v1.jpg` · sha256:f6de0b5b73ff · sujo
- `heygen-aviso/envios/rascunho-EXPLICA-IZA-IA-OFFLINE-NOMAD-20261113-PT-B01-v1.jpg.envio-v3.json` · sha256:91ae377092e8 · sujo
- `heygen-aviso/envios/rascunho-EXPLICA-IZA-IDENTIDADES-FALSAS-20261220-PT-B01-v1.jpg` · sha256:ee115193f226 · sujo
- `heygen-aviso/envios/rascunho-EXPLICA-IZA-IDENTIDADES-FALSAS-20261220-PT-B01-v1.jpg.envio-v3.json` · sha256:b9b5ace14068 · sujo
- `heygen-aviso/envios/rascunho-EXPLICA-NIVEL-IA-LIVES1-A-PT-B01-v1.jpg` · sha256:3668b981f7e8 · sujo
- `heygen-aviso/envios/rascunho-EXPLICA-NIVEL-IA-LIVES1-A-PT-B01-v1.jpg.envio-v3.json` · sha256:460ef4ff2028 · sujo
- `heygen-aviso/envios/rascunho-EXPLICA-NOVO-DOCKER-SHORT-20261220-PT-B01-v1.jpg` · sha256:1a8494e1529f · sujo
- `heygen-aviso/envios/rascunho-EXPLICA-NOVO-DOCKER-SHORT-20261220-PT-B01-v1.jpg.envio-v3.json` · sha256:2c26781cf44a · sujo
- `heygen-aviso/envios/rascunho-EXPLICA-OPENBOT-A2-PT-B01-v1.jpg` · sha256:bb4d986eff39 · sujo
- `heygen-aviso/envios/rascunho-EXPLICA-OPENBOT-A2-PT-B01-v1.jpg.envio-v3.json` · sha256:9f947686c913 · sujo
- `heygen-aviso/envios/rascunho-EXPLICA-SARAEV-PVHJESKPASS-916-PT-B01-v1.jpg` · sha256:c5a2b5631dbd · sujo
- `heygen-aviso/envios/rascunho-EXPLICA-SARAEV-PVHJESKPASS-916-PT-B01-v1.jpg.envio-v3.json` · sha256:b0acd85bdd42 · sujo
- `heygen-aviso/envios/rascunho-EXPLICA-SUL-TEMPORAL-TUPANCIRETA-20261120-PT-B01-v1.jpg` · sha256:66faec18a2e1 · sujo
- `heygen-aviso/envios/rascunho-FUTVIRAL-2026-11-07-semanal-longo-b2.jpg` · sha256:e211e83e9041 · sujo
- `heygen-aviso/envios/rascunho-FUTVIRAL-2026-11-07-semanal-longo-b2.jpg.envio-v3.json` · sha256:fcb2ad65dbf3 · sujo
- `heygen-aviso/envios/rascunho-SAUDEVIRAL-2026-11-23-diario.jpg` · sha256:41ed92ff881b · sujo
- `heygen-aviso/envios/rascunho-SAUDEVIRAL-2026-11-23-diario.jpg.envio-v3.json` · sha256:294ef03077ff · sujo
- `heygen-aviso/envios/rascunho-TESTE-COTA-SIMULA-1351.jpg` · sha256:2759b7548e01 · sujo
- `heygen-aviso/envios/rascunho-TESTE-COTA-SIMULA-1351.jpg.envio-v3.json` · sha256:09805cf4bf79 · sujo
- `heygen-aviso/envios/rascunho-tcj-3b-real-v2.jpg` · sha256:03736daadecc · sujo
- `hindsight-piloto/ia.yaml.antes-niveis-20261124` · sha256:af75c3530ef8 · sujo
- `hindsight-piloto/ia_motor.py.antes-niveis-20261124` · sha256:10a622a7cd5b · sujo
- `hindsight-piloto/resultado.json` · sha256:9ca82b524d42 · sujo
- `hindsight-piloto/resultado.md` · sha256:2152ff81230e · sujo
- `hindsight-piloto/semana-2026-11-14.md` · sha256:debcf0f8d225 · sujo
- `humanoides/00-casal-halo-dourado.png` · sha256:9a92a989f958 · sujo
- `humanoides/01-capacetes-identidade-5.png` · sha256:ab61b94dadb9 · sujo
- `humanoides/02-rostos-femininos-humanos-6.png` · sha256:8d7680eef72e · sujo
- `humanoides/03-rostos-femininos-menos-humano-6.png` · sha256:16519a6cfa9f · sujo
- `humanoides/04-rostos-masculinos-menos-humano-5.png` · sha256:f031fcd7c8ff · sujo
- `humanoides/05-thumb-ela-evolui-sozinha.jpeg` · sha256:e6848dd3a9a9 · sujo
- `humanoides/06-thumb-80-menos-tokens.jpeg` · sha256:b6fb967b1f4b · sujo
- `humanoides/README.md` · sha256:dc02f3579ba8 · sujo
- `ia-execucoes.jsonl` · sha256:c393f6bb2072 · sujo
- `jardim/2026-11-09.md` · sha256:64d21ab9d596 · sujo
- `jardim/2026-11-16.md` · sha256:a06655715bc6 · sujo
- `jardim/2026-11-23.md` · sha256:009d653f1325 · sujo
- `jardim/2026-11-30.md` · sha256:bd9e725a37ec · sujo
- `jardim/2026-12-07.md` · sha256:4dbf91573ff1 · sujo
- `jardim/2026-12-14.md` · sha256:f1092efab59c · sujo
- `jardim/2026-12-21.md` · sha256:e0d6621f7ddc · sujo
- `longrun/2026-10-13-rea-es/folhas/rea-pratico-es.jpg` · sha256:3318ea92e4c6 · sujo
- `longrun/2026-10-13-rea-es/folhas/rea-sem-travas-es.jpg` · sha256:df0a54a7cc71 · sujo
- `longrun/2026-10-13-rea-es/folhas/rea-servidor-es.jpg` · sha256:a3ed963d43e5 · sujo
- `longrun/2026-10-13-rea-es/folhas/rea-tecnico-es.jpg` · sha256:9c3cde689961 · sujo
- `longrun/2026-10-13-rea-es/logs/release-assets.json` · sha256:8ef41a7a51aa · sujo
- `longrun/2026-10-19-fim-capitalismo/canal.md` · sha256:0e812b01e1fd · sujo
- `longrun/2026-10-19-fim-capitalismo/decisions.md` · sha256:4071837ba10a · sujo
- `longrun/2026-10-19-fim-capitalismo/failures.md` · sha256:6f4344f3d04e · sujo
- `longrun/2026-10-19-fim-capitalismo/goal.md` · sha256:9845c4daf8c2 · sujo
- `longrun/2026-10-19-fim-capitalismo/plan.md` · sha256:85efe2edce28 · sujo
- `longrun/2026-10-19-fim-capitalismo/progress.md` · sha256:6f7e774304e1 · sujo
- `longrun/2026-10-19-fim-capitalismo/state.md` · sha256:728cc02816e4 · sujo
- `longrun/2026-10-19-formacao-vendas-v72/LEVANTAMENTO-AREAS.md` · sha256:809be2de1372 · sujo
- `longrun/2026-10-19-iacultivada-v72/canal.md` · sha256:762a617def94 · sujo
- `longrun/2026-10-19-iacultivada-v72/decisions.md` · sha256:4071837ba10a · sujo
- `longrun/2026-10-19-iacultivada-v72/failures.md` · sha256:6f4344f3d04e · sujo
- `longrun/2026-10-19-iacultivada-v72/goal.md` · sha256:4456ed1771eb · sujo
- `longrun/2026-10-19-iacultivada-v72/imagens.sh` · sha256:07e6d5bfe5c9 · sujo
- `longrun/2026-10-19-iacultivada-v72/img-tmp/autonomia/arte.png` · sha256:c850455afdce · sujo
- `longrun/2026-10-19-iacultivada-v72/img-tmp/autonomia/log.txt` · sha256:df04730242fb · sujo
- `longrun/2026-10-19-iacultivada-v72/img-tmp/autonomia/resposta.txt` · sha256:565339bc4d33 · sujo
- `longrun/2026-10-19-iacultivada-v72/img-tmp/capa-en/arte.png` · sha256:35aa00861e8d · sujo
- `longrun/2026-10-19-iacultivada-v72/img-tmp/capa-en/log.txt` · sha256:4ce362b1ea9f · sujo
- `longrun/2026-10-19-iacultivada-v72/img-tmp/capa-en/orig.jpg` · sha256:97b901083f65 · sujo
- `longrun/2026-10-19-iacultivada-v72/img-tmp/capa-en/resposta.txt` · sha256:565339bc4d33 · sujo
- `longrun/2026-10-19-iacultivada-v72/img-tmp/capa-es/arte.png` · sha256:2c9eb4f9e1a9 · sujo
- `longrun/2026-10-19-iacultivada-v72/img-tmp/capa-es/log.txt` · sha256:35e9b0b53506 · sujo
- `longrun/2026-10-19-iacultivada-v72/img-tmp/capa-es/orig.jpg` · sha256:97b901083f65 · sujo
- `longrun/2026-10-19-iacultivada-v72/img-tmp/capa-es/resposta.txt` · sha256:565339bc4d33 · sujo
- `longrun/2026-10-19-iacultivada-v72/img-tmp/capa/arte.png` · sha256:0a43b43f26ec · sujo
- `longrun/2026-10-19-iacultivada-v72/img-tmp/capa/log.txt` · sha256:9e7f9a822563 · sujo
- `longrun/2026-10-19-iacultivada-v72/img-tmp/capa/resposta.txt` · sha256:565339bc4d33 · sujo
- `longrun/2026-10-19-iacultivada-v72/img-tmp/ciclo/arte.png` · sha256:748adc5751ad · sujo
- `longrun/2026-10-19-iacultivada-v72/img-tmp/ciclo/log.txt` · sha256:b98cfef8eba9 · sujo
- `longrun/2026-10-19-iacultivada-v72/img-tmp/ciclo/resposta.txt` · sha256:565339bc4d33 · sujo
- `longrun/2026-10-19-iacultivada-v72/img-tmp/escada/arte.png` · sha256:420aff199541 · sujo
- `longrun/2026-10-19-iacultivada-v72/img-tmp/escada/log.txt` · sha256:4d9e634125c3 · sujo
- `longrun/2026-10-19-iacultivada-v72/img-tmp/escada/resposta.txt` · sha256:565339bc4d33 · sujo
- `longrun/2026-10-19-iacultivada-v72/img-tmp/inicio/arte.png` · sha256:27da0f9d62a8 · sujo
- `longrun/2026-10-19-iacultivada-v72/img-tmp/inicio/log.txt` · sha256:3f7ffe55ad74 · sujo
- `longrun/2026-10-19-iacultivada-v72/img-tmp/inicio/resposta.txt` · sha256:565339bc4d33 · sujo
- `longrun/2026-10-19-iacultivada-v72/img-tmp/jarvis/arte.png` · sha256:89740a6f70f8 · sujo
- `longrun/2026-10-19-iacultivada-v72/img-tmp/jarvis/log.txt` · sha256:3033cadffd0d · sujo
- `longrun/2026-10-19-iacultivada-v72/img-tmp/jarvis/resposta.txt` · sha256:565339bc4d33 · sujo
- `longrun/2026-10-19-iacultivada-v72/img-tmp/negocios/arte.png` · sha256:37b16d2679bb · sujo
- `longrun/2026-10-19-iacultivada-v72/img-tmp/negocios/log.txt` · sha256:64c4a7f8a063 · sujo
- `longrun/2026-10-19-iacultivada-v72/img-tmp/negocios/resposta.txt` · sha256:565339bc4d33 · sujo
- `longrun/2026-10-19-iacultivada-v72/img-tmp/oito-elementos/arte.png` · sha256:cba75a7fce93 · sujo
- `longrun/2026-10-19-iacultivada-v72/img-tmp/oito-elementos/log.txt` · sha256:0e69915df094 · sujo
- `longrun/2026-10-19-iacultivada-v72/img-tmp/oito-elementos/resposta.txt` · sha256:565339bc4d33 · sujo
- `longrun/2026-10-19-iacultivada-v72/img-tmp/semente/arte.png` · sha256:531a35c44dfc · sujo
- `longrun/2026-10-19-iacultivada-v72/img-tmp/semente/log.txt` · sha256:4da15a0a45c6 · sujo
- `longrun/2026-10-19-iacultivada-v72/img-tmp/semente/resposta.txt` · sha256:565339bc4d33 · sujo
- `longrun/2026-10-19-iacultivada-v72/img-tmp/vida-pessoal/arte.png` · sha256:d229125b547e · sujo
- `longrun/2026-10-19-iacultivada-v72/img-tmp/vida-pessoal/log.txt` · sha256:fb84b28902a8 · sujo
- `longrun/2026-10-19-iacultivada-v72/img-tmp/vida-pessoal/resposta.txt` · sha256:565339bc4d33 · sujo
- `longrun/2026-10-19-iacultivada-v72/plan.md` · sha256:85efe2edce28 · sujo
- `longrun/2026-10-19-iacultivada-v72/progress.md` · sha256:6f7e774304e1 · sujo
- `longrun/2026-10-19-iacultivada-v72/state.md` · sha256:76ce8c847ff6 · sujo
- `longrun/2026-10-19-sobreviver-ia/canal.md` · sha256:adccc1ebf6c7 · sujo
- `longrun/2026-10-19-sobreviver-ia/decisions.md` · sha256:4071837ba10a · sujo
- `longrun/2026-10-19-sobreviver-ia/failures.md` · sha256:6f4344f3d04e · sujo
- `longrun/2026-10-19-sobreviver-ia/goal.md` · sha256:46b81a18e418 · sujo
- `longrun/2026-10-19-sobreviver-ia/plan.md` · sha256:85efe2edce28 · sujo
- `longrun/2026-10-19-sobreviver-ia/progress.md` · sha256:9cfba9473167 · sujo
- `longrun/2026-10-19-sobreviver-ia/state.md` · sha256:76ce8c847ff6 · sujo
- `longrun/2026-10-19-videos-atendimento/BRIEF.md` · sha256:e708e6def72f · sujo
- `longrun/2026-10-19-videos-atendimento/canal.md` · sha256:6af71e2ab64e · sujo
- `longrun/2026-10-19-videos-atendimento/decisions.md` · sha256:4071837ba10a · sujo
- `longrun/2026-10-19-videos-atendimento/failures.md` · sha256:6f4344f3d04e · sujo
- `longrun/2026-10-19-videos-atendimento/goal.md` · sha256:a275e1555c40 · sujo
- `longrun/2026-10-19-videos-atendimento/plan.md` · sha256:85efe2edce28 · sujo
- `longrun/2026-10-19-videos-atendimento/progress.md` · sha256:6f7e774304e1 · sujo
- `longrun/2026-10-19-videos-atendimento/reenvio-restaurante.sh` · sha256:1d6265ad4e65 · sujo
- `longrun/2026-10-19-videos-atendimento/state.md` · sha256:a3b56362fc75 · sujo
- `longrun/2026-10-19-videos-atendimento/vigia-cadeias.sh` · sha256:8d63780d66fe · sujo
- `longrun/2026-10-19-videos-formacoes/BRIEF-AGENTE.md` · sha256:1e82a5dcd99c · sujo
- `longrun/2026-10-19-videos-formacoes/FATOS.md` · sha256:24de03c634cd · sujo
- `longrun/2026-10-19-videos-formacoes/canal.md` · sha256:b397d1bd700a · sujo
- `longrun/2026-10-19-videos-formacoes/decisions.md` · sha256:4071837ba10a · sujo
- `longrun/2026-10-19-videos-formacoes/failures.md` · sha256:f4ab75ef8e12 · sujo
- `longrun/2026-10-19-videos-formacoes/goal.md` · sha256:3ad8969155f2 · sujo

### Repo do trabalho: /home/nmaldaner/projetos/inemanews
- commit: ace1e885b1a5109e35f27f0e29344bcc71078f60 · branch: main
- arquivos sujos: 3
- impressão de todos os sujos: 7045b6396f19d456
- `auto/__pycache__/ia_motor.cpython-312.pyc` · sha256:1220d550acf7 · sujo
- `auto/ia.yaml.antes-niveis-20261124` · sha256:385a10cef3d8 · sujo
- `auto/ia_motor.py.antes-niveis-20261124` · sha256:10a622a7cd5b · sujo

### Repo do trabalho: /home/nmaldaner/projetos/verdade-das-redes
- commit: 0aac4cf4030d800937c9a146af67577a1ce20224 · branch: main
- arquivos sujos: 9
- impressão de todos os sujos: 96d4148332d6401c
- `auto/ia.yaml.antes-niveis-20261124` · sha256:11d6b942bc4c · sujo
- `auto/ia_motor.py.antes-niveis-20261124` · sha256:a3a9e2aef1cf · sujo
- `relatorios/semana-2026-11-09.md` · sha256:ec4e1192bb31 · sujo
- `relatorios/semana-2026-11-16.md` · sha256:dfad32497e56 · sujo
- `relatorios/semana-2026-11-23.md` · sha256:3a26deb0d33f · sujo
- `relatorios/semana-2026-11-30.md` · sha256:335ff7112a09 · sujo
- `relatorios/semana-2026-12-07.md` · sha256:3ea84602eddb · sujo
- `relatorios/semana-2026-12-14.md` · sha256:337f77ab9873 · sujo
- `relatorios/semana-2026-12-21.md` · sha256:06c2c7779449 · sujo
<!-- handoff-estado:fim -->
