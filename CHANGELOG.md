# CHANGELOG — openpcbotv3

## 3.62.70 · 01/01/2027

- **Aviso de renovação no Jarvis e na Central** (Nei, 01/01: "quero ter monitoramento disso no jarvis e no central"): a rotina que avisa quem vai vencer ou venceu (VPS1, `cobranca-vip.timer`) entra em Pay e bancos pelo pay-monitor: avisos em 24 h e 7 dias, fila, quem ficou com a Tiza, bot bloqueado, quantos renovaram e se o envio está ligado ou travado. O card da Central ganha o detalhe de cada robô; no Jarvis a linha "PIX 7 dias" passa a usar o nome do que cada robô conta.

## 3.62.69 · 01/01/2027

- **Ligações do Metricool no Jarvis e na Central** (Nei, 01/01: "no jarvis e no central coloque o número de ligações do metricool também"): o card Metricool passa a mostrar quantas redes estão ligadas, com o total por rede e por marca, o que o x3 não usa e o que ele espera e não está ligado. O número vem do próprio Metricool, da coleta diária das 06:30 do `verdade-das-redes` (`dados/metricool/marcas.json`), com a data da leitura; sem o arquivo, diz "sem leitura".

## 3.62.68 · 01/01/2027

- **Publicações do x3 no Jarvis e na Central** (Nei, 01/01: "o status das publicações está atualizado no jarvis e no central"; "também o que temos de fila no dgx"): os números de vídeos do dia, da semana e os últimos publicados liam só o histórico do envio direto e nunca contaram o x3; agora somam os dois. Os cards x3 e x4 mostram o que saiu hoje, a fila pronta na VPS6, o que ainda está no DGX (esperando, a caminho, no HD), os canais travados pelo alerta de poucas views e uma linha por live. Tudo vem da cópia do banco que a ponte traz a cada 2 min, com a hora da leitura na tela; sem contato há mais de 10 min, o quadro avisa (`src/painel/fontes/x3-fila.ts`).

## 3.62.67 · 01/01/2027

- **x3 e x4 na VPS6** (Nei, 01/01: "atualize o link para o central e terminal e jarvis"): botão **Abrir o painel do x3** na Central e no Jarvis, em `/x3/` do próprio ccc, com o mesmo login; os textos do x4 deixam de dizer "em teste". As portas 8090 e 8240 deste computador são a ponte até a VPS6 (`~/projetos/publicador-vps6`).

## 3.62.66 · 30/12/2026

- **Destino das mensagens** (Nei, 30/12: "só devem ir para o v3 algo que tem de ter minha resposta, ou que foi específico em algum lugar, ou eu pedi"; "os vídeos prontos vão para o ytbot"): o bloco Mensagens de erro virou duas escolhas, no card do exb e em Central → Bots e serviços. Erros e avisos (`INEMA_ERRO_BOT`, hoje v2) levam também relatório e novidade; Vídeos prontos (`INEMA_ENTREGA_BOT`, hoje ytbot). Pergunta, aprovação e vídeo que espera o sim ficam no v3. Bot que não aceita → a mensagem vai ao v3.

## 3.62.65 · 30/12/2026

- **Mensagens de erro no bot que você escolher** (Nei, 30/12: "quero que todas as mensagens de erro que iam para o v3 vão para o v2"): bloco novo no card do exb (Jarvis) e em Central → Bots e serviços. Grava `INEMA_ERRO_BOT` (v2 ou v3) no `modelos.env`, lido a cada envio. Vale para o `avisa-v3.sh`, o `envia-v3-arquivo.sh`, os `enviar_bot_v3.mjs` e os alertas do próprio v3. Pergunta, aprovação, relatório e vídeo entregue continuam no v3; se o v2 não aceitar, a mensagem vai ao v3. Resposta com erro a um pedido feito no chat do v3 continua no chat.

## 3.61.65 · 29/12/2026

- **ccc aberto sem o "s" pedia a senha de novo** (Nei, 29/12: "se já tenho senha autenticada… por que me pediu"): `http://ccc.inema.pro` agora passa para o `https`, onde o login guardado vale. Na rede local e no Tailscale nada muda.

## 3.61.64 · 29/12/2026

- **Painéis da x4v e do x4 dentro do ccc** (Nei, 29/12: "dentro do ccc.inema.pro/x4v, o mesmo para o ccc.inema.pro/x4"; "aqui é direto pelo 192.168"): `/x4v` e `/x4` na porta 3143, então abrem pela internet, pela rede local e pelo Tailscale, com o mesmo login do ccc. Os dois painéis continuam só em 127.0.0.1; o ccc repassa depois do login, com destino fixo, sem mandar o cookie. Ações exigem a marca de cada painel e a mesma origem. Tetos: 64 pedidos juntos, 15 min cada, página de 4 MB. Na 3142 o botão vai direto à porta local. Os cards do Jarvis e da Central apontam para esses endereços.

## 3.60.64 · 29/12/2026

- **Cards x4v (máquina de cortes) e x4 (em teste)** (Nei, 29/12: "um botao ou menu ou card no painel jarvis e no central, tambem link do x4"): no Jarvis, um card de cada; na Central, dois itens no menu "Publicação", na lista de Sistemas e no Visual. O da x4v mostra cortes prontos, enviados e publicados, e se ela ainda espera o clique em Liberar. Cada um tem o botão que abre o painel (8241 e 8240), que só abre neste computador. Só leitura: Liberar continua sendo clique no painel dela. Painel que não responde aparece como "sem leitura".

## 3.59.64 · 29/12/2026

- Central (Nei, 29/12: "pode tirar o menu no topo que você colocou e baixar ele, como estava; queria no Visual uma marca do que está ativo como temos no painel Jarvis"): as contas em uso voltaram para o pé do menu; saíram os cartões do alto do Visual e a linha do quadro da leitura no celular. **★ = conta em uso**, no pé do menu, nos anéis do Visual e na Visão geral.
- Central, três avisos que enganavam (Nei, 29/12: "corrige os 3 problemas, começando pelo selo Livre"):
  - **Selo:** conta sem leitura de cota mostra "Sem leitura de cota", em laranja, e nunca mais "Livre". Com leitura só de 5 horas, mostra o número dela.
  - **Conta do Claude sem leitura** (cache vazio, apagado ou de mais de 7 dias) continua na tela e nos seletores, com o aviso de sem leitura, como já era no Codex. Vale também para o Jarvis (resumo, ícone, anel e detalhe). Conta sem leitura não é mais oferecida como saída quando outra chega ao limite.
  - **Papel sem conta escolhida:** crítico e revisor usavam a inematds sem dizer. Agora aparece "Conta não escolhida: usa a inematds" em Chavear, Papéis e Mapa, e um toque fixa a conta. Mudar outro campo ou desfazer uma troca não escolhe conta por você.
  - **O que muda e quando:** bot ocupado saiu de "Em segundos" e ganhou a linha "Quando terminar o trabalho de agora".

## 3.59.63 · 29/12/2026

- Central, **Contas e Chavear o exb alinhadas** (Nei, 29/12: "a tela não está alinhada, isso confunde"):
  - Contas: cartões lado a lado dividem as mesmas linhas. Título, barras, lista e botões ficam na mesma altura, e toda conta mostra as mesmas quatro linhas, com "nenhum" quando não há nada. As janelas de cota saem na mesma ordem nas contas da mesma plataforma, com "sem leitura" quando uma falta.
  - Chavear: Quem confere quem, Quem assume e Papéis usam as mesmas cinco colunas; Modelo e Esforço ficam sempre no mesmo lugar em Quem assume e Papéis. Linha no rascunho não anda mais para o lado.
  - "O que muda e quando": a resposta de cada linha começa na mesma coluna.
  - Contas não rola mais para o lado em tela de 1024.

## 3.59.62 · 29/12/2026

- Central, tela nova **Chavear o exb** (Nei, 29/12: "ter uma tela onde posso trocar e ali tem o que um depende do outro, que é a crítica cruzada, e ali posso selecionar quais os modelos vão assumir os papéis na chave"): passa exb, bots, etapas e papéis entre Claude e Codex num rascunho só.
  - **Quem confere quem:** sete pares de autor e conferente, com "Cruzada" ou "Mesmo motor confere". Ao chavear, quem já é cruzado inverte e continua cruzado; os outros acompanham.
  - **Quem assume:** modelo e esforço de cada nível no motor escolhido e de cada papel. A conta de cada motor também se escolhe ali.
  - **O que não muda**, com o motivo, e o que a troca automática não faz (não mexe em tradutor, crítico e revisor).
- Contas e Chavear, botão **O que muda e quando** ao lado de cada troca de conta (Nei, 29/12: "quero claro o que muda de nei para tds, o que fica preso enquanto processa e quando pega a nova conta"): em segundos, no próximo trabalho, só quando terminar, só fechando o terminal, só reiniciando à mão e o que não muda, com quem está em cada caso agora.
- Painel Jarvis, card EngineBridge: **"Mudar tudo" deixava etapas agendadas e papéis para trás**; virou o link para Chavear o exb. A troca de conta do Claude por ali agora leva tradutor, crítico e revisor.
- Contas: etapa com a conta escrita no próprio arquivo (críticos do r7ex e do rtex) conta na conta em que roda de verdade.

## 3.58.62 · 29/12/2026

- Central, contas (Nei, 29/12: "se eu mudar a conta do claude ele deveria mudar eles", "não dá para saber quais as contas ativas e no quê"):
  - **Trocar a conta do Claude em Contas leva tradutor, crítico e revisor**, no mesmo rascunho; cada um tem "Tirar" e voltar à conta aplicada desfaz. Papéis ganhou "Trocar a conta de tudo" e, se algum papel ficou em outra conta, um botão que traz todos.
  - O tradutor sem conta própria aparece como "Em uso": ele segue a conta geral (antes a tela dizia sempre "nei"). Crítico e revisor no Codex mostram a conta do Claude usada na reserva.
  - **Contas em uso** no alto do menu, no quadro da leitura (celular) e no Visual, com o que roda em cada uma; a mesma lista fica no cartão de Contas.
  - Dias que faltam para cada limite zerar; limite que só volta outro dia mostra a data, não só a hora.
- **Voltar do navegador** anda pelas telas da Central em vez de sair para o Jarvis, e fecha a janela aberta. Tela aberta por um botão mostra "← Voltar para …"; o rascunho continua.
- Limites de uso: o texto dizia que crítico e revisor seguem a troca automática; só o tradutor segue.

## 3.57.62 · 29/12/2026

- Central, **Esperando você** (Nei, 29/12: "ficou bom, mas teria que ter alguma cor, algumas linhas para quebrar"): cada item vira um cartão com borda, e uma linha separa o conteúdo de Feito, Guardar para depois e Ignorar; a explicação aberta tem linha entre os blocos. Cada grupo ganha ícone, linha e contador na sua cor (perguntas azul, aprovar amarelo, trabalhos parados laranja, pendências cinza), e um botão amarelo por item mostra o próximo passo (no relatório já aberto, é Feito).

## 3.57.61 · 28/12/2026

- Central, **Esperando você**, depois da revisão: ignorado e guardado mantêm a volta mesmo quando saem da origem; pendência reaberta volta para a lista; origem sem leitura é avisada, em vez de "Nada aqui"; sessão que fechou antes do clique ganha aviso no Jarvis; a tela se atualiza com a explicação aberta sem perder o ponto da leitura; só item que esteve na lista pode ser marcado ou explicado.
- A aprovação do inemaccbot abre a conversa no Telegram já com o `/aprovar` escrito, e dá para ouvir as faixas ou ver o vídeo na própria tela antes. Vigia parado aparece com o nome do trabalho em português, diz o que esperava e por que não chegou. Pendência usa o título inteiro, com o ano, como identidade. Sessão fechada mostra no Jarvis o que ela escreveu.

## 3.57.60 · 28/12/2026

- Serviço com `Restart=always`: depois da queda das 17:18 o v3 levou um SIGTERM no boot (muito provavelmente da trava de PID do v2, corrigida lá) e, com `on-failure`, ficou parado 1h43 e a central deu 502.

