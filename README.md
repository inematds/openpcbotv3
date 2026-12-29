# openpcbot v3

[![openpcbot v3: peça pelo Telegram, o seu computador faz](guia/assets/banner.jpg)](https://inematds.github.io/openpcbotv3/guia/)

**🇧🇷 [Português](README.md) · 🇺🇸 [English](README.en.md) · 🇪🇸 [Español](README.es.md)**

## O que é

O openpcbot v3 é um bot do Telegram que você instala no seu computador. Ele recebe o seu pedido, põe na fila, chama o Claude Code ou o Codex (as IAs que mexem em arquivos e rodam programas) e devolve a resposta no chat. Serve para quem já tem uma dessas assinaturas e quer usá-la longe da mesa. Ele lembra do que você disse, só grava nota fixa com a sua aprovação e tem um botão de parar. Precisa de um computador com Linux que fique ligado; o padrão é o Claude, e você troca para o Codex no próprio chat.

Plano e arquitetura: [PLANO-MIGRACAO-V3.md](PLANO-MIGRACAO-V3.md). Estado por fase: [CHANGELOG.md](CHANGELOG.md). Falhas: [FALHAS.md](FALHAS.md).

Bot no Telegram: **@inemav3bot** (o v2 continua no @inemaclaudebot).

**Conectar e-mails, agendas e o Telegram ao cérebro:** [docs/CONECTORES.md](docs/CONECTORES.md).

## Jarvis com várias assinaturas: Claude e Codex

O openpcbotv3 já permite escolher o agente executor por chat. O padrão configurado é **Claude Code pela assinatura** (desde 01/12/2026, quando o Codex ficou sem cota), com modelo pelo nível do `~/.config/inema/modelos.env`: `INEMA_CLAUDE_MENOR` no agente principal e `INEMA_CLAUDE_TOPO` nos especialistas. Codex pela assinatura (nível `INEMA_CODEX_TOPO`, esforço `medium`, conta do `codex-conta.env`) é a alternativa. Cada assinatura precisa de login válido e cota disponível.

| Comando no chat | Resultado |
|---|---|
| `/motor` | Mostra motor, modelo e esforço selecionados. |
| `/motor codex` | Próximos pedidos usam a assinatura Codex. |
| `/motor claude` | Próximos pedidos usam a assinatura Claude Code. |
| `/motor padrao` | Volta ao padrão de `config/agentes-ia.yaml`, atualmente Claude. |
| `/status 12345` | Confere o estado e o motor do job. |
| `/job 12345 continue de onde parou` | Cria uma continuação no motor selecionado agora; substitua o ID pelo real. |

Se o motor atual atingir o limite, confira o pedido e selecione o outro (exemplo: do Claude para o Codex):

```text
/status 12345
/motor codex
/job 12345 continue de onde parou
```

A mudança não exige restart e não altera pedidos já criados. Sessões de Claude e Codex ficam separadas; uma troca abre sessão no outro motor e leva o contexto recente disponível. A continuação por `/job` também leva o pedido original. Isso não transfere integralmente a conversa nem garante que todos os conectores estejam disponíveis nos dois motores. Confira o resultado de publicação, envio ou geração antes de repetir.

Configuração padrão atual:

```yaml
motor: claude
codex:
  modelo: TOPO    # nível do modelos.env (ou um gpt-… explícito)
  esforco: medium
```

```bash
npm run ia -- ver
npm run ia -- validar
```

Esses comandos são locais e não chamam modelos nem verificam login/cota. Uma preferência definida por `/motor` no chat vence o YAML; `/motor padrao` remove essa preferência.

### Troca automática por limite: como poderia funcionar

**Proposta, ainda não implementada.** O próprio código detectaria a recusa explícita por limite, marcaria o motor como indisponível, conferiria as capacidades da alternativa e retomaria a partir do progresso salvo. **Essa decisão por regras não gasta tokens de IA e não precisa de cota restante no Codex.**

Continuar no Claude consome a assinatura dele, inclusive para receber o contexto. A chamada anterior pode já ter consumido cota antes de parar; uma nova chamada para testar disponibilidade também pode consumir. Se houve efeito externo ou o estado estiver incerto, é necessário conferir antes de retomar para não duplicar publicação ou envio. Se ambos estiverem limitados, o bot deve aguardar ou pedir intervenção.

O registro durável de progresso, a troca automática controlada e APIs como agentes completos pertencem à adaptação completa, que aguarda aprovação. Nenhuma API nova foi habilitada nesta etapa.

[Passo a passo no guia](https://inematds.github.io/openpcbotv3/guia/#jeitos) · [Operação e limites](docs/MOTORES-ASSINATURA.md) · [Plano completo](docs/PLANO-MULTIPROVEDORES.md)

## Jev para observar o roteamento

`/jev observar` ativa comparação de rota, agente e skill pelo OpenRouter neste chat; `/jev` mostra o resultado e `/jev off` desliga. Desde a 3.4.4 cada comparação fica guardada: `/jev historico` lista e `/jev relatorio dia|semana` resume (enviado sozinho no Telegram às 8h05 e às segundas 8h10). O roteador atual continua decidindo. Custos passam pelo gateway e aparecem em `/usage`. [Configuração, limites e teste real](docs/JEV.md).

Os comandos Jev também estão na ajuda do bot: envie `/help` ou `/ajuda` para ver a lista e `/ajuda jev` para consultar a explicação detalhada. A observação envia ao provedor a mensagem atual e os critérios de classificação, sem memória ou histórico; as sugestões não alteram rotas nem executam skills.

## 📖 Guia de uso

Guia completo (landing + passo a passo): **https://inematds.github.io/openpcbotv3/guia/**

---

## Instalação técnica

## 1. Subir

```bash
npm install
cp .env.exemplo .env          # TELEGRAM_BOT_TOKEN_V3 = bot PRÓPRIO, do BotFather
npm run doctor                # checa env, Ollama, RAM, CLIs, v2, unit
npx tsx src/cli/importar.ts   # (uma vez) importa memórias do v2 por snapshot
bash scripts/instalar-servico.sh   # unit systemd --user, MemoryMax=2G, Restart=always
```

Sem token do Telegram o serviço sobe mesmo assim com HTTP (`127.0.0.1:3142`) e CLI. O token do v2 é **recusado** (dois `getUpdates` = 409 e bot surdo).

## 2. Operar

| O quê | Como |
|---|---|
| Health (o hub `wifi` consome) | `GET http://127.0.0.1:3142/health` |
| Painel de monitoramento (TV/celular) | `http://127.0.0.1:3142/` ou `/painel` · JSON em `/api/painel` (ver "O processo do painel" na seção 11) |
| Dashboard antigo | `http://127.0.0.1:3142/dashboard` |
| Testar o painel sem ligar o bot | `npx tsx src/cli/painel-teste.ts 3199` (só HTTP do painel, banco só leitura) |
| Falar com o bot sem Telegram | `npm run cli -- "mensagem"` ou `POST /mensagem {"texto":"..."}` |
| Logs | `journalctl --user -u openpcbotv3 -f -o cat` |
| Restart após mudar `src/` ou `.env` | `bash scripts/instalar-servico.sh` |
| Diagnóstico | `npm run doctor` (config) · `npm run doctor -- --deep` (probes reais: manda mensagem no Telegram e roda um job) |
| Parar tudo agora | `/parar tudo <motivo>` no chat; `/retomar` libera |
| Testes | `npm test` (463) |
| Senha do painel (porta 3143) | `npm run painel-senha` (ou `-- --gerar`) |

---

## 3. Como funciona (o caminho de uma mensagem)

```
Telegram / CLI / HTTP
   │  adaptador traduz para o BUS ("mensagem.recebida")
   ▼
ORQUESTRADOR
   ├─ começa com "/"?  → comando (seção 4), responde na hora
   ├─ janela collect 2 s: mensagens seguidas viram uma só
   ├─ ROTEADOR: llama3.2 (local, grátis) devolve JSON {rota, agente, tier, motivo}
   │     "direto"  → conversa, pergunta curta, resumo, tradução
   │     "agente"  → precisa de ferramenta: arquivo, shell, repo, web, skill, calendário
   ├─ CÉREBRO monta o contexto de memória (até 600 tokens, seção 6)
   │
   ├─ direto → GATEWAY LLM (tier local = qwen3.8:27b residente) → resposta
   │           grava turno + memória; se for fato durável, propõe entrada no vault
   │
   └─ agente → job na FILA (lane `agente`, 1 por vez)
               worker roda `codex exec --json` ou `claude -p --output-format json` com prompt em camadas
               (identidade + agente + memória + skills + mensagem)
               resultado volta pelo bus ao chat de origem; custo real registrado
   ▼
GUARDA DE EXFILTRAÇÃO: todo texto que sai é varrido (tokens, keys, JWT, valores do .env) → [REDIGIDO]
```

**Sessão do agente e pausa (3.12.6).** O `claude` do chat é retomado (`--resume`) só enquanto o cache do provedor vale: até 55 min depois da última resposta. Aos 40–52 min parada, o cron `resumo-sessoes` roda uma cópia da sessão (`--fork-session`, cache quente, sem ferramentas que escrevem) que escreve um resumo de retomada (pedido, o que foi feito com caminhos, o que falta, decisões do Nei) e guarda em `sessions.resumo`. Depois de 55 min (até 24 h), o pedido seguinte abre sessão NOVA com esse resumo + as 6 últimas mensagens do chat no prompt. `/novo` descarta tudo isso. Hook que barrar o prompt (ex.: aviso de cache vencido do hook-longrun) faz o bot repetir uma vez em sessão nova; se barrar de novo, o job falha com o motivo (3.11.6).

Especialistas em paralelo (padrão grokky): quando o roteador indica `consultar`, até 2 agentes **só leitura** (ex.: `research`) rodam antes e o `lead` recebe as saídas deles no prompt. Só o lead escreve.

---

## 4. Comandos no chat

| Comando | Faz |
|---|---|
| `/status [id]` | fila por lane (rodando/pendente) ou detalhe de um job com resultado/erro |
| `/cancelar <id>` · `/prioridade <id> <n>` | opera a fila |
| `/usage` | custo hoje/semana/mês, por tier e por agente, orçamento |
| `/health` | Ollama (modelos carregados, latência), RAM/swap, RSS do processo, fila, heartbeat, canais |
| `/ollama status\|preflight <m>\|descarregar <m>` | gestor do Ollama (descarregar recusa modelo que não é do v3) |
| `/memoria lista\|buscar <t>\|salvar <t>\|esquecer <id>\|propostas\|aprovar <id>\|descartar <id>` | cérebro e vault |
| `/tarefa add [quando] <texto>` · `/tarefa lista` · `/tarefa feita <id>` | suas tarefas; `quando` = `em 2h`, `amanhã 9h`, `sex 10h`, `15/09 14:30` |
| `/daily` | resumo: tarefas, feitas nas últimas 24 h, custo do dia, fila, Ollama, MEMORY.md |
| `/cron lista\|on <nome>\|off <nome>` | tarefas agendadas |
| `/fontes` · `/fontes ingerir [gmail|agenda]` | chats observados e o que já virou memória ([docs/CONECTORES.md](docs/CONECTORES.md)) |
| `/agentes` · `/skills` | o que está instalado |
| `@<agente> texto` | manda direto para um agente (ex.: `@mostratec`); palavras em `gatilhos:` do `agent.yaml` fazem o mesmo |
| `/novo` | limpa sessão do CLI e histórico do chat · `/compress` só a sessão |
| `/consolidar` | roda a consolidação de memória agora |
| `/parar [tudo\|agentes\|<agente>] [motivo]` · `/retomar [alvo]` | interruptores persistentes; `/parar` sozinho lista |
| `/fila [collect\|followup\|steer\|interrupt]` | como tratar mensagem que chega com outra em curso (por chat) |
| `/personality [nome\|off]` | persona deste chat (`personalidades/*.md`, somada a `IDENTIDADE.md`) |
| `/context [detail] [texto]` | tokens por camada do prompt, direto e agente |
| `/jev [observar\|off]` | ativa/desativa a comparação neste chat; sem argumento, mostra o estado e a última sugestão com custo |
| `/jev historico [n]` | últimas n comparações (padrão 10, máx. 50) com concordância acumulada |
| `/jev relatorio dia\|semana` | resumo das últimas 24 h ou 7 dias: concordância, confiança, divergências, custo |
| `/ajuda jev` | explica a observação Jev, os dados enviados e seus limites |
| `/chatid` · `/versao` · `/ajuda` · `/help` | identificação do chat, versão e lista de comandos |

---

## 5. Fila (`src/fila/`, portada do inemaccbot)

SQLite com claim atômico (`UPDATE ... RETURNING`), lease com heartbeat a cada 30 s, backoff exponencial, idempotência por `idem_key`, cancelamento sem corrida, drain gracioso no `SIGTERM` (renova lease enquanto espera, aborta após 110 s). Jobs nunca são apagados: são o histórico.

Lanes e concorrência (`src/fila/filas.ts`):

| lane | conc. | uso |
|---|---|---|
| `chat` | 2 | resposta direta que chegou durante outra em curso |
| `agente` | 1 | `claude -p` (cada um ~500 MB de RAM) |
| `ollama` | 1 | consolidação, embeddings |
| `cron` | 1 | tarefas agendadas |
| `io` | 4 | rede/arquivo, junção de especialistas |

Todo job com `chat_id` avisa o chat ao terminar (sucesso ou falha). Se o envio falhar, uma varredura a cada 20 s reentrega.

---

## 6. Cérebro (`src/cerebro/`)

**Memórias** (tabela `memories`, igual à do v2): cada mensagem sua com mais de 20 caracteres vira uma memória, classificada por regex PT-BR + inglês em `semantic` (durável: "meu", "prefiro", "sempre", "nunca", "lembra", "moro em", "meu nome"...) ou `episodic`. Pergunta nunca vira fato. Dedupe por hash da frase normalizada.

**Salience**: começa em 1.0, +0.1 a cada uso; decai por dia sem uso (semântica 0,5 %, episódica 2 %); abaixo de 0.05 e sem acesso há 30 dias, é apagada.

**Busca**: FTS5 (palavra-chave) + vetor `bge-m3` (BLOB de 1024 floats, cosseno em JS). Vetores são indexados pelo cron `indexar-memoria` a cada 15 min.

**Contexto no prompt** (3 camadas, teto 600 tokens): 3 por palavra-chave, 3 por vetor, 3 mais importantes, 3 mais recentes, sem repetir, mais 3 insights.

**Consolidação noturna** (cron 4h, no Ollama, custo zero): funde duplicatas (fica a mais recente), detecta contradições por data (a antiga recebe `superseded_by`, nunca é apagada) e gera até 3 insights por chat.

**Vault curado** (`~/vault/MEMORY.md` e `USER.md`): o bot propõe, você aprova (`/memoria aprovar <id>`). Nada é escrito sem aprovação. `USER.md` entra no prompt de toda conversa.

**Importação do v2**: `VACUUM INTO` faz um snapshot consistente do banco do v2 (que continua em uso) e insere com `origem='v2'`. Idempotente.

**Loop de aprendizado de skills**: rascunhos vão para `skills/_rascunhos/`; nunca são promovidos sozinhos.

**Roteiro direto (`rtexd`)**: skill em projeto próprio (`~/projetos/rtexd`, repo inematds/rtexd; `skills/rtexd` é link) criada por pedido do Nei. Explica a novidade, o problema concreto e a saída prática, preservando a linguagem aprovada. Não cria um novo motor de vídeo.

O processo, do início ao fim (rtexd):

1. 🧠 Nei pede `use a skill rtexd: <tema>` no chat ou CLI.
2. 🧠 O agente lê `~/projetos/rtexd/SKILL.md` e sua referência, escreve a fala e confere as afirmações nas fontes pertinentes.
3. ⚙️ Para validar a instalação local: `node --input-type=module -e "import {listarSkills} from './dist/orquestrador/skills.js'; console.log(listarSkills().find(s => s.id === 'rtexd'))"`. O serviço mantém o catálogo em cache; uma instalação nova aparece nele após reiniciar em janela segura, sem interromper jobs.
4. 🧠 O agente entrega o roteiro. Quando o pedido incluir vídeo ou publicação, segue o motor e a fila autorizados para aquela peça, com revisão antes de gerar o avatar.

---

## 7. Gestor do Ollama (`src/ollama/`)

Só HTTP com o serviço systemd (nunca `ollama serve`). `config/ollama.yaml`:

| papel | modelo | por quê |
|---|---|---|
| `roteador` | `llama3.2` | classificação em JSON, 2 s, 4 GB |
| `geral` | `qwen3.8:27b`, residente | **mesma tag do v2**: um único modelo serve os dois bots |
| `embed` | `bge-m3` | vetores da memória, 0,7 GB |
| `pesado` | `llama3.1:70b`, **desligado** | 42 GB; só depois do corte |

**Preflight** antes de qualquer chamada local: modelo já residente passa; pequeno precisa de tamanho + 4 GB livres; grande não residente precisa de `PISO_RAM_GB` (40) e de **nenhum outro grande carregado**. Se falhar, cai para o tier barato e alerta. O v3 **nunca descarrega** modelo que não carregou (pode ser do v2).

**Probe** a cada 60 s: `/api/ps`, latência de um "ok" no roteador, RAM. Alerta se Ollama fora, latência > 5 s, RAM < 10 GB, dois modelos grandes residentes.

---

## 8. Custo (`src/custo/`)

`gateway.ts` é o **único** ponto por onde uma chamada de LLM passa (inclusive embeddings). Ordem: orçamento → escolhe provedor pelo tier → preflight de RAM (se local) → chama → mede latência → calcula custo → grava em `chamadas_llm`.

| tier | provedor | modelo | quando |
|---|---|---|---|
| `local` | Ollama | qwen3.8:27b | padrão; custo 0 |
| `barato` | OpenRouter | claude-haiku-4.5 | raciocínio longo em resposta direta, ou Ollama sem RAM |
| `premium` | `claude -p` (CLI) | sonnet/opus por agente | rota agente; custo real vem do próprio CLI |

Orçamento (`config/orcamento.yaml`, `ORCAMENTO_MENSAL_USD`): aviso a 70 %, **trava a 100 %** (só Ollama passa). Subir de tier registra o motivo.

---

## 9. Tarefas, cron e heartbeat (`src/tarefas/`)

- **Cron** vira job na fila com `idem_key = nome@ocorrência` (nunca dispara duas vezes). Sessão `isolada` (contexto limpo) ou `principal`. Padrão: `lembretes` (1 min), `resumo-sessoes` (1 min, seção 3), `indexar-memoria` (15 min), `decaimento` (3h30), `consolidacao-noturna` (4h), `backup-noturno` (4h15), `daily-8h`.
- **Heartbeat** a cada 30 min: recupera leases vencidos, cancela zumbi (rodando > 2× o timeout de 20 min), alerta 3 falhas da mesma tarefa em 1 h.
- **Suas tarefas** (`tarefas_usuario`): lembrete por data, resumo no `/daily`.

---

## 9b. Controle da conversa (fase 9: interruptores, modos de fila, persona, contexto)

Tudo desta seção fica na tabela `prefs` (KV por chat; `'*'` é global) e sobrevive a restart.

### Interruptores (`/parar`, `/retomar`)

| Alvo | O que bloqueia | O que continua |
|---|---|---|
| `tudo` | qualquer resposta (Telegram, CLI, HTTP, cron→responder) e qualquer agente | comandos de barra; manutenção na lane `ollama` (consolidação, ingestão, indexação, backup) |
| `agentes` | despacho de `claude -p` (lead e especialistas) | resposta direta no Ollama |
| `agente:<id>` | só aquele agente (`/parar ops quebrou`) | o resto |

- `/parar` sozinho lista o que está ligado, com motivo. `/retomar` sem alvo desliga todos.
- Ligar cancela o que está em voo nas lanes `chat`, `agente` e `io` que bate com o alvo. Um `claude -p` em execução morre na batida seguinte do worker (até 30 s).
- Job enfileirado **antes** do `/parar` falha ao ser pego, com o motivo, sem gastar token.

### Modos de fila (`/fila`)

O que fazer com uma mensagem que chega enquanto outra está em curso. Por chat; padrão `collect`.

| Modo | Comportamento | Diferença para o openclaw |
|---|---|---|
| `collect` | junta mensagens seguidas por 2 s e responde uma vez | igual |
| `followup` | sem janela; se ocupado, entra na fila e responde depois | igual |
| `steer` | se ocupado, **substitui** o que estava na fila deste chat pela nova, prioridade alta | o openclaw injeta no agente em execução; com `claude -p` em subprocesso não dá, então a mensagem só entra quando o agente atual terminar |
| `interrupt` | cancela fila e agentes deste chat (por `flow_ref = canal:chat`) e responde à nova agora | resposta direta já em voo no Ollama não é abortável: ela termina e é descartada (contador de geração por chat) |

### Persona (`/personality`, `SOUL.md`)

Três camadas, sempre somadas, nesta ordem no prompt:

1. `IDENTIDADE.md` (raiz): a base, nunca sai.
2. `agents/<id>/SOUL.md`: persona fixa daquele agente (opcional; precisa de restart para o registry reler).
3. `personalidades/<nome>.md`: escolhida por chat com `/personality <nome>`; `/personality off` volta ao padrão. Vale para resposta direta e agentes.

Trocar a personalidade apaga as sessões `--resume` do chat, senão o agente retomaria com a voz antiga por até 55 min. Exemplos que já vêm: `curto`, `professor`. Criar uma = um `.md` novo na pasta.

### `/context [detail] [texto]`

Mede, sem chamar modelo de chat, quanto do prompt é cada camada (identidade, persona, `USER.md`, memória e insights, histórico, skills, regras, mensagem), para a resposta direta e para o agente. `detail` lista os itens de memória e histórico. Sem `texto`, usa a última mensagem sua do chat como consulta. O retrieval roda em modo somente leitura: `/context` não infla saliência.

### `doctor --deep`

`npm run doctor -- --deep` acrescenta quatro probes que **exercitam** o sistema, marcados como probe: `GET /health` do serviço; `sendMessage` no Telegram para o `ALLOWED_CHAT_ID` (nunca `getUpdates`); uma chamada ao modelo `roteador` pelo gateway de custo em banco de memória (não entra em `chamadas_llm`); e um job `doctor-probe` na lane `io` que o worker do serviço precisa pegar e concluir em 30 s (falha com "serviço antigo" se o binário no ar não tiver a tarefa: reinstale).

### MCP por agente (`mcp_config`)

No `agents/<id>/agent.yaml`, `mcp_config: mcp.json` (caminho relativo à pasta) faz o `claude -p` subir com `--mcp-config <arquivo> --strict-mcp-config`: o agente vê **só** esses servidores. Sem a chave, herda os MCP do `~/.claude` como sempre. Modelo em `agents/_template/mcp.json.example`. Um cliente MCP nativo no caminho Ollama está anotado como fase 10 em [docs/INCORPORAR-V3.md](docs/INCORPORAR-V3.md), sem ordem de início.

---

## 10. Canais (`src/canais/`)

- **Telegram** (grammy): só o `ALLOWED_CHAT_ID`; markdown simples vira HTML; mensagens longas fatiadas; 409 vira log, não loop.
- **CLI**: stdin/stdout quando há TTY ou `--cli`.
- **HTTP**: `127.0.0.1` por padrão (`POST /mensagem` dispara agente com permissões). Expor na LAN só com `HTTP_BIND_V3=0.0.0.0` **e** `DASHBOARD_TOKEN_V3`. Rotas do painel em `src/painel/http-painel.ts` (`/painel`, `/api/painel[/<grupo>]`, `/api/painel/falha`, `POST /api/vagas`).
- **Slack**: Web API via fetch, probe de OAuth no doctor; desligado até o corte (token é do v2).
- **WhatsApp** (3.35.17, Evolution API v2 em Docker — `evolution/`): o número pessoal do Nei entra como aparelho conectado. **Fase 1: só a conversa "eu comigo" vira comando**, e só ela recebe resposta (prefixo `🤖`). Contatos, grupos, status e o que o Nei manda a outras pessoas são descartados no filtro (`whatsapp-filtro.ts`) sem log de texto nem nome; a Evolution não grava mensagens (`DATABASE_SAVE_*=false`) e ignora grupos (`groupsIgnore`). Entrada por webhook num ouvinte próprio (`10.95.31.1:3144`, só `POST /webhook/evolution/<segredo>`, só da rede docker); a 3142 continua no loopback. Recusa ligar se o v2 tiver `WHATSAPP_ENABLED` ligado.
  - O processo, do início ao fim:
    1. ⚙️ `cd evolution && docker compose -p evolution-v3 up -d` (Evolution em `127.0.0.1:18095`, segredos em `evolution/.env`).
    2. ⚙️ `python3 evolution/evo.py criar` (instância `pessoal`, grupos ignorados, sem histórico).
    3. 🧠 `python3 evolution/evo.py qr` → o Nei lê o QR no celular (Aparelhos conectados).
    4. ⚙️ `WHATSAPP_ENABLED=1` no `.env` do v3 + `bash scripts/instalar-servico.sh`.
    5. 🧠 O Nei escreve na conversa com ele mesmo; o bot responde ali. `evo.py estado` confere; `evo.py sair` desconecta.

---

## 11. Telemetria e alertas

Logs pino JSON no journal. `GET /health` devolve `ok` (Ollama online, RAM ≥ 10 GB, heartbeat < 90 min) mais fila, modelos, RAM, orçamento. Alertas com dedupe de 30 min por chave, entregues no chat permitido do Telegram: Ollama fora, RAM baixa, lease morto, zumbi, 3 falhas, orçamento 70 %/100 %.

Dashboard antigo (`/dashboard`): health, Ollama/RAM, fila por lane, custo 14 dias (sparkline) e por tier/agente, memória, jobs recentes. Atualiza a cada 10 s.

### Painel de monitoramento (3.13.6, `src/painel/`)

Tela para ficar aberta numa TV (1920×1080 sem rolagem) ou no celular (uma coluna). Nove grupos: Esperando você · Máquina · Bots · Produção · Publicação · Créditos e logins · Sites · Vagas · Terminais. Clique abre o detalhe. Produção, Publicação e Terminais têm três modos (Lista, Ícones, Imagens), guardados no navegador. Faixa de alerta no topo; "Voz" (pt-BR, desligada por padrão) fala só alerta novo.

Não gasta token nem modelo: só lê `/proc`, `statfs`, o banco do v3, o `inemaccbot.db` (somente leitura), o fim dos JSONL, `journalctl`/`systemctl --user` e os comandos `fila-vaga`/`terminais` do hub, tudo com cache (painel 5 s, timers 60 s, GPU 5 min, boots 10 min). Medido: ~10 ms e ~20 ms de CPU por leitura quente; a primeira leitura fria ~250 ms.

**O processo do painel, do início ao fim**

1. ⚙️ O navegador pede `GET /api/painel` a cada 15 s (troca só o cartão que mudou).
2. ⚙️ `agregador.ts` coleta cada grupo isolado; fonte ausente vira "sem dados" no cartão, nunca erro 500.
3. ⚙️ `alertas.ts` aplica as regras (lista única): disco > 90 %, memória < 10 GB, GPU sem memória na última hora, reinício < 6 h, job/rodada falhou (24 h), rodada presa > 90 min, fila com erro recente (48 h), site fora, limite > 80 %, serviço parado, terminal interrompido, aviso manual a ≤ 2 dias.
4. ⚙️ Sites: um GET por site a cada 5 min, só enquanto alguém olha o painel (`PAINEL_SITES=0` desliga). Lista em `~/.config/inema/painel-sites.json`.
5. 🧠 Avisos manuais (ex.: "OAuth YouTube: conferir") em `~/.config/inema/painel-avisos.json` (`[{titulo, ate, nivel}]`).
6. 🧠 Calor: no detalhe de Temperatura (Jarvis e Central), o Nei muda o limite "menos renders a partir de N °C" (`POST /api/calor`, grava `~/.config/inema/calor.json`). ⚙️ A `guarda-calor.service` (wifi) lê a cada 10 s e cria o teto que a fila de vagas respeita.
   🧠 Trocar conta ou motor (3.59.62): Central → **Contas** (leva tradutor, crítico e revisor) ou **Chavear o exb** (exb, bots, etapas e papéis entre Claude e Codex, com quem confere quem e o modelo de cada nível). Tudo é rascunho até **Aplicar**. ⚙️ Quem grava é o `motor-troca` do enginebridge.
7. 🧠 Vagas: o Nei muda no detalhe de Vagas (−/+) ou no terminal com `vagas <classe> <n>`. O painel chama o mesmo comando (`execFile`, sem shell); exige `DASHBOARD_TOKEN_V3` e o token no cabeçalho Bearer. Sem token, a tela fica só leitura.
8. ⚙️ Alerta no Telegram: pronto e DESLIGADO (`PAINEL_ALERTA_TELEGRAM=1` liga; nunca repete a mesma chave, estado em `store/painel-avisados.json`).
9. ⚙️ Ocorrências (3.45.25): cada alerta e item de "Esperando você" tem chave fixa; `ocorrencias.ts` guarda em `store/painel-ocorrencias.json` desde quando a ocorrência atual existe. Item que some por 15 min numa leitura válida e volta ganha ocorrência nova.
10. 🧠 No Jarvis, cada item tem **Visto** (fica na lista, apagado, sem cobrar), **Depois** (esconde por 3 h) e **Feito** (sai da lista e só volta se o erro surgir de novo). As marcas ficam no navegador.
11. 🧠 Nível dos motores: o Nei define o nível de autonomia de cada motor em `~/.config/inema/motores-nivel.json` (ex.: `"rtex": "AL4"`). O card **Motores e níveis** mostra o nível, as execuções de 7 dias e a **quarentena**: etapa cujo modelo ou motor mudou fica marcada até 5 execuções limpas seguidas (uma falha zera). A quarentena não muda o nível.

Cards de rotina (3.45.25): **Relatórios da manhã** (chegou hoje ou não, com a hora prevista), **Zelador** (pauta semanal com as propostas sem decisão e o link do painel dele), **Vigias** (todo timer com "vigia" ou "continua" no nome: ligado, última rodada, próxima), **EngineBridge** (conta ativa do Claude e do Codex, contas suspensas por cota, modelo de cada nível do `modelos.env`, execuções de 24 h lidas dos `ia-execucoes.jsonl`). O card do Codex lista toda pasta `~/.codex*` com login; conta sem uso há mais de 7 dias aparece como parada.

Desde a 3.57.61, "ligado" segue a chave do painel do x3 e, sem chave, a ficha; e cada item de **Esperando você** na Central diz o que fazer e leva ao lugar. Cards **x4v** e **x4** (3.60.64): números da máquina de cortes e o botão para os painéis das portas 8241 e 8240. Eles abrem em `/x4v` e `/x4` do próprio ccc (3.61.64), com o mesmo login, pela internet, pela rede local ou pelo Tailscale (`src/painel/repasse.ts`). Cards de publicação (3.55.59): **x3** (cada live com canal, marca, YouTube e redes) e **Metricool** (cada marca com as lives e contas). Lidos das fichas do `yt-pub-x3/canais`, sem consultar o Metricool. Na Central, grupo de menu **Publicação**.

**Versão JARVIS (3.14.7):** `/jarvis` mostra os mesmos dados no visual HUD do kit jarvis-painel (núcleo com anéis, bom dia falado, teclas 1–4). Mesmo login. Desde 20/11 o clássico está desativado (`/` e `/painel` levam ao Jarvis) e o botão "Painel clássico" saiu em 3.45.25. Só lê.

**Terminais (3.15.7):** cada sessão mostra quem abriu (👤 você no terminal × 🤖 agente: timer, bot, outra sessão), modelo, contexto, custo e último pedido, lidos do retrato que a statusline grava em `~/.local/share/inema/terminais/estado/` e do transcript. A conversa abre só para leitura (`/api/painel/terminal`, segredos mascarados).

**Painel pela rede local / túnel, com senha (3.13.7)**

A porta **3142 nunca sai do loopback**: ela tem o `POST /mensagem`, que chega a um agente com permissão total. Para a LAN ou para o túnel (ccc.inema.pro) existe a **porta própria do painel, 3143**, que só serve login, painel, vagas e o repasse de `/x4v` e `/x4` (qualquer outra rota → 404).

1. 🧠 Definir a senha (uma vez): `npm run painel-senha` (pede duas vezes, sem mostrar) ou `npm run painel-senha -- --gerar` (cria uma forte e a escreve UMA vez em `~/.config/inema/painel-senha-inicial.txt`; leia, guarde e apague). Só o hash scrypt fica em `~/.config/inema/painel-senha.json` (600). Trocar a senha derruba todas as sessões.
2. ⚙️ Para a rede local, no `.env` do v3: `PAINEL_BIND=0.0.0.0` (porta `PAINEL_PORT=3143`). Sem senha definida o painel recusa sair do loopback. Depois: `bash scripts/instalar-servico.sh`.
3. 🧠 Abrir `http://<IP-da-máquina>:3143/` → tela de login. O aparelho fica lembrado por 365 dias, renovados a cada uso; o navegador pode guardar a senha. "Sair deste aparelho" e "Sair de todos" no topo do painel.
4. 🧠 Com sessão, as vagas mudam pelo detalhe de Vagas (sem token Bearer; CSRF por `X-Painel` + Origin).
5. ⚙️ Túnel (depois): cloudflared aponta `ccc.inema.pro` para `http://127.0.0.1:3143`. O cookie ganha `Secure` com `X-Forwarded-Proto: https`; o limite de tentativas usa `CF-Connecting-IP`.
6. 🧠 Google (depois): criar a aplicação no Cloudflare Access e definir `PAINEL_CF_ACCESS_AUD`, `PAINEL_CF_ACCESS_TEAM` e `PAINEL_EMAILS` (lista de e-mails aceitos). Sem essas três, o caminho Google fica desligado.

| variável | padrão | |
|---|---|---|
| `PAINEL_PORT` | 3143 | `0` desliga o servidor do painel |
| `PAINEL_BIND` | 127.0.0.1 | `0.0.0.0` para a LAN (exige senha) |
| `PAINEL_SENHA_ARQ` | `~/.config/inema/painel-senha.json` | |
| `PAINEL_CF_ACCESS_AUD` / `PAINEL_CF_ACCESS_TEAM` / `PAINEL_EMAILS` | | login Google via Cloudflare Access |

Backup noturno: `VACUUM INTO` + `age` (se `AGE_RECIPIENT`) ou gzip, retenção 14, em `store/backups/`.

---

## 12. Garantias de memória na coexistência com o v2

- **Mesmas tags do v2**: um modelo residente para os dois bots. Mudar a tag do `geral` sem mudar no v2 = dois modelões = OOM.
- **Preflight de RAM** e política de 1 grande residente; nunca descarrega modelo alheio; 70b desligado.
- **Unit com `MemoryHigh=1.5G` / `MemoryMax=2G`** (cgroup v2 delegado, verificado) e `--max-old-space-size=1024`. Pico observado: ~1 GB com um `claude -p`.
- Lane `agente` com concorrência 1. WhatsApp/Slack desligados.
- O `keep_alive: -1` do modelo geral fixa 17 GB na RAM (a máquina foi de 57 para 35 GB livres). É o desenho do plano; para soltar, troque para `10m` em `config/ollama.yaml`.

---

## 13. Configuração

`.env` do v3 (só o específico; keys compartilhadas vêm em runtime do `.env` do v2):

| variável | default | |
|---|---|---|
| `TELEGRAM_BOT_TOKEN_V3` | | token próprio; o do v2 é recusado |
| `PORT_V3` | 3142 | |
| `HTTP_BIND_V3` | 127.0.0.1 | |
| `DASHBOARD_TOKEN_V3` | | protege `/` e `/api/*`; sem ele o `POST /api/vagas` responde 403 |
| `PAINEL_SITES` | 1 | `0` desliga a checagem dos sites |
| `PAINEL_ALERTA_TELEGRAM` | 0 | `1` liga o aviso de alerta novo no Telegram (aguarda OK do Nei) |
| `VAGAS_ARQ` | `~/.config/inema/vagas.json` | mesmo override do comando `vagas` |
| `PISO_RAM_GB` | 40 | GB livres para carregar modelo grande |
| `ORCAMENTO_MENSAL_USD` | 50 | |
| `SLACK_ENABLED` / `WHATSAPP_ENABLED` | 0 | |
| `AGE_RECIPIENT` | | backup cifrado |
| (tabela `prefs`) | | interruptores, modo de fila e personalidade por chat; `/parar`, `/fila`, `/personality` gravam aqui |
| `CLAUDE_BIN` / `CODEX_BIN` | claude / codex | |

YAML em `config/`: `ollama.yaml` (papéis, piso, probe), `precos.yaml` (USD/1M tokens, tiers), `orcamento.yaml`.

---

## 14. Layout

```
src/
  bus/           barramento de eventos tipado
  canais/        telegram · cli · http(+dashboard) · slack · whatsapp(stub) · guarda de exfiltração
  painel/        painel de monitoramento: fontes/ (máquina, bots, produção, publicação, créditos, sites, vagas, terminais) · alertas · tela/
  fila/          store/worker/runner portados do inemaccbot (lanes: chat, agente, ollama, cron, io)
  orquestrador/  orquestrador · roteador · comandos · agente-cli · skills · agentes · tarefas-fila
  ollama/        gestor (registry, preflight, probe) · cliente HTTP · ram
  custo/         gateway (único ponto de LLM) · registro · orçamento · preços
  provedores/    ollama · openrouter · anthropic
  cerebro/       memoria (FTS5+vetor) · contexto (3 camadas) · consolidacao · vault · importar-v2
  tarefas/       cron · heartbeat · usuario · padrao
  telemetria/    logger pino · alertas com dedupe
  dashboard/     html
  cli/           doctor · importar · chat
  db/            abrir · migrations (com checksum) · backup
config/          ollama.yaml · precos.yaml · orcamento.yaml
systemd/         openpcbotv3.service
skills/, agents/ copiados do v2 como estão (skills/_rascunhos = loop de aprendizado)
IDENTIDADE.md    persona e limites do bot (entra em todo prompt)
```

Regras: nenhum módulo acima de 500 linhas; toda chamada de LLM passa por `custo/gateway.ts`; Ollama só por HTTP; falha real vira linha em `FALHAS.md`.

## 15. O que ainda não está

- **Fase 8 (corte)**: trocar o token de produção, v2 só leitura por 30 dias, arquivar. Só com ordem explícita.
- **Fase 10 (anotada)**: cliente MCP nativo no caminho Ollama, servidor MCP do inemavox, voz no Telegram ([docs/VOZ-TELEGRAM.md](docs/VOZ-TELEGRAM.md) — hoje só o v2 tem), `/retry` `/undo`, rodapé de uso, saúde de skills ([docs/INCORPORAR-V3.md](docs/INCORPORAR-V3.md)).
- WhatsApp fase 2+ (resumo de grupos escolhidos, listas de contatos, envio com confirmação), Slack ligado.
- `steer` não injeta no agente em execução (ver 9b).
- Retenção da tabela `jobs` (hoje nunca purga; ~1,5 k linhas/dia com o cron de lembretes).
- Memória guarda a frase inteira, não um fato extraído.
