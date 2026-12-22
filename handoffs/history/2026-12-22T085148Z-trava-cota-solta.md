# Handoff — 2026-12-22 — Trava de cota do Claude se solta sozinha no v3 e nas cópias do ia_motor.py

## Projeto e escopo
openpcbotv3, raiz `~/projetos/openpcbotv3`. O v3 recusava pedidos por "claude sem cota" com a conta inematds com cota. O usuário pediu a soltura automática "no v3 e nas cópias" do ia_motor.py e refazer o pedido do Facebook. Outros repos tocados: `~/projetos/wifi`, `~/projetos/inemanews`, `~/projetos/verdade-das-redes` (commits só locais) e os listados em Estado aceito.

## Objetivo atual
Código entregue. Pronto quando: o job #230701 terminar (entrega no Telegram) e o usuário decidir o push dos três repos parados. Não há tasks/current.md usado nesta sessão.

## Estado aceito
- [confirmed] v3 3.51.43 com soltura automática, enviado ao origin — `src/fila/cota.ts` — evidência: commit 2924d4f; teste: `npx vitest run` → 475 passaram
- [confirmed] Serviço reiniciado com o código novo — evidência: `systemctl --user is-active openpcbotv3` → active; soltarSeSobra presente em `dist/fila/cota.js`
- [confirmed] Trava vencida da inematds zerada à mão no state.sqlite, com cópia antes — evidência: arquivo: `~/.local/state/enginebridge/state.sqlite.bak-20261222-trava-inematds`; commit d3e416c
- [confirmed] 45 cópias do ia_motor.py editadas; a 46ª (clone do finviral em chat-agentes-docker) atualizada por pull — evidência: teste de soltura → 44 passaram; a de `~/projetos/wifi/provedores-independentes/ferramentas/ia_motor.py` tem o mesmo md5 da de minha-escada (testada)
- [confirmed] Commit e push em 17 repos: advviral, aventurasinemavideo, cerebro-vip, contaviral, depoviral, eventosextremospub, finviral, futviral, imobviral, metricool-inematds, metricool-pub2, r7ex, rtex, rtexjp, saudeviral, telegramtopicosindex, yt-pubx — evidência: `git status -sb` sem "ahead" após o push (ex.: r7ex 45f6c2a, yt-pubx 3a72f3f)
- [confirmed] Commits só locais: wifi 3b646de, inemanews ace1e88, verdade-das-redes 7f9b0a7
- [confirmed] 19 pastas `~/projetos/yt-pub-lives*` (sem git) corrigidas direto no arquivo — evidência: teste de soltura passou em cada uma

## Proposto / tentado, não confirmado
- [unverified] Job #230701 (refazer #229779, vídeo do Facebook para inema.ia, portal e Lives3) — visto rodando em 22/12 às 05:05; o resultado não foi conferido (a consulta ao banco exigiu aprovação ao gravar este handoff)
- [?] Soltura automática em situação real — só testada com arquivos e banco simulados; observar na próxima cota que voltar antes da hora

## Decisões
- Só tenta soltar 1 h depois da última recusa ou soltura da conta (tabela `solturas` no state.sqlite) — evita o laço de chamadas recusadas de novembro
- Com medição de até 30 min em `/tmp/cc_limits_*`, solta só se todos os limites estiverem abaixo de 90%; sem medição recente, passa uma chamada como sonda — a medição só é atualizada com terminal aberto na conta
- Bloqueio manual, 429 curto (5 min) e Codex não são soltos
- A recusa original foi do limite semanal da conta inteira, não de um modelo; por isso a trava continua por conta
- O pedido do Facebook foi reenfileirado pela classe FilaSqlite com o input original; `POST /mensagem` foi rejeitado porque responderia só por HTTP, não no Telegram

## Não fazer (restrições e travas)
- Esta cópia da sessão só grava o handoff: não continuar tarefa, não editar outros arquivos, não fazer push, não enviar mensagens nem chamar APIs — fonte: dito pelo usuário em 22/12, só nesta conversa
- Codex e Claude Code somente pela assinatura; nenhuma API sem autorização explícita — fonte: `~/.claude/CLAUDE.md`
- Push de wifi, inemanews e verdade-das-redes: pergunta feita ao usuário, sem resposta; o padrão informado foi ficarem locais — fonte: só nesta conversa
- Toda chamada de LLM do v3 passa por `src/custo/gateway.ts`; nenhum módulo em `src/` acima de 500 linhas; fase 8 (corte do v2) só com ordem explícita — fonte: `CLAUDE.md`

## Arquivos alterados
- `src/fila/cota.ts` — soltura automática
- `src/fila/cota.test.ts` — testes da soltura
- `src/config/env.ts`, `package.json`, `package-lock.json`, `CHANGELOG.md` — versão 3.51.43
- `FALHAS.md` — linha da falha de 22/12
- `CLAUDE.md` — lição nova
- Pré-existentes, não tocados nesta sessão: `agents/comms/CLAUDE.md`, `config/ollama.yaml`, `evolution/docker-compose.yml`, `skills/session-handoff/SKILL.md`, `skills/session-handoff/scripts/handoff-grava.py`, `docs/projetos-n8n/`, `extrator_errors.log` e um backup de .env não versionado
- Fora do projeto: as cópias de ia_motor.py listadas em Estado aceito; `~/.local/state/enginebridge/state.sqlite` — trava zerada

## Memória e regras duráveis tocadas
- `CLAUDE.md` (Lessons) — antes de dizer qual conta travou, ler o CLAUDE_CONFIG_DIR do processo do v3 e a tabela pools