## 3.57.59 · 28/12/2026

- Central, **Esperando você** (Nei, 28/12: "não explica bem", "o link não leva para o objetivo", "teria que ter um ignora, feito, salva para depois"):
  - **Explicar melhor** em todo item: o que a sessão escreveu antes de perguntar, por que o vigia parou e o que falta, o relatório inteiro, o que o inemaccbot fez para aprovar, a anotação completa da pendência. Lido na hora, com segredos mascarados.
  - **O botão leva ao lugar que resolve:** a pergunta abre a própria sessão, já na conversa e com Assumir à vista (`/jarvis#term:<id>:responder`); o OK copia o `/aprovar` com o número certo; vigia e pendência copiam o pedido pronto, com o caminho completo, e abrem um terminal no `wifi`, com o link direto para ele quando a sessão fica pronta.
  - **Feito** (volta se acontecer de novo), **Guardar para depois** (fim da página, mesmo que a origem suma) e **Ignorar** (some de vez), com "Trazer de volta". Guardadas no servidor (`store/painel-marcas-esperando.json`), valem no PC e no celular. Não respondem sessão, não aprovam nada e não riscam `pendencias.md`. O Jarvis segue com as marcas dele, por navegador.

## 3.56.59 · 27/12/2026

- Central, **Esperando você**: cada item diz o que fazer e tem um botão para o lugar certo (terminal no Mosaico, Produção, Rodando, Avisos com prazo ou o link do aviso).
- Cards **x3** e **Metricool**: "ligado" passa a ser o que o x3 usa, com a chave do painel dele valendo sobre a ficha.

## 3.55.59 · 27/12/2026

- **Cards x3 e Metricool** (Nei, 27/12): no Jarvis, um card por canal (live, marca, YouTube e redes) e outro por marca; na Central, grupo de menu "Publicação" com as duas tabelas. Lidos das fichas do yt-pub-x3, sem consultar o Metricool.

## 3.54.59 · 27/12/2026

- Temperatura: um sensor por linha (os canais do NVMe e das placas de rede não se juntam mais) e sem "pico" para quem não tem registro (revisão cruzada).

## 3.54.58 · 27/12/2026

- **Temperatura por parte e menos renders quando esquentar** (Nei, 27/12): no Jarvis e na Central, cada sensor (zonas, GPU, NVMe, rede) aparece separado, e o limite em °C e o número de renders se mudam ali (`~/.config/inema/calor.json`, lido pela `guarda-calor.sh` do wifi).

## 3.54.57 · 26/12/2026

- **Ícone da Central na aba do navegador** (Nei, 26/12), diferente do Jarvis e do Mosaico.

## 3.54.56 · 26/12/2026

- **Menu Limites de uso na Central** (Nei, 26/12: "um lugar para eu mexer nesses números e ligar ou desligar"). Liga e desliga a troca automática de conta, muda os números (90% avisa, 98% troca), escolhe se trabalho longo espera, se pode passar de um motor para o outro e se volta sozinho. Mostra o uso de cada conta e o que já aconteceu. Quem age é o `scripts/chaveamento` do enginebridge.
- As marcas nas barras de uso seguem esses números. Atalho no card EngineBridge do Jarvis.

## 3.54.55 · 26/12/2026

- **Menu Rodando na Central** (Nei, 26/12: "saber o que temos de vigias ou de sistemas rodando, com ou sem os terminais abertos"). Mostra os trabalhos em andamento, quem está chamando Claude ou Codex, as vigias agrupadas pelo que esperam, terminais abertos e fechados, o que parou com erro em 24 h e os serviços sempre ligados. Só leitura: não abre nem encerra nada, e não mostra a linha de comando.

## 3.54.54 · 26/12/2026

- **Temperatura no card Máquina** (Nei, 26/12), ao lado de memória, disco e carga: três cards nos Ícones (Memória, Disco, Temperatura), anel nos Gráficos, linha da Lista e detalhe do Jarvis; anel e resumo também na Central.

## 3.54.53 · 26/12/2026

- **Card Temperatura no Jarvis e na Central** (Nei, 26/12: "um card para monitorar a temperatura dos servidores, atual e em linha"). Mostra o sensor mais quente agora, a linha das últimas 24 h (máxima de cada 5 min), o pico, a placa de vídeo e se a guarda de calor está segurando os renders. Fica laranja em 92 °C e vermelho em 97 °C.
- Lê os sensores na hora e o registro por minuto do `temperatura.timer` (projeto wifi). Não avisa no v3: quem avisa é a guarda. As 7 VPS são máquinas virtuais, sem sensor, e a tela diz isso.
- O número da versão na tela tinha ficado em 3.54.51.

## 3.54.52 · 25/12/2026

- **Codex no limite do plano aparece no painel** (Nei, 25/12: "pq sumiu o inematec do codex"): o cartão mostra "Limite atingido, 100%" e a hora de volta, em vez de ficar sem barra.

## 3.54.51 · 25/12/2026

- **Falta de cota do Codex reconhecida de verdade.** A mensagem real vem com apóstrofo curvo e o v3 esperava o reto: o pedido falhava em vez de esperar. Agora ele também lê a hora de volta ("try again at 10:24 PM", com ou sem data) e trava só até lá; sem hora legível, continua 1 h.

## 3.54.50 · 25/12/2026

- **Botão Terminais no Jarvis** (Nei, 25/12): abre o Mosaico, com todos os terminais ao vivo. Endereço em `PAINEL_MOSAICO_URL` no `.env`; sem ele o botão não aparece. Funciona nesta máquina ou com o Tailscale ligado, nunca pelo endereço público.

## 3.54.49 · 24/12/2026

- **Central com menus separados** (Nei, 24/12: "quero também menus para reconfigurar o exb, e demais que você acha importante, em menu separado"). Lateral em três grupos: Acompanhar, Reconfigurar o exb, Máquina e painel. No celular, barra de atalhos e botão Menu.
- **Telas novas:** Produção, Esperando você, Bots e serviços, Quarentena (dar OK por etapa), Vagas da máquina e Avisos com prazo (dar baixa; a versão anterior fica em `.bak`).
- **Agora troca pela tela:** reserva do crítico (`INEMA_CRITICO_RESERVA`), voz e reserva da voz (`INEMA_VOZ_*`) e vagas. Tudo em lista fechada na rota `/api/motores/trocar` ou `/api/vagas`.

## 3.53.49 · 24/12/2026

- **Sem cota, o v3 guarda quase tudo** (Nei, 24/12). Antes só guardava pedido com palavra de produção; "crie um projeto", "ajuste…", "faça um app" ou só um link falhavam. Agora fica fora só pergunta, situação e resposta solta ("sim", "manda aqui").

## 3.53.48 · 24/12/2026

- **Tela nova `/central`, ao lado do Jarvis** (Nei, 24/12: "cria e põe um link no painel atual… também quero um menu de configuração"). Mesmo login, dados ao vivo; o Jarvis só ganhou o link **Painel novo**.
- **Agora:** falhas juntas pela causa, perguntas em aberto e a produção do dia por horário. **Visual:** ícones dos sistemas, relógio de 24 h e medidores.
- **Configuração:** visão geral visual, mapa conta → modelo → quem usa, níveis, papéis, recursos, etapas (troca de várias de uma vez), contas, histórico e preferências do navegador. As mudanças ficam num rascunho com antes e depois; aplicar usa a mesma rota fechada `/api/motores/trocar`, uma por vez, e para no primeiro erro. Dá para desfazer pelo Histórico.
- A conta do tradutor (`INEMA_TRADUCAO_CLAUDE_DIR`) agora pode ser trocada; pedido sem conta não mexe na linha.
- Mostra os sistemas que têm `ia.yaml` mas estão fora do `motor-troca` (`GET /api/painel/central`, só leitura).

## 3.52.48 · 24/12/2026

- **Pedido sem cota não morre mais** (Nei, 24/12: "se tiver configurado o backup ele assume; se não tem, ou está desativado, ele só avisa"). Com `INEMA_AGENTE_RESERVA` (painel, card do exb, Recursos, linha **Agente do v3**: outra conta do Claude ou Codex) e a reserva com cota, ela assume na hora. Sem reserva, o v3 avisa uma vez; pedido de produção fica guardado e roda sozinho quando a cota volta (reconfere a cada 30 min, desiste em 8 dias, `/cancelar N` tira); pergunta curta falha com o motivo.
- Pedido que parou no meio retoma a própria conversa e recebe a ordem de conferir o que já saiu antes de repetir. Assunto novo no chat não espera pedido guardado.
- **Erro do Codex com o motivo de verdade:** lê o `turn.failed` da saída, em vez do ruído de conectores do stderr. Recusa de cota do Codex grava a trava compartilhada (1 h).
- O resumo de conversas paradas passa pela mesma trava de cota e pela mesma limpeza de ambiente dos agentes.

## 3.51.48 · 24/12/2026

- Quadro **Claude e Codex**: tokens por conta (ontem, 7 dias, 30 dias, mês), dia a dia, VPS e valor equivalente em API do Claude. Lê `~/.local/share/inema/gasto-tokens.json`, medido 1×/dia pelo timer `gasto-tokens` (`~/projetos/wifi/gasto-tokens`). Mais de 30 h sem medir vira aviso.

## 3.51.47 · 24/12/2026

- Card exb, blocos **Crítico** e **Revisor**: o campo de conta é só do Claude e some quando a plataforma é Codex (antes ficava travado mostrando "inematds", como se fosse a conta em uso). O texto passa a dizer o nome da conta do Codex.

## 3.51.46 · 22/12/2026

- **Modelo de decisão por variável e pelo painel** (Nei, 22/12: "ligar, desligar e selecionar qual iremos usar"): card exb, bloco Recursos, linha **Decisão (Jev)**. Opções: Jev mais recente, Jev 1.16, Gemini Decision 2 ou desligado, com reserva opcional. Grava `INEMA_DECISAO_MOTOR/_MODELO/_RESERVA` no `modelos.env`, relido a cada consulta (não precisa reiniciar). Continua só observando a rota.
- Falha da decisão grava o motivo (ex.: `Jev: HTTP 403, chave bloqueada ou no teto de gasto`), sem o texto do provedor. Antes ficava só "consulta indisponível", e a parada de 21/12 passou despercebida.

## 3.51.45 · 22/12/2026

- Painel, cota do Codex: conta barrada ("sem créditos") aparece como **Sem créditos 100%**, não como a última leitura com folga; duas pastas do mesmo login viram um cartão só.

## 3.51.44 · 22/12/2026

- Bloco **Imagem por skill** no card exb (Nei, 22/12: "uma skill usa um padrão e eu posso mudar"): reel-edita-inema, reel-edita-inematds, filme e pixflow podem usar outro gerador (codex, agnes ou inemaimg) sem mudar as demais. Grava `INEMA_IMAGEM_MOTOR__<SKILL>` no `modelos.env`; vazio segue o padrão. Falhou, entra a reserva do bloco Recursos.

## 3.51.43 · 22/12/2026

- A trava de cota do Claude se solta sozinha quando a cota volta antes da hora (Nei, 22/12: "faz a trava se soltar sozinha no v3 e nas cópias"). Travada, confere o uso medido da conta (`/tmp/cc_limits_*`, até 30 min): todos os limites abaixo de 90% soltam; sem medição recente, passa uma chamada como sonda. Só tenta 1 hora depois da última recusa ou soltura. Bloqueio manual, 429 curto e Codex não mudam. Mesma regra nas cópias do `ia_motor.py`.

## 3.51.42 · 22/12/2026

- O agente principal (`lead`) no Claude segue o nível `MENOR` do `modelos.env`; antes era o apelido `sonnet` fixo no código. Esforço continua medium. Teste em `agentes.test.ts`.
- Guia refeito no padrão v2 (PT/EN/ES), com o padrão correto (Claude, não Codex), mapa "O que gasta IA" e banners novos; READMEs com o mesmo resumo.

## 3.51.41 · 22/12/2026

