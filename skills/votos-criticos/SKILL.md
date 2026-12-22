---
name: votos-criticos
description: Anota o voto do Nei nos vídeos da mensagem "🟨 3 vídeos para você julgar" (críticos de vídeo, todo dia às 07:00). Use quando ele responder "votos 1 sim, 2 não confuso, 3 sim", "1 sim 2 não 3 sim" ou "6089 sim; 6194 não", ou perguntar "como estão os votos / o placar dos críticos".
---

# Votos dos críticos: o teste às cegas do Nei

A mensagem "🟨 N vídeos para você julgar (dd/mm)" chega às 07:00 (timer `relatorio-criticos`). O Nei diz se publicaria cada
um. O voto dele, guardado ao lado do que os críticos disseram, mostra se a nota dos críticos serve para alguma coisa. A meta
são 30 votos.

Script: `python3 ~/projetos/explicavideos/bot/relatorio_criticos.py`

| O Nei disse | Rode |
|---|---|
| "votos 1 sim, 2 não confuso, 3 sim" | `... --voto="1 sim, 2 não confuso, 3 sim"` (lista mais recente) |
| o mesmo, respondendo à mensagem de outro dia | `... --voto="..." --dia=AAAA-MM-DD` |
| "6089 sim; 6194 não" (número da mensagem do vídeo) | `... --voto="6089 sim; 6194 não"` |
| "como estão os votos", "placar dos críticos" | `... --placar` |

- Passe as palavras dele como vieram, com o motivo. Não resuma nem complete o motivo.
- "Não" pausa aquele vídeo na fila do x3; "sim" não mexe em nada. Responda curto com o que o script imprimiu.
- Mudou de ideia: rode de novo só com o número que mudou (vale o último voto). Se era "não" e virou "sim", solte o vídeo com
  o comando `yt-pub-x3 retomar` que o script mostrou quando pausou.
- Antes do voto, não conte a nota dos críticos nem diga qual vídeo parece melhor: o teste é às cegas. Se ele perguntar, diga
  que mostra depois de votar.
- "faz 1" é do radar de oportunidades, não daqui. Número sozinho, sem sim ou não: pergunte.
- Se ele criticar um vídeo além do voto (imagem, layout, chamada), registre também no `revisor-falhas.md` (regra geral).
