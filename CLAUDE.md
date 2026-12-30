# CLAUDE.md — openpcbotv3

Sucessor do `~/projetos/openpcbotv2`, rodando **ao lado** dele. Plano e arquitetura alvo em
[PLANO-MIGRACAO-V3.md](PLANO-MIGRACAO-V3.md); estado por fase em [CHANGELOG.md](CHANGELOG.md);
como operar em [README.md](README.md).

Estado (2026-09-06): **fases 0–7 no ar** como `systemctl --user` `openpcbotv3` (porta 3142).
Fase 8 (corte) **não** começa sem ordem explícita. O v2 (`openpcbot`) continua em produção.

## Regras herdadas do v2 e do hub `wifi`

- Nunca gerar mídia paga (HeyGen, render, etc.) sem confirmação explícita no momento.
- Ollama só via o serviço systemd (HTTP na 11434). Nunca `ollama serve` paralelo.
- Toda chamada de LLM passa por `src/custo/gateway.ts`. Sem exceção.
- Nenhum módulo em `src/` acima de 500 linhas.
- Falha real → uma linha em `FALHAS.md` antes da próxima tarefa.

## Regras da coexistência com o v2 (até o corte)

- **Token do Telegram é próprio** (`TELEGRAM_BOT_TOKEN_V3`). O do v2 é recusado no boot. Nunca chamar `getUpdates` com token em uso.
- **Mesmas tags de modelo do v2** em `config/ollama.yaml` (`qwen3.8:27b`, `llama3.2`, `bge-m3`). Mudar a tag do `geral` = dois modelões residentes = OOM.
- **Nunca descarregar modelo que o v3 não carregou** (`descarregar_alheios: false`). Tier `pesado` fica desligado.
- **Banco próprio** (`store/openpcbotv3.db`). O banco do v2 só é lido por snapshot (`src/cli/importar.ts`).
- **Slack desligado** aqui (token do v2). **WhatsApp ligado pela Evolution (3.35.17)**, fase 1 só "eu comigo"; ver README §10. Nunca abrir contato/grupo sem o Nei pedir.
- Restart: `bash scripts/instalar-servico.sh` (rebuild + `systemctl --user restart openpcbotv3`). Sem sudo.
- **Destino das mensagens** (Nei, 30/12/2026): v3 só com o que pede resposta, está escrito ou ele pediu; erro e aviso no bot de `INEMA_ERRO_BOT` (v2); vídeo pronto no de `INEMA_ENTREGA_BOT` (ytbot). Chaves no `modelos.env`, trocadas no painel (exb, bloco Destino das mensagens). Alerta novo do v3 passa por `Alertas`; script passa pelo `avisa-v3.sh`. Nunca fixar o bot no código.
- Diagnóstico: `npm run doctor`; logs `journalctl --user -u openpcbotv3 -n 50 --no-pager -o cat`.

## Motores dos agentes (3.36.17)

- Padrão Codex pela assinatura; `/motor codex|claude|padrao` por chat. Configuração própria dos agentes em `config/agentes-ia.yaml` (Codex explícito, Claude mantém fonte central). Operação: [docs/MOTORES-ASSINATURA.md](docs/MOTORES-ASSINATURA.md).
- Versão completa: [docs/PLANO-MULTIPROVEDORES.md](docs/PLANO-MULTIPROVEDORES.md). Exige aprovação em nova sessão. Apoio Astra só após perguntar ao usuário; nenhuma API nova autorizada.

## Git

Remote `inematds/openpcbotv3`; autor `inematds <inematds@gmail.com>` (regra global). Commit por fase; push no fim.

## Self-learning

When I correct you, or you catch yourself making a mistake: before continuing, add the lesson as a one-line rule under ## Lessons, so it never happens again.

## Lessons

- Painel: falta de dado nunca vira estado bom nem some. Sem leitura diz "sem leitura", valor de fábrica que ninguém escolheu diz que não foi escolhido, e o que tem prazos diferentes fica em linhas diferentes. (29/12/2026)

- Painel: cartões lado a lado têm título, barras, linhas e botões na mesma altura, e blocos empilhados usam as mesmas colunas; linha sem dado aparece como "nenhum", não some. Conferir medindo a posição em várias larguras, não só olhando o print. (29/12/2026)

- Painel: trocar uma conta muda tudo o que usa aquela conta (ou oferece "mudar tudo" ao lado); a conta em uso leva ★, como no Jarvis, no pé do menu e nos anéis do Visual (sem quadro no topo do menu nem cartões no alto do Visual: o Nei mandou tirar); e toda tela tem volta, pelo navegador e por botão. (29/12/2026)

- Item do painel que pede ação: o botão abre o lugar que resolve AQUELE item (a sessão, o arquivo, o comando pronto), nunca uma tela geral; a explicação vem da origem, não de frase genérica; e o item precisa poder sair da lista (Feito, Guardar para depois, Ignorar). (28/12/2026)

- Lista do painel: um item se separa do outro por borda visível (não só um fio quase da cor do fundo), cada grupo tem cor com ícone e nome, e só um botão por item é amarelo, o primeiro passo. Tela toda cinza não passa. (29/12/2026)

- "Sem cota": antes de dizer qual conta travou, ler o `CLAUDE_CONFIG_DIR` do processo do v3 e a tabela `pools`; a conta padrão do código (`~/.claude`) não é a que está em uso. (22/12/2026)

- O v3 não tem padrão próprio: regras e skills são as do terminal (`~/.claude/CLAUDE.md` + `~/.claude/skills`; Codex pelas mesmas em `~/.agents/skills`). Nada no prompt do bot pode apontar só `openpcbotv3/skills` nem premiar atalho sobre a skill do padrão. Skill global nova → conferir que o Codex a vê. (09/12/2026, job #192229)

- Roteiro rtexd: explicar a novidade, a consequência para você e a saída prática; não substituir a mensagem por inventário técnico. Texto aprovado é referência de linguagem, não evidência de assinatura obrigatória ou perda de dados. (29/11/2026)

- Alertas do painel sempre mostram data e hora; distinguir data do evento da consulta quando a origem não registra o evento. (28/11/2026)

- Comunidade VIP (e-mail/Telegram): preparar no TLGruposVIP para envio manual; no e-mail reutilizar o HTML completo e os banners das campanhas anteriores, nunca substituir por HTML simples. Divulgação aponta para https://inema.club. Ler COMUNIDADE-VIP-ENVIOS.md. (19/09/2026)

- `keep_alive` do Ollama: `-1` é número, não string; durações são `"10m"`. Validar contra a API antes de assumir o formato do plano.
- Em `execSync('pgrep -f ...')` o próprio `sh -c` entra na contagem; usar `pgrep -x` ou filtrar. `grep -c` sem match sai com código 1: `|| true`.
- Fluxo OAuth dos conectores (`gmail.py/gcal.py auth`): rodar com `python3 -u` e em background com log em arquivo; sem `-u` a URL fica presa no buffer e nada aparece.

- OAuth `run_local_server`: nunca testar o callback com conexão TCP/HTTP; o servidor atende uma única requisição. Verificar listener apenas passivamente.

## Jev (3.3.4)

Roteamento Jev é apenas observação: src/orquestrador/jev.ts. Toda inferência passa por GatewayLLM.decidirJev; não chamar scripts do repo Jev dentro do bot para contornar custo/orçamento. /jev observar|off controla cada chat. Documentação e teste local: docs/JEV.md e npm run jev -- teste.