- Bloco **Recursos**: os três recursos têm principal + reserva (Nei, 22/12: "a gente ter lá no painel sempre um e o bk"; "apenas tem de aprovar o uso no terminal ou no painel"). Transcrição ganha o Gemini (`gemini-transcribe-1`) ao lado da Groq; imagem ganha a Agnes como reserva; vídeo ganha reserva (`INEMA_VIDEO_RESERVA`, lida pelo musicavideo).

## 3.51.40 · 22/12/2026

- `/motor codex` segue o nível do Codex no painel: `config/agentes-ia.yaml` aceita `modelo: TOPO|SUPER|EXECUTOR|MENOR` (lê `INEMA_CODEX_<NIVEL>` do `modelos.env`) e `esforco` fixo ou igual ao nível. Agora usa `TOPO` com esforço medium, no lugar do `gpt-6.1-sol` fixo. Nome `gpt-…` explícito continua valendo.

## 3.51.39 · 22/12/2026

- Bloco **Recursos** no card exb do painel (Nei, 22/12: "tanto imagem, vídeo, transcrição... são variável"; a segunda opção "tem de estar definida"): escolhe quem faz a transcrição, a imagem e o vídeo e qual a reserva, gravados em `INEMA_<RECURSO>_MOTOR/_MODELO/_RESERVA` no `modelos.env` (`acao: recurso` em `/api/motores/trocar`, lista fechada). Reserva "nenhuma" = falhou, para e avisa.

## 3.51.38 · 22/12/2026

- Bloco **Revisor (guias e cursos)** no card exb do painel (Nei, 22/12: "sim faz o bloco revisor no exb agora"): plataforma, modelo, esforço e conta do Claude do revisor independente, gravados em `INEMA_REVISOR_MOTOR/MODELO/EFFORT/CLAUDE_DIR` no `modelos.env` (`acao: revisor` em `/api/motores/trocar`, mesma lista fechada do crítico). Quem lê é o `~/projetos/wifi/scripts/revisor.sh`; sem escolha gravada ele usa Codex `gpt-6.3-astra` (cruzada com o Claude que escreve). Teste em `motor-troca.test.ts`.

## 3.51.37 · 22/12/2026

- O aviso automático "⏳ #N ainda rodando há X min" (a cada 30 min) fica desligado (Nei, 22/12: "não quero receber avisos que está sendo feito ou terminou no v3, só o que é relevante"). `V3_AVISA_RODANDO=1` religa. Perguntar "situação?" continua respondendo na hora. O filtro dos avisos dos outros sistemas é o `~/projetos/wifi/scripts/aviso_relevante.py`.

## 3.51.36 · 22/12/2026

- Painel, card do exb: bloco **Por sistema e etapa**. Muda plataforma, nível e esforço de UMA etapa de um sistema (vigias, r7ex, virais, Zelador…); "igual ao nível" volta a seguir o geral. Usa `motor-troca etapa` do EngineBridge 1.6.4+. Imagem e API seguem fixas; MCP e Zelador só mudam nível e esforço.

## 3.51.35 · 22/12/2026

- Painel, card do exb: bloco **Modelo do Claude**. O Nei escolhe o modelo de cada nível (SUPER/TOPO/EXECUTOR/MENOR), incluindo Opus 5.5/5.6 e Sonnet 5.5/5.6; grava `INEMA_CLAUDE_*` no `modelos.env`. A lista vem de `INEMA_CLAUDE_OPCOES`: modelo novo entra só ali. As listas do Tradutor e do Crítico usam a mesma variável.
- Preços do Opus 5.6, Sonnet 5.5/5.6 e Fable 5.2.

## 3.51.34 · 12/12/2026

- Painel, card do exb: bloco **Modelo do Codex**. O Nei escolhe o modelo de IMAGEM (hoje `gpt-6.3-astra`) e o de cada nível (SUPER/TOPO/EXECUTOR/MENOR); grava `INEMA_CODEX_*` no `modelos.env`. IMAGEM também grava o `model` do `~/.codex/config.toml`, porque quem gera imagem chama `codex exec` sem `-m`.
- As listas do Tradutor e do Crítico passam a incluir o catálogo da conta Codex em uso (`models_cache.json`): modelo novo aparece sozinho.

## 3.51.33 · 11/12/2026

- Painel: o cache de leitura de arquivos (`lerTexto`/`lerJson` em `src/painel/util.ts`) passou a comparar também o inode. A data do arquivo tem resolução de ~4 ms no Linux; duas gravações seguidas do mesmo tamanho (esforço `low`→`max`) liam o texto velho e a segunda troca desfazia a primeira. Era o teste `trocarEsforco` que falhava.
- Painel: o contexto das sessões mostra "N mil tokens · compacta em ~M mil" (base = auto-compactação, Claude Code 2.1.336+), e não mais "N mil de 1000 mil".

## 3.51.32 · 10/12/2026

- Painel, card do exb (EngineBridge): bloco **Crítico (explicavideos)** abaixo do Tradutor. O Nei escolhe plataforma (claude/codex), modelo, esforço e conta do Claude (nei/inematds); o painel grava `INEMA_CRITICO_MOTOR/MODELO/EFFORT/CLAUDE_DIR` no `~/.config/inema/modelos.env` e o `critico_motor.py` do explicavideos lê a cada avaliação (Nei, 10/12: "eu defino a plataforma, o modelo e o esforço", "junto no exb"). Motivo: os críticos rodavam fixos no Opus da inematds e gastavam os créditos dela sem ninguém ver.
- Lista fechada como a do tradutor (nada de texto livre); teste novo em `motor-troca.test.ts`.

## 3.51.31 · 09/12/2026

- Mesma régua do terminal no prompt (Claude e Codex): guia copia `confere-link/guia/` e passa no `pronto-para-revisar.py` (o pre-push global do git barra o que sair do padrão), e o fim da resposta lista as pendências do pedido inteiro com onde cada uma fica (⚙️ sozinho · 📱 bot · 🧠 Nei), como em `execucao-longa/regras/avisos-terminal.md` (Nei, 09/12: "se disser que pode sair, tem de ser tudo").
- Teste novo em `skills.test.ts`.

## 3.51.30 · 09/12/2026

- Padrão único com o terminal: o bloco de skills do prompt (Claude e Codex) abre com `blocoPadrao()`. Ele aponta `~/.claude/CLAUDE.md` e `~/.claude/skills` como fonte única, manda usar a skill global que a regra indica (guia, portal, Telegram...) e diz que fazer à mão não é entrega. As skills do bot viram complemento. A IDENTIDADE define executar como entregar pelo padrão. Motivo: o job #192229 montou o resposta-primeiro sem nenhuma skill.
- Fora do repo: 39 skills de `~/.claude/skills` que faltavam ao Codex foram ligadas por link em `~/.agents/skills`, de modo que ficam sempre iguais à fonte.
- Teste novo `src/orquestrador/skills.test.ts`. Ensaio com o prompt real nos dois motores: ambos roteiam pelo projetos-landing-guia, pelo atualiza-portal e pelo postar-telegram.

## 3.51.29 · 09/12/2026

- Card EngineBridge: esforço padrão (sem --model) do Claude e do Codex escolhido junto da conta por plataforma. Claude grava o effortLevel do modelo padrão no settings.json; Codex grava model_reasoning_effort no topo do config.toml (arquivo real, os links das contas ficam).

## 3.51.28 · 09/12/2026

- Tela Jarvis marca com ★ a conta padrão nos ícones de cota, nos anéis de 5 horas e da semana e nos dias para zerar.
- Card EngineBridge: seletor "Esforço do exb" (plataforma × nível) grava INEMA_<MOTOR>_<NIVEL>_EFFORT no modelos.env, lista fechada igual à do exb; EXECUTOR marcado como nível padrão. Troca de conta do Codex recusa a nei também no servidor.

## 3.51.27 · 08/12/2026

- Conta do Codex com nome no card EngineBridge (inematds, tec) em vez da pasta ("2"); nei fora da troca de conta (banida 04/11).
- Gráfico de cota por conta marca com ★ a conta padrão de cada plataforma (claude-conta / codex-conta).

## 3.51.26 · 08/12/2026

- Resumo do card EngineBridge em linhas (Claude, Codex, Tradutor, 24 h, 7 dias); execuções no fim do card em tabelas com colunas 24 h e 7 dias (por motor · modelo e por projeto) e a tabela dia a dia com total.
- Contagem não aceita mais a busca cortada pelo tempo logo após reiniciar (402 no lugar de 936).

## 3.51.25 · 08/12/2026

- Card **EngineBridge** do painel (pedido do Nei: "trocar o tradutor para o codex ou claude e escolher o modelo", "qual o engenho default do codex e do claude", "estatísticas além de 24 horas, dos últimos 7 dias"):
  - **Tradutor (inema-traduz):** motor (claude/codex), modelo e esforço escolhidos no card; o painel reescreve só as linhas `INEMA_TRADUCAO_MOTOR/MODELO/EFFORT` do `~/.config/inema/modelos.env` e vale já na próxima tradução. Lista fechada: os modelos dos níveis do próprio modelos.env mais o padrão do inema-traduz de cada motor.
  - **Motor padrão:** o resumo do card e a tabela nova mostram o modelo e o esforço que o Claude (settings.json da conta ativa) e o Codex (config.toml do CODEX_HOME ativo) usam sem `--model`.
  - **Últimos 7 dias:** execuções por dia, por motor · modelo e por projeto, e o total de 7 dias no resumo.

## 3.50.25 · 02/12/2026

- Painel (pedido do Nei: "apareça também o % do consumo das 5 horas do Codex e do Claude"): no Jarvis, cada ícone de conta mostra "5 h X%" ao lado da semana (a cor segue a maior das duas), há a fila de anéis **Cota das 5 horas** com a hora em que zera, e o resumo do card cita as 5 h. Claude sem uso na janela aparece com 0% em vez de sumir. Codex Business (nei) não tem janela de 5 h, só a semana.

## 3.49.25 · 02/12/2026

- Card novo **Agendados (cron e timers)** no Jarvis (pedido do Nei: "os crons não estão na lista do exb"): 23 trabalhos agendados que chamam IA, com quando rodam (timer/cron), plataforma, modelo e esforço de cada etapa, conta e botão para trocar a plataforma de um agendado ou de todos. Imagem, API e conector MCP ficam fixos.
- Alerta quando uma etapa MCP está numa conta sem login no conector (hoje: metricool-pub2 na conta inematds do Claude).
- O continua saiu da lista de serviços do card EngineBridge e foi para o card Agendados.

## 3.48.25 · 02/12/2026

- Card **EngineBridge** do Jarvis (pedido do Nei): tabela **Serviços** (motor, conta em uso lida do processo, ⚠ quando difere da escolhida) e tabela **Níveis** (Claude, Codex e Ollama).
- Botões no card: trocar o motor de cada serviço, a conta de cada plataforma (Claude nei/inematds, Codex nei/inematds/tec) ou **tudo de uma vez**. Segundo clique confirma. Rota `POST /api/motores/trocar` (3142 com Bearer; 3143 com sessão + X-Painel), lista fechada, executa `enginebridge/scripts/motor-troca`. Troca de conta reinicia os bots sempre ligados em 3 s; serviço ocupado fica de fora e é avisado.
- Codex: o leitor de cota pega o último `rate_limits` que tem cota (o bloco `premium` vazio escondia o inematec).

## 3.47.25 · 01/12/2026

- Jarvis, modo Ícones: seletor **Normal / Alertas no topo** (pedido do Nei). Em Alertas no topo o mais grave fica em cima (erro, atenção, sem dados, rodando, ok); a escolha fica no navegador.

## 3.46.25 · 01/12/2026

