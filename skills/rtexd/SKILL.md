---
name: rtexd
description: 'Roteiro direto de reel no jeito do Nei: novidade, problema concreto e saída prática. Use em /rtexd, faça um rtexd ou ao pedir esse estilo de explicação.'
---

# rtexd

Transforme um tema ou uma opinião do Nei em uma explicação falada que um leigo entende de primeira. O diferencial é a lógica da mensagem, não um novo motor de render. Não confundir com o rtex (N peças) nem com o r7ex (sete etapas).

## Escrita

Leia [references/estilo-nei.md](references/estilo-nei.md) ao escrever. Ali estão a crítica, a fala original e o texto aprovado que originaram esta skill.

- Apresente o produto ou a novidade e diga o que permite fazer. Quem nunca ouviu falar precisa entender antes de receber a crítica.
- Explique por que parece atraente e faça a virada para o problema real. No exemplo do Nei: parece incrível, porém tem uma armadilha. Em outro tema, não invente uma armadilha só para repetir o exemplo.
- Ligue a causa à consequência na vida da pessoa: se depende da conexão, sem internet você não abre; se usa o modelo, esses pedidos consomem sua cota. Escolha os pontos que sustentam a mensagem.
- Mostre uma saída que a pessoa consiga compreender e um próximo passo concreto. Diferencie guardar o código de conseguir rodar sem internet: integrações externas podem continuar dependentes.
- Termine com a posição ou a pergunta que decorre da explicação. Preserve o fecho aprovado pelo Nei. Quando houver um kit realmente disponível, pode indicar que está grátis no inema ponto club. Nunca invente kit, método ou promessa de entrega.

Essa sequência é uma orientação de raciocínio, não uma quantidade obrigatória de cenas. Não transforme a fala em lista de limitações, nomes de testes, metáforas numeradas ou relatório técnico. Não force sete etapas ou N peças para caber em outro formato.

Use frases completas, de conversa, em PT-BR. Fale com a pessoa usando você. Sem travessão, bajulação ou introdução de assistente. Se o Nei aprovou uma fala, preserve sua lógica e seu tom; correção factual necessária deve ser identificada, sem atribuir ao Nei aprovação de uma redação nova.

## Evidência e revisão

Separe opinião de afirmação verificável. Armadilha pode ser a opinião do Nei; preço, disponibilidade, assinatura obrigatória e funcionamento offline exigem evidência. Não aumente uma limitação: consumir cota não significa que todo clique gasta créditos; exigir uma conta não significa exigir plano pago; perder acesso não significa apagar todos os dados.

Para fatos atuais de produto, consulte as fontes oficiais antes de publicar. Material local já conferido ajuda a localizar as evidências; preserve data e escopo. Se faltar confirmação, registre a pendência e continue o roteiro sem afirmar como certo. Usar API continua dependendo de autorização aplicável.

Leia a fala em voz alta ou simule sua leitura contínua. Confira se alguém consegue responder: o que foi lançado, qual é o problema para mim e o que posso fazer? Se a pessoa precisar entender o nome de um teste para entender a mensagem, reescreva esse trecho. Faça a revisão factual separadamente da revisão de clareza.

## Entrega e produção

Se o pedido for só texto ou criação desta skill, entregue o roteiro e seu caminho. Isso não autoriza publicação nem inicia produção de mídia por si só.

Se pedir vídeo, use a fala como entrada de um fluxo existente, lendo as regras do projeto e o estado da produção antes de agir. Vídeo explicativo de projeto usa `~/projetos/explicavideos` v2; rtex ou r7ex só quando o formato pedido corresponder. Não mude a fala para satisfazer uma estrutura incompatível: registre a incompatibilidade e escolha o fluxo adequado ao pedido.

Avatar do Nei: estúdio HeyGen pela assinatura, conforme autorização permanente; API de criação e mídia paga precisam da autorização específica aplicável. Antes do envio ao estúdio, feche a revisão do texto. Não sobrescreva uma produção antiga nem produza outro avatar só para corrigir legenda. Para refazer um vídeo já entregue, preserve a edição anterior e registre a nova revisão.

Publicação, canais e destinos seguem o pedido e a fila vigente. Criar esta skill não cria um comando dedicado no código do Telegram. No v3, peça `use a skill rtexd: <tema>`; a descoberta usa o catálogo de skills do bot, que fica em cache até reiniciar o serviço.