## Verificação
- Rodado: `npx vitest run` → 67 arquivos, 475 testes passaram
- Rodado: `npx tsc --noEmit -p .` → sem erros
- Rodado: teste de soltura (script temporário, já não disponível) em 45 cópias → 44 passaram; 1 FileNotFoundError por falta de ia.yaml na pasta do instalador
- Rodado: os 10 testes existentes (teste_ia.py de r7ex, rtex, rtexjp, eventosextremospub; teste_roteiro_ia.py de advviral, futviral, imobviral, saudeviral, contaviral, finviral) → todos rc=0, OK
- Rodado: chamada real `claude -p` no claude-sonnet-5-6 com a conta inematds → respondeu "ok", sem erro
- Não rodado: resultado do job #230701 — consulta exigiu aprovação
- Não rodado: pasta de testes do yt-pubx — não executada nesta sessão

## Estado em execução
- Processos em segundo plano: nenhum da sessão; o job #230701 pertence ao serviço openpcbotv3 (visto rodando às 05:05; `/cancelar 230701` no bot)
- Servidores / portas: openpcbotv3 em systemd de usuário, 3142
- Worktrees / branches abertos: nenhum

## Perguntas abertas e adiados
- Aberta: enviar os commits parados de wifi, inemanews e verdade-das-redes? — contêm commits anteriores de outras sessões; contagem ao gravar: wifi 20 à frente, inemanews 2 à frente, verdade-das-redes 2 à frente e 1 atrás (precisa integrar o commit cb0cf91 do GitHub)
- Adiado: job #230647 ("então refaça ele lá") — não reenviado; o usuário só pediu o do Facebook
- Adiado: `~/projetos/yt-pub-livesx`, `yt-pub-livesx-master` e `yt-pub-x3` têm versão antiga do ia_motor.py, sem trava nenhuma; não mexidas
- Adiado: `~/projetos/enginebridge` e `~/projetos/execucao-longa/tools/cota.py` só consultam a trava e não soltam sozinhos

## Pela metade
- Push dos três repos — parou em: commits locais feitos — falta: resposta do usuário
- Pedido do Facebook — parou em: job #230701 rodando às 05:05 — falta: conferir o resultado

## Próxima ação exata
Conferir o job #230701 (`/status 230701` no bot ou consulta de leitura ao banco), porque ainda não se sabe se entregou. Se falhou, ler o erro antes de reenviar, para não duplicar publicação. O push dos três repos exige a resposta do usuário.

## Mapa de retomada
- `src/fila/cota.ts` — regra da soltura
- `src/fila/cota.test.ts` — casos cobertos
- `CHANGELOG.md` — entrada 3.51.43
- `FALHAS.md` — causa da falha
- `CLAUDE.md` — regras e lição

## Perguntas-teste
1. Qual é a tarefa atual e o critério de pronto? → soltura automática entregue na 3.51.43; falta conferir o job do Facebook e decidir o push — fonte: `CHANGELOG.md` — chave: `3.51.43`
2. Qual foi a última decisão e por quê? → só tentar soltar 1 h após a última recusa ou soltura, como freio contra laço de recusas — fonte: `src/fila/cota.ts` — chave: `1 h` | `3600`
3. O que não pode mudar (restrição do usuário ou trava)? → toda chamada de LLM passa pelo gateway — fonte: `CLAUDE.md` — chave: `gateway`
4. O que está pela metade? → conferir o job #230701 e o push de wifi, inemanews e verdade-das-redes — fonte: só nesta conversa — chave: `230701`
5. Qual é a próxima ação, por quê, e ela precisa de aprovação? → conferir o job 230701, pois o resultado é desconhecido; leitura não precisa de aprovação do usuário, o push precisa — fonte: só nesta conversa — chave: `230701`

## Checagem de compartilhamento
- Sem segredos, tokens, cookies, dados pessoais ou endpoints privados: sim; o texto do pedido do usuário e o id do chat foram omitidos (estão no job #229779 do banco local)


<!-- handoff-estado:inicio -->
## Estado gravado pelo script (não editar)

Gravado por handoff-grava.py no momento do handoff. `--conferir` compara com o projeto agora.

- commit: 2924d4fb414f026df64edb6b7ff397d5d5236492 · branch: main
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
- `src/fila/cota.ts` · sha256:a2353a52b336 · citado
- `dist/fila/cota.js` · sha256:f0ec84c3af7a · citado
- `src/custo/gateway.ts` · sha256:c69e648d69d2 · citado
- `CLAUDE.md` · sha256:cad27e6cbe87 · citado
- `src/fila/cota.test.ts` · sha256:e21784a30ca7 · citado
- `src/config/env.ts` · sha256:1c731fa96858 · citado
- `package.json` · sha256:d91a2367183e · citado
- `package-lock.json` · sha256:a8e303faadaf · citado
- `CHANGELOG.md` · sha256:7148be10fa00 · citado
- `FALHAS.md` · sha256:4b42962a3555 · citado

### Repo do trabalho: /home/nmaldaner/projetos/wifi
- commit: 066feb5e3401ce54cd076ef7a5de23929a4d6eab · branch: main
- arquivos sujos: 2460 (lista cortada)
- impressão de todos os sujos: 2a1b76f055f7e34c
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
- `continua/estado.json.bak` · sha256:98c5d020a779 · sujo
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
- commit: 7f9b0a7aa82575a9274a65c5ccf06898b312d111 · branch: main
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