- Quarentena dos motores sai com **10 execuções limpas seguidas** ou com o **OK do Nei** (pedido do Nei). O OK é gravado pelo comando `motor-ok <projeto> [etapa]` do hub em `~/.config/inema/motores-quarentena-ok.json` e vale para as trocas feitas até a hora do OK. A janela de leitura subiu para 90 dias (etapa semanal leva 10 semanas para provar).
- Codex: o card lê as duas janelas de cota. No plano Plus a semana vem na janela secundária, e o **inematec** ficava sem data de zerar.
- Card novo **Pendências**: quantas estão abertas no hub, quantas entraram em 7 dias e as mais recentes. O leitor passou a reconhecer o formato `- [ ] **título**`; antes só lia `- **título**` e as pendências novas não chegavam ao painel.

## 3.45.25 · 01/12/2026

- Jarvis, **Esperando você** com três marcas (pedido do Nei): **Visto** deixa na lista, apagado, sem cobrar; **Depois** esconde por 3 h; **Feito** tira da lista e só volta se o erro surgir de novo. A marca agora é pela chave fixa do item (antes o texto com "consultado em <agora>" mudava a cada leitura e a marca se perdia). O servidor guarda o início de cada ocorrência em `store/painel-ocorrencias.json`; o item que some por 15 min numa leitura válida e volta ganha ocorrência nova.
- Codex: toda pasta `~/.codex*` com login vira conta (o **inematec**, `~/.codex-tec`, não tinha card). Conta com login e sem uso há mais de 7 dias aparece como **parada**, não some.
- Cards novos: **Relatórios da manhã** (madrugada do zelador 04:20, críticos 07:00, vistoria 08:00: chegou hoje ou não), **Zelador** (pauta semanal para aprovar: propostas sem decisão e link do painel dele), **Vigias** (timer ligado, última rodada, próxima), **EngineBridge** (conta ativa do Claude e do Codex, contas suspensas, modelo de cada nível, execuções em 24 h) e **Motores e níveis** (nível de autonomia que o Nei define em `~/.config/inema/motores-nivel.json` e **quarentena**: etapa cujo modelo ou motor mudou fica marcada até 5 execuções limpas seguidas; a quarentena não muda o nível).
- Saiu o botão **Painel clássico** do Jarvis: desde 20/11 o `/painel` já levava ao Jarvis.

## 3.44.25 · 30/11/2026

- Catálogo de skills aceita link para pasta: a skill rtexd saiu para o projeto próprio `~/projetos/rtexd` e `skills/rtexd` virou link.

## 3.44.24 · 28/11/2026

- Alertas e Esperando você exibem data completa e hora no fuso de São Paulo. Rodadas usam o fim, esperas preservam o fim do continua e filas usam a data do erro. Sem registro original, a mensagem identifica a consulta e a ausência da data do evento. Chaves de deduplicação preservadas.

## 3.44.23 · 28/11/2026

- Jarvis: fonte nova **Rede INEMA** (`src/painel/fontes/rede.ts`), que lê `~/.local/share/inema/rede.json` gravado pelo agente da página de parceiros (repo privado inematds/rede-inema-pro, de hora em hora). Alertas no quadro de pendências: agente parado há mais de 2 h, pasta de dados acima do limite (200 MB), erro na rodada, pedidos aguardando. Sem o arquivo, nada aparece.

## 3.43.23 · 21/11/2026

- Jarvis, modo Ícones: um quadro por conta (**Claude nei**, **Claude inematds**, **Codex inematds**) com a cota e os dias até zerar no mesmo quadro (pedido do Nei). Conta sem leitura há mais de 7 dias some do painel (fora do ar — hoje o Codex nei) e volta quando for usada.

## 3.42.23 · 21/11/2026 — Quadro vermelho só com sistema fora

- Pedido do Nei: falha de um vídeo/job (inemaccbot, v3), rodada de produção que falhou ou foi interrompida e espera que falhou **não pintam mais o quadro** — vão à lista de erros (Esperando você), ao detalhe do quadro e ao Telegram como antes. O quadro fica vermelho só quando o serviço cai (não está ativo) ou uma rodada trava (começou e não terminou). Novo campo `quadro: false` em `AlertaPainel`; teste `quadro-erro.test.ts`.

## 3.41.23 · 21/11/2026

- Jarvis, modo Ícones: no lugar de "Cota uso"/"Cota dias" (reprovado pelo Nei), três quadros separados: **Claude cota** (% de cada conta), **Codex cota** (% e dias de cada conta) e **Claude dias** (dias até zerar de cada conta).

## 3.40.23 · 21/11/2026

- Jarvis, modo Ícones: "Claude e Codex" vira dois ícones — **Cota uso** (maior % e cada conta) e **Cota dias** (o reset mais próximo e os dias de cada conta). Pedido do Nei.

## 3.39.23 · 21/11/2026

- Jarvis: as cotas por conta (com dias até zerar) aparecem também nos modos **Lista** e **Ícones** — antes só no modo Gráficos, e o Nei não via no ccc.inema.pro. `/jarvis` da porta 3143 sai com `Cache-Control: no-store`.

## 3.39.22 · 20/11/2026

- CPU das VPS: as duas instâncias do painel (3142 e 3143) sondam cada uma; ponto a menos de 2 min do anterior não entra no histórico (dobrava os pontos).

## 3.39.21 · 20/11/2026 — CPU das VPS e só o Jarvis

- **CPU das VPS em gráfico** (pedido do Nei): a sonda SSH de 10 em 10 min lê `/proc/stat` duas vezes (1 s) e calcula o % real de CPU; histórico de 24 h por VPS em `~/.local/share/inema/painel-vps-cpu.json` (sobrevive ao restart). Jarvis ganha "VPS · CPU nas últimas 24 h" (linha por VPS, tracejado em 80 %).
- **Painel clássico desativado** (Nei: "só estou usando o painel jarvis"): `/`, `/painel` (3142, 3143/ccc.inema.pro e o HTTP do bot) redirecionam para `/jarvis` com a mesma query. O código do clássico continua no repo; para voltar, servir `PAINEL_HTML` de novo nas três rotas.
- 5 testes novos (`vps-cpu.test.ts`); suíte inteira 413/413.

## 3.38.21 · 20/11/2026

- Cotas por conta em dois visuais (pedido do Nei): **Cota usada** (% de cada conta) e **Dias para zerar** (anel/barra cheia = 7 dias), no Jarvis e no quadro clássico.

## 3.38.20 · 20/11/2026

- Cotas por conta: a janela de 5 horas do Claude mostra a hora em que zera, não "1 dia" (zerava à 01:00 e parecia faltar um dia).

## 3.38.19 · 20/11/2026

- Cotas por conta: tile mais curto (agrupa por serviço, "3 d"); janela do Codex já vencida aparece como "(zerou)" com 0 % em vez de "zera hoje" com o uso antigo.

## 3.38.18 · 20/11/2026 — Cotas por conta

- Painel (clássico, quadro e Jarvis) mostra a cota de **cada conta**: todos os logins do Claude (um cache `/tmp/cc_limits_<uid>[_<pasta>].json` por `CLAUDE_CONFIG_DIR`) e cada `CODEX_HOME` (`~/.codex`, `~/.codex-2`), com o nome curto da conta e **quantos dias faltam para zerar**. Novo campo `creditos.contas`; `claude`/`codex` antigos continuam. Do `auth.json` do Codex lê só o e-mail do payload do id_token. 5 testes novos (`contas-cota.test.ts`).

## 3.37.18 · 20/11/2026

- Painel aplica retificações de resultados após a fila publicar, sem conservar falsos alertas nem duplicar a rodada.

## 3.37.17 — 17/11/2026 — Trava de cota compartilhada

Os agentes por assinatura passam a respeitar a mesma trava de cota dos crons (`ia_motor.py`) e do EngineBridge: tabela `pools` em `~/.local/state/enginebridge/state.sqlite`. `src/fila/cota.ts` + `GatewayLLM.runnerAssinatura`: antes de abrir o Claude/Codex confere a conta; a recusa ESTRUTURADA de cota do Claude (JSON `is_error` + `api_error: usage_limit_reached` no stdout, código 1) grava o horário de volta ("resets 9pm (America/Sao_Paulo)"; ilegível = 1 h; 429 momentâneo = 5 min) e o job falha com "claude sem cota (até DD/MM HH:MM) — use /motor para trocar de assinatura ou aguarde", em vez de "claude saiu com código 1". Próximas chamadas falham na hora, sem abrir o programa. Codex: sem recusa real registrada, ainda não trava sozinho (bloqueio manual pelo EngineBridge vale). Sem troca automática de motor nesta versão. 400 testes passaram (9 novos).

## Documentação — 16/11/2026

Guia e README PT/EN/ES agora explicam seleção manual Claude/Codex, configuração atual, continuidade por job e limites. Nova explicação da proposta de chaveamento automático por código: decisão sem tokens, consumo no motor de destino e reconciliação antes de repetir efeitos externos. Não habilita troca automática nem APIs novas.


## 3.36.17 — 15/11/2026

Agentes por Codex/Claude pela assinatura, com padrão Codex gpt-6.1-sol/medium e escolha por `/motor`. Perfil congelado no job; sessões por motor (migração 12 preserva legado Claude); JSONL do Codex com resposta final, retomada e tokens; execução pelo gateway e credenciais de modelo isoladas. Especialistas Codex só leem, sem herdar MCPs pessoais. Sessão nova recebe contexto recente; sem troca automática nem novas APIs habilitadas. Validação real de arquivo, retomada e entrega pelo bus HTTP em banco isolado. Plano completo documentado, exige aprovação em nova sessão; apoio Astra só se o usuário autorizar.


## 3.35.17 — 2026-11-15

**WhatsApp pela Evolution API** (Nei, 15/11: "ativa o evolution no v3"). Substitui o plano do whatsapp-web.js. `evolution/docker-compose.yml` (evoapicloud/evolution-api v2.3.7 + Postgres + Redis, só `127.0.0.1:18095`, nenhuma mensagem/contato/histórico gravado, log só erro), `evolution/evo.py` (criar/qr/estado/sair). Adaptador `src/canais/whatsapp.ts` + filtro `whatsapp-filtro.ts`: **fase 1 só a conversa "eu comigo"** entra (fromMe + próprio número, aceita `@lid` com `remoteJidAlt`), eco das respostas barrado por id e prefixo `🤖`, webhook repetido entra 1 vez, envio recusado para qualquer chat que não seja o do dono. Ouvinte próprio em `10.95.31.1:3144` (gateway da rede docker, rota com segredo, origem só da rede docker), tenta de novo a cada 30 s se a rede não estiver de pé. Guarda do v2 agora olha o `WHATSAPP_ENABLED` do `.env` dele, não se o serviço está ativo. 15 testes novos (grupo, outro contato, Nei falando com outro, eu comigo, eco, repetida, sem dono, ponta a ponta com Evolution simulada).

## 3.34.17 — 2026-11-14

Painel **instalável no celular** (Nei, 14/11: "no celular poderá ser instalado ou via web também"). É a mesma página: `/manifest.webmanifest` (standalone, início em `/`, ícones 192/512 + maskable em `assets/painel/`, grade 2×2 preto/amarelo), `/sw.js` mínimo (sem cache: dado ao vivo; sem rede mostra "Sem conexão com o painel"), tags no head do painel, Jarvis e login; CSP com `manifest-src`/`worker-src 'self'`. Rotas do app são públicas (não têm dado). Conferido no Chromium: `Page.getInstallabilityErrors` vazio, SW ativo. No Android: Chrome → ⋮ → Instalar app.

## 3.33.17 — 2026-11-14

Painel (pedido do Nei, 14/11): quadros **INEMA.PRO** e **Portal**. Fonte: `uso-inema` (`~/projetos/wifi/uso-inema`, timer 1×/dia 07:10, Supabase só leitura e só contagens, autorizado pelo Nei: "pode fazer leitura diária") → `~/.local/share/inema/uso-inema.json`. INEMA.PRO: no ar (do quadro Sites), rotinas do cron (sync-catalogos, gera-embeddings, sync-cerebro, radar-pedidos), o que fizemos (git 24 h / 7 dias), quem entra logado (assinante/vencido/não assinante, por área), visitas por área (contador acumulado + delta do dia) e uso de IA da curadoria (consultas, tokens, US$, modelos). Portal: no ar, git, visitas e sessões, busca (resultado clicado na home + link "Buscas" do menu), eventos (cliques, mais clicados, contador do eventos.inema.pro) e chat (conversas, perguntas, erros do modelo, leads, pedidos). Rotina com erro ou vigia parado (> 30 h) vira aviso em "Esperando você". Grade do desktop ganha a 5ª linha.

