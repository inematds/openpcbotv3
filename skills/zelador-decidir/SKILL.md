---
name: zelador-decidir
description: Grava as decisões do Nei sobre a mensagem "🧠 Zelador: N coisa(s) que só você decide" (segunda, 07:45). Use quando ele responder a essa mensagem com "zelador 1 sim, 2 não, 3 depois", "1 sim 2 não", "todos depois", "faz o 2", ou perguntar "o que o zelador precisa de mim?", "cadê as decisões da semana".
---

# Zelador — decidir pelo chat

Toda segunda o zelador manda até 5 itens numerados que só o Nei decide. A resposta dele é o OK (ou o não) de cada item.

Comando: `~/projetos/zelador/bin/zelador decidir "<o que ele escreveu>"`

| O Nei disse | Rode |
|---|---|
| "zelador 1 sim, 2 não, 3 depois", "1 sim 2 não" | `... decidir "1 sim, 2 não, 3 depois"` |
| "faz o 2 e o 4" | `... decidir "2 e 4 sim"` |
| "todos depois" / "nenhum" | `... decidir "todos depois"` / `... decidir "todos não"` |
| "o que falta decidir?", "o que o zelador precisa?" | `... decidir` (sem nada: mostra a lista) |

- sim = entra nas pendências como "Fazer" · não = sai da pauta por 8 semanas · depois = volta na semana seguinte ·
  analisar = entra nas pendências como "Analisar antes".
- Responda com o que o comando imprimiu, curto. Se ele imprimir "Não entendi", pergunte só daquele número.
- Os números continuam de uma semana para a outra (6, 7, 8…): passe o número que ele escreveu, sem converter. Resposta a uma
  mensagem antiga também vale: cai no item certo.
- Só grave o que ele disse. Número que ele não citou fica sem decisão; não escolha por ele.
- "sim" aqui NÃO manda executar na hora: registra a aprovação. Se ele pedir "faz agora", aí é tarefa nova, com o texto do item.
- Um "sim" ou "1 sim" que responde a OUTRA mensagem (radar, aprovação de vídeo) não é daqui.