## 3.32.17 — 2026-11-14

Painel (pedido do Nei, 14/11): **Visto/Depois agora valem para o vermelho.** Antes a marca só tirava o item da lista "Esperando você"; o quadro, a contagem de erros, os bots e o círculo do Jarvis continuavam lendo todos os alertas. Agora leem só os alertas ainda abertos (`alertasAbertos()`). **Rodada interrompida pelo reinício:** rodada com início antes do último boot (`btime` do `/proc/stat`) e sem fim não é mais "presa/rodando há N min"; vira `interrompida`: aviso amarelo de 24 h "X falhou hoje (a máquina reiniciou no meio) — vai rodar de novo <quando>", com o próximo disparo do timer (regra `rodada-interrompida`). Caso real: a máquina travou às 10:20 e futviral-semanal, previsao-dia e contaviral-semanal apareciam "presas há 510 min".

## 3.32.16 — 2026-11-14

Pay e bancos: **Asaas** entra no quadro (API do Asaas só leitura, autorizada pelo Nei em 14/11 para o painel). Linha "Asaas · pay.inema.pro + aventura": pagamentos recebidos em 24 h e 7 dias (quantidade e valor), estado dos 2 webhooks (pay.inema.pro e aventura.inema.club), links ativos e fim da campanha, cobranças vencidas em 30 dias. Webhook interrompido ou desligado = erro (🟥 no v3, alerta vermelho); falhas de entrega ou link de campanha a ≤ 3 dias do fim = aviso. Cada robô tem rótulo próprio e linhas extras no detalhe.

## 3.32.15 — 2026-11-14

Quadro novo **Pay e bancos** (pedido do Nei, 14/11), na linha de baixo ao lado de Tendências de rede. Mostra os robôs de pagamento (hoje: PIX do Nubank na VPS1): funcionando/atenção/PARADO, falhas seguidas, último sucesso, PIX baixados em 24 h e 7 dias (quantidade e valor, sem nome de pagador), e quando o token do Gmail vence. Fonte: `~/.local/share/inema/pay.json`, do pay-monitor (`~/projetos/wifi/pay-monitor`, timer de 10 min, SSH só leitura); arquivo com mais de 30 min = "monitor parado". Robô com problema vira **alerta** (regra `pay`) e item vermelho no topo de **Esperando você**; o aviso 🟥/🟩 no v3 sai do próprio pay-monitor. Testes em `pay.test.ts`.

## 3.31.15 — 2026-11-13

**Radar de oportunidades no painel** (pedido do Nei, 13/11). O quadro **Tendências de rede** mostra as pautas do dia do `~/projetos/wifi/radar-oportunidades` (`painel.json`, gravado às 08:15 e a cada aprovação), com estado de cada uma (esperando, em produção, feito, falhou). Em **Esperando você** entram as pautas aguardando o "faz N" no v3 (aviso) e o erro quando o radar não rodou até 09:45 ou uma pauta falhou. Nova skill `radar-oportunidades`: "faz 1 3" / "nenhum" no v3 roda o `oportunidades.py aprovar|nenhum`. Testes em `tendencias.test.ts`.

## 3.30.15 — 2026-11-13

Jarvis: **uma voz só**. Com duas abas do Jarvis abertas, as duas liam o mesmo alerta, cada uma com a sua voz (Nei: "falava a Maria e depois o homem"). Agora só a aba dona fala (a última que ganhou foco ou ficou visível; trava em `localStorage` `jarvis.dono`, renovada a cada 5 s); as outras mostram o texto caladas. E a primeira fala espera as vozes do navegador carregarem, em vez de sair na voz padrão (masculina).

## 3.30.14 — 2026-11-13

Painel Jarvis, quadro **Esperando você** (pedido do Nei, 13/11): **Visto** agora tira o item da lista (antes só esmaecia); **Depois** esconde por 3 h e o item volta sozinho (antes era igual ao Visto). Link "mostrar N escondidos" para desfazer. Marcas antigas são convertidas. Novo item **❓ pergunta**: sessão viva do Claude que terminou a vez perguntando (linha `! Sua resposta:` ou última linha com "?") aparece no quadro (`perguntaPendente` em `fontes/sessoes.ts`, teste em `sessoes.test.ts`). Botão **Avisos** (tecla 6): notificação do navegador para pergunta de sessão, OK do inemaccbot e erro — só em 127.0.0.1:3142 ou ccc.inema.pro (a 3143 por IP não permite).

## 3.29.14 — 2026-11-12

Quadro **Tendências de rede** (`fontes/tendencias.ts`): resumo do youtube-bombando (monitor diário 07:15 dos vídeos/assuntos que mais crescem no YouTube), lido de `~/projetos/youtube-bombando/painel/dados.json` (`BOMBANDO_DIR` troca). Cartão com nº de vídeos, assuntos em alta, os 3 primeiros "mais quentes" e o link; detalhe com conclusão do "Por que bombou?", assuntos e o mais quente de cada nicho. O painel completo do youtube-bombando passa a abrir dentro do ccc em **`/bombando/`** (mesmo login; só `index.html`, `dados.json` e `historico/AAAA-MM-DD.html`, nome validado por regex). Também no Jarvis (↗). Grade: linha de baixo vira Terminais (3) + Tendências + Minha escada. Teste `painel/tendencias.test.ts`.

## 3.28.14 — 2026-11-12

Regra do agente (`orquestrador/agente-cli.ts`): o avatar do Nei sai SEMPRE pelo estúdio HeyGen, sem pedir confirmação; vídeo explicativo/de projeto = explicavideos v2 com avatar; a skill `video-explicativo` (sem avatar) só se o Nei pedir pelo nome. A regra antiga ("nunca gere mídia paga (HeyGen, render) sem confirmação") fez o job do niveis-autonomia (12/11) sair sem avatar. Criar pela API do HeyGen e mídia paga por API continuam pedindo confirmação.

## 3.27.14 — 2026-11-12

Quadro **Minha escada** (`fontes/escada.ts`): quanto da rotina a IA já conduz (AL4+AL5), lido só de `~/.local/share/minha-escada/escada.json` (gerado 1x por dia por outro processo). Cartão com a parcela grande, seta contra o relatório anterior e a missão de hoje; detalhe com missão, tarefas (h/sem, nível, próximo, crítica), as 3 ações, projeção 0/1/3/6 meses, comparação com a Anthropic (ago/2026), fontes e motor, e o caminho do relatório. Sem o arquivo: "sem relatório ainda". Também no Jarvis (frase, ícone ⟰, número, explicação, detalhe). Grade: entra no canto direito da linha de baixo (Terminais fica com 4 colunas). Sem alerta novo. Teste `painel/escada.test.ts`.

## 3.26.14 — 2026-11-11

Correção: pedido de "manda o vídeo" chegava como texto `[SEND_FILE:/caminho]` (Nei: "manda como texto sendfile… pedi várias vezes"). O marcador era do v2 e o canal Telegram do v3 só mandava texto. Agora `src/canais/arquivos.ts` tira `[SEND_FILE:caminho|legenda]`/`[SEND_PHOTO:…]` do texto e o canal manda o arquivo: vídeo como vídeo (streaming), imagem como foto, áudio como áudio, resto como documento; falha no formato próprio cai para documento. Barra segredo (.env, chaves, .ssh, banco, cookies/tokens), caminho relativo, inexistente e > 50 MB, avisando no chat. Teste `canais/arquivos.test.ts`.

## 3.26.13 — 2026-11-11

Correção: a resposta do bot nunca chegava ao chat do painel (Nei: "me respondeu lead — job 106706"). O entregador de job de agente parava em `chat_id` nulo, e o chat "painel" (texto) não cabe na coluna numérica; agora usa o chat da entrada do job. Teste novo `orquestrador/entregador.test.ts`. No Jarvis, o aviso "job #N" vira "pensando…" (não é falado), o prefixo "#N lead ·" sai da fala e a voz do navegador sai em volume máximo.

## 3.26.12 — 2026-11-11

Jarvis, modo Gráficos: entram VPS (barras de disco e de memória das 6), Bots (v3, inemaccbot, v2 com estado), Outras APIs (chamadas de hoje por provedor + quantas liberadas) e Radar Viral (Nei: "vps e outros card tem aparecer nos gráficos do jarvis"). Cada bloco abre o detalhe ao clicar.

## 3.25.12 — 2026-11-11

Jarvis: o ícone "Claude e Codex" mostra os dois números (Claude NN% · Codex NN%) em vez de só o maior limite (Nei: "não apareceu no painel do jarvis").

## 3.25.11 — 2026-11-11

Um quadro por bot, os dois números no Claude e Codex, Radar uma vez só (Nei: "claude e codex tem ter os dois números. radar viral 1x. card do inemaccbot e do v2 e v3").
- Quadros **Bot v3**, **inemaccbot** e **Bot v2** no lugar de "Bots". O v2 agora é lido do banco dele (`openpcbotv2/store/openpcbot.db`, só leitura): última conversa, mensagens 24 h / 7 dias, custo 7 dias, vídeos por estado. As regras de alerta de serviço e de job falho caem no quadro do bot certo (mesmas chaves). O grupo `bots` continua no JSON.
- Grade com 5 colunas: Esperando você ocupa a coluna da esquerda, Terminais a linha de baixo.
- "Claude e Codex": o título mostra os dois (Claude NN% · Codex NN%).
- Produção: cada rotina aparece uma vez no cartão (a mais recente, com ×N); o radar-viral roda de hora em hora e enchia a lista.
- Jarvis: os três bots, e detalhe de VPS e Outras APIs ao clicar.
- O laço da tela ignora quadro que não existe na página (não derruba a leitura).

## 3.24.11 — 2026-11-10

Quadros VPS, Claude e Codex, Outras APIs (Nei: "quero card das 6 vps, o card o codex e o claude, e outro card com outras apis").
- Quadro **VPS** (`fontes/vps.ts`): as 6 do vps.json da telemetria, com disco, memória, carga, containers e tempo no ar por SSH só de leitura, de 10 em 10 min em segundo plano, tentando as chaves padrão, `_inema` e `_vps` (a telemetria só usa a padrão e não entrava em 3). Alerta quando uma não responde ou passa de 90% de disco. Mostra em duas colunas no cartão.
- "Créditos e logins" vira **Claude e Codex**: só os limites da assinatura e quando voltam a zero.
- Quadro **Outras APIs** (`fontes/apis.ts`): uso do bot v3 por provedor (hoje e 7 dias), a lista do que está liberado/só leitura/pedir antes (`~/.config/inema/painel-apis.json`, espelho do CLAUDE.md) e os avisos de login. Não consulta saldo de serviço externo (seria chamar API).
- Grade com 4 linhas: VPS e Outras APIs entram, Terminais fica com a linha de baixo inteira. Também no Jarvis (lista, ícones, fala).
- Correção: o limite do Codex sumia quando a sessão mais nova ainda não tinha a medida; agora procura nas anteriores (até 3 dias).

## 3.23.11 — 2026-11-10

Jarvis primeiro, voz feminina e conversa com o bot (Nei: "sim cai no jarvis primeiro"; "pode ser uma mulher, q saiba falar português correto e termos em inglês"; "o chat q pedi para trocar ideia com o jarvis sobre qq coisa do painel").
- O login (e quem já está logado em /login) cai no `/jarvis`; o clássico continua em `/painel`.
- Botão "Voz:" troca entre as vozes em português do navegador; escolhe sozinho uma voz de mulher (prefere as "Multilingual"/"Natural" do Edge). Fora das Multilingual, termos em inglês (Claude, deploy, YouTube, lives, GPU…) são lidos com pronúncia aportuguesada só na fala.
- Campo "Pergunte ao Jarvis": a pergunta vai ao bot (PAINEL_CHAT=1, mesmo CSRF) junto com o que está na tela (contagem, alertas, detalhe aberto) e o endereço do JSON completo do painel; a resposta aparece e é lida em voz alta.

## 3.22.11 — 2026-11-10

Contagem de falhas de memória da GPU corrigida e nome novo (Nei: "sim, corrige e muda o nome").

- `fontes/maquina.ts`: uma falha escreve 3–5 linhas `NV_ERR_NO_MEMORY` no kernel; linhas a até 5 s da anterior agora contam como uma falha só (em 10/11 o painel mostrava 376 em 24 h, eram ~86 falhas). Teste novo em `painel.test.ts`.
- "GPU sem memória" virou "Falhas de memória da GPU (24 h)" no painel, no modo Jarvis e no alerta. A GB10 divide a RAM com o sistema, então a linha conta pedidos de memória recusados, não falta de memória no momento.

## 3.22.10 — 2026-11-10

Bloco **Radar Viral** no painel (Nei: "no painel e no sistema serão conhecidos como radar viral e vai ter um bloco no painel de controle").

- Quadro novo `radar` (lugar `rad`, ao lado de Vagas): fin, saúde, direito, contábil e futebol publicando no lives24 por fila única, 1 por hora. Mostra o que saiu hoje por nicho, a fila (liberado / espera o horário / SEGURADO), a próxima rodada e os últimos envios com link. Fonte só leitura `fontes/radar.ts` (`~/projetos/radar-viral/radar.json` + `historico.jsonl` + marcadores `PUBLICAR_PENDENTE`). Também no modo Jarvis.
- Fila "Virais com publicação marcada" virou "Radar Viral (lives24)" (timer radar-viral de hora em hora; futviral-publicar e contaviral-publicar desligados).

## 3.21.10 — 2026-11-10

Conversar pelo painel e alerta de GPU explicado (Nei: "seria legal eu poder ter um chat no painel falando com o bot ou um terminal"; "olha sobre o erro no painel").

- **Conversar** (EM TESTE, `PAINEL_CHAT=1`): gaveta no clássico. "🤖 Bot (v3)" manda o texto ao bot como canal http, chat `painel` (mesmo caminho do /mensagem, sem abrir a 3142), e as respostas — inclusive de jobs — voltam pelo bus para a gaveta. "🖥 sessão" mostra a tela ao vivo de uma sessão no tmux do painel e digita nela (Esc, Ctrl+C, ↑ ↓, Enter). "+ Novo terminal" abre o Claude numa pasta de `~/projetos` (`POST /api/painel/terminal/novo`, só com PAINEL_ASSUMIR=1). CSRF igual ao Assumir; log em `~/.local/share/inema/painel-chat.log` (início do texto, mascarado). Testado: "Responda apenas com a frase: painel ok" → "🏠 painel ok" em 26 s.
- Alerta "GPU sem memória" diz quanto da RAM está presa em cache de disco; quadro Máquina mostra a linha "Cache de disco" quando passa de 16 GB (a GPU usa a mesma RAM; com cache alto o driver nega bloco grande mesmo com "disponível" alto).

## 3.20.10 — 2026-11-10

Terminais não ficam mais cortados no quadro (Nei: "os terminais ficam cortados").

- No quadro da visão geral cada sessão ocupa 2 linhas (projeto + nome; contexto · ativo há · modelo · pasta), com a cor do projeto na borda: cabem ~12 sessões no lugar onde cabiam 4. Os cartões completos continuam no detalhe.
- Se ainda passar do quadro, o fim esmaece e aparece "role ↓ para ver mais".

## 3.20.9 — 2026-11-10

Organizar a tela (Nei: "painel tem mover ou tem reorganizar a tela?").

- Botão **Organizar** no clássico: tocar num quadro e depois em outro troca os dois de lugar (ou arrastar com o mouse); **Pronto** sai do modo, **Restaurar padrão** volta ao original. Os lugares mantêm o tamanho (esquerda alta, baixo largo), então dá para pôr Terminais ou Publicação no lugar grande. Fica guardado neste aparelho (localStorage `painel.layout`); vale também no celular (ordem da coluna).

## 3.19.9 — 2026-11-10

Filas item por item (Nei: "quero poder ver o que está nas filas, qual os estados").

- Fonte nova `fontes/filas.ts` (só leitura): r7ex, espanhol, cidades, lives11→Metricool, aventuras (txt), marcadores `PUBLICAR_PENDENTE` dos virais e esperas do continua, todas com os mesmos estados (na fila · publicando · feito · erro · retirado), canal, quando, tentativas e o fim da mensagem de erro.
- Quadro Publicação: linha "Filas: N publicando · N na fila · N com erro". Detalhe: uma seção por fila com contagem por estado, quem consome e quando, caminho do arquivo e a lista (abertos primeiro + 5 feitos mais recentes).
- Alerta novo `fila-ilegivel`: `estado.json` do continua vazio ou corrompido vira erro na faixa (em 10/11 00:29 o disco cheio zerou o arquivo e o painel mostrava "nenhuma espera" com o vigia parado).

## 3.18.9 — 2026-11-10

Quadro de terminais cabe qualquer número de sessões (Nei: "nas imagens ele corta embaixo, e se crescer como será colocar todos ali").

- O quadro mostra TODAS as sessões (antes 4), da mais recente para a mais antiga, rolando dentro do quadro; Lista em colunas em vez de uma por linha; Imagens com a faixa de cor ao lado (cartão mais baixo).

## 3.18.8 — 2026-11-10

Terminais mostram onde cada sessão trabalha (Nei: "embaixo o nome de onde está trabalhando: a pasta e o projeto, modelo e contexto e ativo"; "nos ícones e imagens não aparece, na lista falta o nome do projeto"; "pode ter estas sessões pelo painel Jarvis também").

- Clássico (Lista, Ícones e Imagens): título = projeto em que a sessão está trabalhando (o "→ X" da statusline; senão o da pasta) + nome da sessão + tmux; embaixo, sem cortar: 📁 pasta · 🧠 modelo/esforço e contexto · ⏱ ativa há / aberta há. Clicar na sessão no cartão abre direto as abas Dados/Conteúdo/Terminal.
- Jarvis: "Sessões do Claude" na coluna da esquerda — lista (com ctx), ícones e, em Gráficos, barras de contexto por sessão; clicar abre o detalhe com Visualizar, Tela ao vivo e Assumir.

## 3.17.7 — 2026-11-10

Sessão dentro do painel clássico (Nei: "quando abri a sessão veio o painel do Jarvis mas eu estava no clássico; ter a visão dos dados, ver o conteúdo do terminal e editar o terminal").

- Clássico › Terminais: clicar na sessão abre ali mesmo, com abas **Dados** (quem abriu, modelo, contexto, custo, processo, último pedido/resposta) · **Conteúdo** (conversa só leitura, 5 s) · **Terminal** (tela ao vivo 2 s + digitar, Enter/Esc/Ctrl+C/↑/↓). "← Lista" volta; "abrir no Jarvis" continua como opção.
- O redesenho automático do detalhe (15 s) não apaga a sessão aberta nem o texto que está sendo digitado.
- `~/projetos/cct.sh` ao lado do `cc.sh` (o `cct` do `.bashrc` usa ele).
- Testado no navegador pela 3143 com login: abas, tela ao vivo e envio → o Claude respondeu.

## 3.16.7 — 2026-11-10

Assumir sessão pelo painel, EM TESTE (Nei: "clicar nele para ver detalhe ou assumir ou visualizar"; "quero testar, depois podemos aumentar a segurança").

- `cct <projeto>` (no `~/.bashrc` e em `wifi/statusline/cc-tmux.sh`): o `cc` dentro de um tmux próprio (`-L inema`, sem barra, mouse ligado). Só essas sessões podem ser vistas ao vivo e assumidas; as abertas com `cc` ficam só com "Visualizar conversa".
- `GET /api/painel/terminal/tela?id=` (tmux capture-pane, segredos mascarados) e `POST /api/painel/terminal/enviar {id, texto | tecla}` (tmux send-keys literal + Enter; teclas permitidas: Enter, Escape, C-c, Up, Down, Tab, BTab).
- Liga só com `PAINEL_ASSUMIR=1` no `.env`. Na 3143: sessão de login + CSRF (`X-Painel` + Origin); na 3142: Bearer. Cada envio em `~/.local/share/inema/painel-assumir.log` (quem, sessão, tecla, nº de caracteres e só o início do texto).
- Jarvis: detalhe da sessão com 👁 Visualizar conversa · 🖥 Ver tela ao vivo (2 s) · ⌨ Assumir (confirma uma vez; Enter envia, Shift+Enter quebra linha; botões Esc, Ctrl+C, ↑, ↓, Enter). Clássico: cartão mostra quem abriu/modelo/contexto/tmux; detalhe sempre em tabela com link para ver ou assumir.
- Teste de ponta a ponta: sessão real no tmux, login na 3143, envio pelo painel → o Claude respondeu; envio sem X-Painel → 403.
- Segurança a reforçar depois (pedido do Nei): Cloudflare Access no ccc.inema.pro, Assumir só na LAN/Tailscale, ou senha extra.
- 3 testes novos (`src/painel/assumir.test.ts`).

## 3.15.7 — 2026-11-10

Terminais com tudo da sessão (Nei: "nos terminais temos que ter mais informações e se clicar abrir todas… leitura apenas ou interação"; "definir se a sessão é física ou por agente e quem está disparando/controlando").

- A statusline grava um retrato por sessão em `~/.local/share/inema/terminais/estado/<id>.json` (modelo, esforço, modo rápido, contexto %, tokens, custo equivalente, tempos, linhas +/−, projeto ativo, versão). Sem token nem credencial.
- `src/painel/fontes/sessoes.ts`: junta retrato + processo (`ps`: CPU, memória, tempo) + transcript (última atividade, último pedido/resposta, modelo, `entrypoint` cli × sdk-cli) + **origem**: física (você no terminal pts/N, ou SSH) × agente (timer/serviço do systemd pelo cgroup, bot v3, inemaccbot, vigia continua, outra sessão do Claude, Codex, script), com a cadeia de processos pais.
- `GET /api/painel/terminal?id=&n=`: conversa da sessão **só leitura** (você/claude/ferramenta/resultado, sem pensamento nem sub-agentes, segredos mascarados). Só sessões registradas.
- Jarvis: Terminais mostra "N suas · M de agentes"; o detalhe lista as sessões (👤/🤖) e cada uma abre tudo, com "Ver conversa (só leitura)" atualizando a cada 5 s. `/jarvis#term:<id>` abre direto. Painel clássico: tabela com quem abriu, modelo, contexto, custo, último pedido e "ver tudo".
- Interação (digitar na sessão pelo painel): não ligada — decisão de segurança pendente.
- 6 testes novos (`src/painel/sessoes.test.ts`).

## 3.14.7 — 2026-11-10

Versão JARVIS do painel (Nei: "quero o painel do jarvis como mais uma versão… crie a versão jarvis no painel").

- Rota nova `GET /jarvis` (na 3142 e na 3143 com o mesmo login): visual HUD do kit `jarvis-painel` (núcleo com anéis, partida "bom dia", voz pt-BR, barra Bom dia/Status/O que espera/Modo foco, teclas 1–4) lendo o mesmo `/api/painel`.
- Esquerda: os 8 sistemas com uma frase de cada grupo, próximos timers (sem os de 5 min) e últimos publicados. Direita: alertas + "esperando você"; Visto/Depois só marcam no navegador. Núcleo fica vermelho quando há erro; alerta novo vira fala.
- Botão "Versão Jarvis" no painel clássico e "Painel clássico" no Jarvis. A tela não escreve nada (sem `/api/vagas`).
- Chave **Lista · Ícones · Gráficos** (tecla 5 alterna): ícones com o número principal de cada sistema; gráficos com medidores de memória/disco/carga/limites, barras de publicação por canal, blocos de vagas, linha do tempo das próximas 12 h e bolinhas dos sites.
- Clique em qualquer item (linha, ícone, gráfico, timer, publicado ou "esperando você") abre um quadro com a explicação do sistema em português simples, todos os números e os alertas dele; botão Falar lê o resumo.
- Voz mais rápida: 1,3× por padrão, botão "Velocidade" troca 1,0/1,3/1,6/2,0× (guardado no navegador).
- `src/painel/tela/jarvis.ts` + 3 testes (`src/painel/jarvis.test.ts`).

## 3.13.7 — 2026-11-09

Painel pela rede local e pronto para o túnel (Nei: "quero o painel acessando pelo 192.168 e pelo ccc.inema.pro com uma senha ou autenticado pelo Google"; "salve ela no PC para não ficar toda hora autenticando").

- Servidor do painel em porta PRÓPRIA (`PAINEL_PORT`, 3143; `0` desliga), `src/painel/servidor-painel.ts`. Só existem `/login`, `/logout`, `/` e `/painel`, `/api/painel*`, `POST /api/vagas`; qualquer outra rota (inclusive `/mensagem`, `/api/fila`, `/health`) → 404. A 3142 não mudou e continua no loopback.
- `PAINEL_BIND` (padrão `127.0.0.1`): fora do loopback só sobe com senha definida; sem senha, loga e fica em 127.0.0.1.
- Senha: só o hash scrypt em `~/.config/inema/painel-senha.json` (600), conferência em tempo constante. `npm run painel-senha` (sem eco) ou `-- --gerar` (senha forte escrita UMA vez em `painel-senha-inicial.txt`, 600; nada impresso).
- Sessão: cookie HttpOnly, SameSite=Lax, `Secure` quando o túnel manda `X-Forwarded-Proto: https`; 365 dias deslizantes (cada uso estende, cookie regravado no máximo 1×/dia); só o SHA-256 do token em `store/painel-sessoes.json` (600), sobrevive a reinício; trocar a senha derruba todas. "Sair deste aparelho" e "Sair de todos (N aparelhos)" no topo.
- Login compatível com o gerenciador de senhas (usuário fixo "painel" oculto + `current-password`). 5 erros por IP em 15 min → 15 min bloqueado (`CF-Connecting-IP`/`X-Forwarded-For` só valem vindo de 127.0.0.1).
- `POST /api/vagas` na 3143: a sessão autentica (sem Bearer), com CSRF (cabeçalho `X-Painel: 1` + Origin do próprio host). Na 3142 a regra do token segue igual.
- Google via Cloudflare Access (desligado sem `PAINEL_CF_ACCESS_AUD` + `PAINEL_CF_ACCESS_TEAM`): JWT `Cf-Access-Jwt-Assertion` conferido (RS256 contra as chaves do time, cache 1 h; `aud`, `iss`, `exp`, `nbf`; e-mail em `PAINEL_EMAILS`).
- Cabeçalhos: CSP (inline + Google Fonts + miniaturas do YouTube), `X-Frame-Options: DENY`, `nosniff`, `Referrer-Policy: same-origin`, `no-store`.
- 19 testes novos (`src/painel/auth.test.ts`): login, bloqueio, 404 fora da lista, bind (inclusive `ligarServidorPainel` com listen real), JWT válido/expirado/aud/e-mail/assinatura, freio de 5 min quando as chaves do Access não carregam, cookie malformado, CSRF, renovação deslizante e persistência após recriar o servidor, sair de todos.

## 3.13.6 — 2026-11-09

Painel de monitoramento para TV e celular (pedido do Nei: "uma tela com alertas e uma interface de monitoramento… desde que não consuma máquina e tokens").

- `src/painel/`: `GET /painel` (também em `/`; o antigo foi para `/dashboard`), `GET /api/painel` (9 grupos, cada um com `ok`, `gerado_em`, `dados`/`erro`, `ausentes`), `/api/painel/<grupo>`, `/api/painel/falha?bot=&id=` (resultado completo, aberto no clique).
- Fontes só locais e com cache: `/proc`, `statfs`, `journalctl` (boots 10 min, erro de memória da GPU 5 min), banco do v3 por faixa de id, `inemaccbot.db` só leitura (`readonly`, `fileMustExist`, timeout 300 ms), `rodadas.jsonl`, `continua/estado.json`, timers, histórico do yt-pubx (fim do arquivo), filas espanhol/cidades/r7ex, limites do Claude (statusline) e do Codex (fim do registro mais novo), `fila-vaga --status --json`, `terminais --json`, topo do `pendencias.md`. Nenhum modelo, nenhuma API.
- Alertas numa lista única (`alertas.ts`) com chave estável; erros antigos de fila/continua não acendem a TV (janelas de 24/48 h).
- `POST /api/vagas {classe, valor}`: única escrita; exige `DASHBOARD_TOKEN_V3` + Bearer (sem token = 403, `?token=` não vale), inteiro ≥ 1 e ≤ teto, grava pelo comando `vagas` (`execFile`). Aviso para gpu > 1.
- Sites (`~/.config/inema/painel-sites.json`): GET a cada 5 min só enquanto o painel está aberto; `PAINEL_SITES=0` desliga.
- Alerta no Telegram pronto e desligado (`PAINEL_ALERTA_TELEGRAM=1`), sem repetir chave (`store/painel-avisados.json`).
- `src/cli/painel-teste.ts`: sobe só o HTTP do painel numa porta de teste, sem bot nem polling.
- 20 testes novos (`src/painel/painel.test.ts`, `src/painel/tela.test.ts`: desenhos do cliente nos 3 modos com dados reais, rota de falha).

## 3.12.6 — 2026-11-05

Retomada sem reler a conversa inteira. Antes o bot retomava a sessão do chat por até 6 h; depois de 1 h o cache já tinha vencido e cada retomada relia tudo (job #89966: 154 mil tokens).

- `src/orquestrador/resumo-sessao.ts` + cron `resumo-sessoes` (1/min): sessão parada há 40–52 min ganha um resumo de retomada escrito por uma cópia dela (`--fork-session`, cache quente, sem Bash/Edit/Write). Tentativa marcada antes de rodar: falha não repete a cada minuto; chat com job aberto é pulado.
- `Sessoes.obter`: retoma só até 55 min (era 6 h). Depois disso, sessão nova com `[Retomada …]` = resumo + 6 últimas mensagens do chat (até 24 h; `/novo` zera).
- Migração 11: `sessions.resumo`, `resumo_de`, `resumo_em`.

## 3.11.6 — 2026-11-05

Pedido barrado por hook não morre mais calado (job #89966, tornados PR/SC: o aviso de "cache venceu" do hook-longrun saiu como resposta e o job ficou `done` sem fazer nada).

- `claude -p` do bot roda com `LONGRUN_PAUSA_TOKENS=0`: o bloqueio de pausa do hook-longrun é para o terminal, não para o bot.
- `comRepeticaoSemBloqueio` (agente-cli.ts): se um hook barrar a sessão retomada, repete UMA vez em sessão nova (sem `--resume`); se barrar de novo, o job falha com o motivo em vez de entregar o texto do hook.

## 3.11.5 — 2026-10-23

O bot passa a receber arquivos. Antes só lia texto/legenda: um vídeo mandado no chat sumia sem aviso (22/10).

- `src/canais/anexo.ts`: vídeo, foto (a maior), documento, áudio, voz, vídeo redondo e GIF são baixados para `store/anexos/<data>/<msg>-<nome>` nos chats em que o bot responde; o texto que vai ao agente ganha `[anexo recebido: vídeo · 12,3 MB · salvo em <caminho>]`.
- Acima de 20 MB (limite do Bot API do Telegram) não baixa: a linha diz `NÃO baixado` e o motivo, para o agente avisar em vez de ignorar.
- Mensagem só com arquivo (sem legenda) agora chega ao agente. Grupos só observados continuam sem download.

## 3.10.5 — 2026-10-18

Agente de projeto escolhido sem depender do roteador.

- `gatilhos:` no `agent.yaml`: uma palavra da lista na mensagem manda direto para aquele agente (antes das heurísticas e do LLM).
- `@<id>` no começo da mensagem escolhe o agente na hora (`@mostratec ...`, `@ops ...`).
- Novo agente `mostratec` (cwd `~/projetos/mostratec`, modelo topo): trocar ideias e desenvolver o projeto INEMA na MOSTRATEC pelo Telegram.

## 3.9.5 — 2026-10-14

Incidente de 13/10: dois reels r7e pedidos pelo Telegram (#57172 às 00:57 e #58262 às 16:35) morreram como
"lease vencido sem ack". O agente, a montagem (`reel7etapas.py montar`, pico de 1,49 GB num só processo) e o
ffmpeg rodavam DENTRO do cgroup do serviço (MemoryHigh 1,5G / MemoryMax 2G): o serviço entrou em thrashing
(pressão 96%, swap 2,8 G) e o systemd-oomd matou o bot inteiro, junto com a aventuras-fila, terminais e o Firefox.

- Cada agente roda num escopo systemd próprio (`systemd-run --user --scope`, `MemoryMax=16G`, sem swap). O teto do
  serviço volta a valer só para o bot. Estourou → morre só aquele job, com o erro "provável falta de memória".
- `AGENTE_MEMORIA_MAX` muda o teto (`off` = comportamento antigo). `--scope` faz exec no mesmo PID: cancelar,
  timeout e vigia continuam matando a árvore toda (testado).

## 3.8.5 — 2026-10-11

Incidente da madrugada de 11/10: três pedidos seguidos morreram no timeout de 20 min retomando a mesma sessão
gigante (~286k tokens), e o `/status` não mostrava o pedido (enterrado pelo cron `lembretes`).

- `/novo` em ordem, sem cancelar: grava o momento (`prefs.sessao_novo_em`). Job criado antes segue na conversa
  velha e não grava por cima; job criado depois começa conversa nova. Antes, o job em voo regravava a sessão velha.
- `/job <id> <texto>`: continuação de um job de agente na conversa DAQUELE job (coluna `jobs.sessao`, migração 10),
  na vez dele (lane agente é 1 por vez). Só job do próprio chat.
- `/status` mostra primeiro os seus jobs abertos (pedido + tempo); recentes sem cron e com o pedido. `/status <id>`
  mostra o pedido e se há conversa salva.
- Teto por tipo de pedido: produção (vídeo, 9:16, publicar, render, curso…) 3 h; o resto 20 min. Zumbi do
  heartbeat passa a ser 2× o maior teto (6 h).
- Vigia de sessão retomada: se o transcript não for escrito em 10 min, mata com "não respondeu" (não espera as
  3 h). Job morto por timeout ou vigia descarta a sessão do chat: a mensagem seguinte começa limpa.
- Heartbeat (30 min) avisa no chat "⏳ #id ainda rodando há N min" para job de agente com mais de 25 min.

## 3.7.5 — 2026-10-10

- Roteador (direto × agente) passa do `llama3.2` para o `qwen3.8:27b` (mesmo modelo do `geral`, já residente; sem
  RAM extra). Com o prompt real do roteador e 14 frases típicas: llama3.2 7/14 (mandava "lê meus emails",
  "o render terminou?", "espaço no disco" para a rota sem ferramentas), qwen 14/14, ~3 s/msg contra 0,7 s.
- Roteador usa o keep_alive do papel (30m, igual ao geral) e o probe de 60 s não pinga o roteador quando ele é
  o modelo geral: o ping renovaria o keep_alive e o qwen nunca sairia da GPU (decisão de 2026-09-28, renders).

## 3.6.5 — 2026-10-10

- Especialistas só-leitura (`consulta:*`) também recebem o quadro do chat. No teste ao vivo o `research` recebeu
  só "ah, conta também os da pasta raiz" e respondeu "me perdi no contexto".
- Teste ao vivo (chat http `teste-triagem`): outro assunto esperou o #53772 e foi respondido depois; complemento
  com especialistas guardado (#53778) e executado DEPOIS do pedido (#53779 → #53780, mesma sessão do lead);
  "qual situação?" respondido por código.

## 3.6.4 — 2026-10-10

- Quadro do chat (`src/orquestrador/quadro.ts`): assunto ativo, o que roda, a fila e a última entrega, lidos da
  fila na hora de cada chamada (nunca guardado). Entra no prompt do roteador, da rota direta (qwen) e do agente
  (`claude -p`, e no Codex quando virar motor, via `montarPrompt`); o agente se vê como "você está executando #N".
- Prefixo de quem respondeu: `🏠` rota local, `🧠 #N agente` entrega do agente, `📋` situação por código.
- Triagem com agente trabalhando no chat (`src/orquestrador/triagem.ts`), sem interromper o agente:
  "para/cancela" cancela; mesmo assunto vira complemento no MESMO agente e sessão, rodando logo depois do atual;
  outro assunto espera a vez (tarefa `apos-agente`) e só então é roteado. Com especialistas consultando, o
  complemento também espera, para não rodar antes do pedido original.
- Classificador da triagem = qwen (`geral`, residente): 6/6 em frases reais; o llama3.2 marcou "outro assunto"
  em tudo (3/6). `steer` passa a valer só com resposta rápida em voo; com agente aberto vale a triagem.
- Verificação: 221 testes.

## 3.5.4 — 2026-10-09

- Status por código: pergunta de andamento ("qual situação?", "terminou?") com job aberto no chat é respondida
  lendo a fila (número, agente, há quanto tempo, pedido), sem modelo (`src/orquestrador/situacao.ts`).
- Na dúvida → agente: consulta/estado/projeto/vídeo/publicação vão ao `lead` antes do LLM roteador; fallback
  do roteador (sem JSON ou indisponível) passa a ser o agente, não a rota local.
- Trava da rota direta: o qwen recebe a regra "sem ferramentas, nunca prometa; responda [ESCALAR]"; resposta com
  promessa ("vou verificar…", "um momento") ou [ESCALAR] não é enviada e vira job do agente.
- Caso real: 18:41/18:53 de 09/10, "vou verificar a situação…" sem job. Verificação: 216 testes.

## 3.4.4 — 2026-09-25

- Histórico das comparações Jev na tabela `jev_comparacoes` (migration 9), sem o texto da mensagem.
  Antes só a última comparação por chat ficava guardada.
- `/jev historico [n]` e `/jev relatorio dia|semana` (também `npm run jev -- historico|relatorio dia`).
- Crons `jev-relatorio-diario` (8h05) e `jev-relatorio-semanal` (segunda 8h10) entregam o relatório no chat principal;
  `/cron off <nome>` desliga.
- Plano do jev-gw anotado em `docs/PLANO-JEV-GW.md` (não implementado).
- Verificação: 203 testes.

## 3.3.4 — 2026-09-19

- Adiciona Jev via OpenRouter Decisions para observar rota, agente e skill sem alterar o dispatcher.
- Passa as consultas pelo gateway, orçamento e registro de custo, com timeout, limite de frequência e isolamento por chat.
- Acrescenta /jev observar|off, consulta da última comparação e CLI local de operação/teste.
- Verificação: 202 testes e uma chamada real registrada pelo gateway.

## 3.2.4 — 2026-09-17

- Corrige o argumento de conta do Calendar e preserva tokens existentes no auth.
- OAuth sugere a conta correta e solicita consentimento para acesso offline.
- Skills Gmail/Calendar alinhadas aos conectores locais; seis autorizações validadas
  com leitura e escrita temporária, sem envio de e-mail. Segredos fora do repositório.

## 3.2.3 — 2026-09-14

- Documentação da fase 9: seção 9b do README (interruptores, modos de fila com os limites frente ao
  openclaw, camadas de persona, `/context`, `doctor --deep`, `mcp_config`); `/ajuda` ganhou bloco
  "Controle da conversa" e `/ajuda <comando>` com o detalhe de cada um.

## 3.2.2 — 2026-09-14

- **`interrupt` não pegava agente em voo**: o teste `emCurso` só cobre resposta direta; no caso
  comum (agente rodando na fila, resposta direta já encerrada) o `claude -p` seguia. Agora o
  interrupt avança a geração e cancela por `flow_ref` antes de qualquer checagem, `responder()`
  descarta também antes de despachar agente, e o `finally` só limpa `emCurso` se a geração ainda
  for a vigente. Achado em revisão, não em produção.

## 3.2.1 — 2026-09-14 (fase 9: "Jarvis obedece")

Seis itens de `docs/INCORPORAR-V3.md`, um commit cada. Tudo em `prefs` (migration 8), sem tocar
o que já existia.

- **Interruptores** `/parar [tudo|agentes|<agente>] [motivo]` e `/retomar`: persistem, cancelam o
  que está em voo nas lanes de conversa e o runner recusa job enfileirado antes do `/parar`.
  Manutenção na lane `ollama` segue livre. Processo em execução morre na batida seguinte (até 30 s).
- **Modos de fila por chat** `/fila collect|followup|steer|interrupt` (openclaw). `steer` substitui o
  que estava na fila do chat com prioridade alta, sem injetar no agente em voo; `interrupt` cancela
  fila e agentes do chat por `flow_ref` e descarta a resposta direta em voo (contador de geração).
  Processo `claude -p` cancelado morre na batida seguinte do worker (até 30 s).
- **SOUL** (Hermes): `agents/<id>/SOUL.md` fixo por agente e `/personality <nome|off>` por chat
  lendo `personalidades/*.md`, somados a `IDENTIDADE.md`. Trocar limpa as sessões retomadas.
- **`/context [detail] [texto]`**: tokens por camada do prompt (direto e agente), retrieval em modo
  somente leitura para não inflar saliência.
- **`npm run doctor -- --deep`**: probes que exercitam o sistema: `/health`, `sendMessage` no
  Telegram, Ollama pelo gateway em banco de memória, job `doctor-probe` que o worker precisa concluir.
- **`mcp_config` por agente** no `agent.yaml`: `--mcp-config <json> --strict-mcp-config`, o
  especialista vê só os servidores dele. Sem a chave, herda os do usuário como antes.

Testes: 187 passando (`npm test`).

Fora desta fase, anotado como fase 10 em `docs/INCORPORAR-V3.md`: cliente MCP nativo no caminho
Ollama e servidor MCP do inemavox como primeiro caso real.

## 3.1.1 — 2026-09-07

Correções encontradas em revisão, antes de qualquer conta ser ligada.

- **Agenda voltaria a ficar cega** depois da primeira passagem: o marcador guardava o `start` do
  evento mais distante da janela de 14 dias, então um compromisso criado depois — com data menor —
  nunca passava do filtro `id > ultimo_id`. A agenda é uma janela, não um fluxo: agora cada passagem
  usa o instante da leitura como id e o dedupe por hash do cérebro absorve o reprocesso.
  Coberto por `src/cerebro/google.test.ts` (o arquivo não tinha teste nenhum).
- **Descoberta de chat_id passou a funcionar como o doc promete**: um chat fora das duas listas era
  descartado sem deixar rastro, e o `journalctl | grep telegram` do §3.3 não mostrava nada. Agora
  aparece uma linha, uma vez por id.
- **`/fontes ingerir gmail|agenda`**: o doc mandava "enfileirar pelo dashboard", que é read-only.
- **`gcal.py`**: aliases de conta pessoal saíram do docstring (o repo é público).

Testes: 175.

## 3.1.0 — 2026-09-07

Conectores e ingestão: as fontes externas passam a virar **memória**, não só resposta.

- **Conectores Google versionados** em `conectores/google/`: `gmail.py` (novo, multi-conta) e
  `gcal.py` (portado do v2, agora sem e-mail hardcoded). Uma credencial OAuth serve N contas;
  cada conta tem seu token em `~/.config/google/`. `--conta` aceita alias, lista ou `todas`.
  Uma conta com token quebrado não derruba as outras.
- **Telegram multi-chat com modo observador**: `TELEGRAM_CHATS_RESPONDER` e
  `TELEGRAM_CHATS_OBSERVAR`. Chat observado grava no cérebro e **nunca** responde; o adaptador
  passou a ler também legenda de foto/vídeo e a guardar autor e nome do grupo.
- **Ingestão** (`src/cerebro/ingestao.ts`): converte texto bruto em fatos duráveis em LOTE, uma
  chamada no Ollama residente por bloco (custo zero). `ingestao_estado` (migration 7) marca até
  onde cada fonte foi lida — rodar duas vezes não reprocessa. Erro de chamada não avança o
  marcador; resposta ilegível avança, para um bloco ruim não travar a fonte para sempre.
- **Crons**: `ingestao-observados` (30 min, ligado), `gmail-ingestao` (2 h) e `agenda-ingestao`
  (7h05) criados **desligados** — ligar com `/cron on` depois de autenticar as contas.
- **`/fontes`** mostra chats observados e o que já virou memória; `/fontes ingerir` roda na hora.
- **`doctor`** checa `contas.json` e o token de cada conta por serviço.
- **[docs/CONECTORES.md](docs/CONECTORES.md)**: passo a passo de vários e-mails, várias agendas e
  Telegram no cérebro, com os limites reais da Bot API e o que exigiria uma sessão de usuário.

Verificado no ar: 5 mensagens de um grupo observado → 4 fatos gravados, custo US$ 0, 3,6 s.
Testes: 172.

## 3.0.0 — 2026-09-06

Primeira versão no ar, ao lado do v2 (v2 intocado, continua em produção).

- **Fase 0 (esqueleto)**: `src/` por camadas, bus tipado, config em YAML com defaults, logger pino, vitest, unit systemd `--user` com `Restart=on-failure`, `MemoryHigh=1.5G`, `MemoryMax=2G` (cgroup verificado) e `--max-old-space-size=1024`.
- **Fase 1 (fila + Ollama)**: `fila/` portada do inemaccbot com os 107 testes originais (claim atômico, lease + heartbeat, backoff, idempotência, drain); lanes `chat|agente|ollama|cron|io`; gestor do Ollama novo: registry de papéis, preflight de RAM, política de 1 modelo grande residente, nunca descarrega modelo alheio, probe a cada 60 s; `/status`, `/ollama`.
- **Fase 2 (custo + telemetria)**: `chamadas_llm`, gateway único de LLM com tiers local→barato→premium, custo real do OpenRouter, orçamento com aviso a 70 % e trava a 100 %, `/usage`, `/health`, `GET /health`, alertas com dedupe (Ollama fora, RAM baixa, lease morto, zumbi, 3 falhas, orçamento).
- **Fase 3 (canal Telegram + orquestrador)**: adaptador grammy com guarda contra o token do v2 e chat permitido; canais CLI e HTTP; roteador em Ollama pequeno (JSON) com heurística; modo `collect` de 2 s; agente por `claude -p --output-format json` na lane `agente` (sessão retomada, custo real do CLI registrado); especialistas read-only em paralelo + lead; skills e agents do v2 copiados como estão.
- **Fase 4 (cérebro)**: 291 memórias do v2 importadas por snapshot `VACUUM INTO`; regex PT-BR (TODO #1 do v2); embeddings bge-m3 em BLOB com cosseno; retrieval em 3 camadas com teto de tokens; consolidação noturna (duplicatas, contradições → `superseded`, insights); propostas para `MEMORY.md`/`USER.md` com aprovação por comando; rascunhos de skill em `skills/_rascunhos`.
- **Fase 5 (tarefas + heartbeat + cron)**: cron como jobs com `idem_key` por ocorrência, sessão principal/isolada; heartbeat a cada 30 min com recuperação de lease e detecção de zumbi; `/tarefa`, lembretes, `/daily` às 8h.
- **Fase 6 (canais extras)**: Slack via Web API com probe de OAuth (desligado até o corte); WhatsApp com guarda que recusa enquanto o v2 é dono da sessão (implementação real na fase 8, em daemon separado).
- **Fase 7 (dashboard + doctor + backup)**: dashboard compacto em `/` (fila, custo por dia/agente/tier, memória, Ollama/RAM, heartbeat); `npm run doctor`; backup noturno `VACUUM INTO` + `age`/gzip com retenção 14.
- **Fase 8 (corte)**: não iniciada, de propósito.

Testes: 160 passando (`npm test`).
