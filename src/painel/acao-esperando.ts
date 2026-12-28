// Central, "Esperando você" (Nei, 27 e 28/12/2026): cada item diz o que fazer e o botão abre o lugar que resolve
// aquele item, nunca uma tela geral. `texto` = pedido pronto para copiar, com o caminho completo;
// `pasta` = onde abrir o terminal: sempre o hub wifi, porque em pasta nunca aberta o Claude para em "Trust this folder?".
export interface AcaoEsperando { fazer: string; explicar?: string; ir?: { rotulo: string; url?: string; aba?: string }; copiar?: { rotulo: string; texto: string }; pasta?: string }

/** O que a chave não diz: vem da origem de cada tipo (estado do vigia, prefixo do fluxo, sessão aberta no tmux ou não). */
export interface ExtraAcao { bilhete?: string; pasta?: string; ref?: string; digita?: boolean }

const SID = /^[\w-]+$/;

export function acaoDe(i: { chave: string; texto: string }, x: ExtraAcao = {}): AcaoEsperando {
  const [tipo, id = ''] = i.chave.split(':');
  const url = i.texto.match(/https?:\/\/[^\s)]+/)?.[0];
  if (tipo === 'pergunta') return { fazer: x.digita ? 'Abra a sessão, clique em Assumir e escreva a resposta.' : 'Responda na janela onde esta sessão está aberta: ela não aceita resposta pelo painel. O botão mostra a conversa.', ...(SID.test(id) && { ir: { rotulo: x.digita ? 'Responder nesta sessão' : 'Ver a conversa', url: `/jarvis#term:${id}:responder` } }) };
  if (tipo === 'ok') return x.ref
    ? { fazer: `Abra o inemaccbot: a mensagem /aprovar ${x.ref} já vai escrita, é só enviar. Para desistir, mande /cancelar ${x.ref}.`, ir: { rotulo: 'Aprovar no Telegram', url: `https://t.me/inemaccbot?text=${encodeURIComponent(`/aprovar ${x.ref}`)}` }, copiar: { rotulo: 'Copiar /aprovar', texto: `/aprovar ${x.ref}` } }
    : { fazer: 'Não achei este fluxo parado agora: ele pode já ter andado. Confira com /status no inemaccbot.', ir: { rotulo: 'Abrir o inemaccbot', url: 'https://t.me/inemaccbot' } };
  if (tipo === 'radar') return { fazer: 'No bot v3 (Telegram), responda "faz N" com o número da pauta.', ir: { rotulo: 'Abrir o bot v3', url: 'https://t.me/inemav3bot' } };
  if (tipo === 'zelador-pauta') return { fazer: 'Abra a pauta e decida cada proposta. ' + (/\/\/(127\.|localhost)/.test(url ?? '') ? 'O endereço só abre no próprio servidor.' : 'O endereço só abre em aparelho ligado ao Tailscale.'), ...(url && { ir: { rotulo: 'Abrir a pauta', url } }) };
  if (tipo === 'relatorio-chegou') return { fazer: 'Leia aqui mesmo e depois marque Feito.', explicar: 'Ler o relatório' };
  if (tipo === 'espera') {
    const nome = i.chave.slice(7, i.chave.lastIndexOf(':'));
    return {
      fazer: 'Copie o pedido, abra um terminal e cole lá. A sessão explica por que parou e espera o seu sim.', pasta: x.pasta,
      copiar: { rotulo: 'Copiar pedido', texto: `O vigia "${nome}" parou. Leia ${x.bilhete ? `${x.bilhete}/CONTINUAR.md` : 'o registro dele em ~/projetos/wifi/continua/estado.json'}, me diga em poucas linhas por que parou e o que falta, e espere o meu sim antes de retomar.` },
    };
  }
  if (tipo === 'pendencia') {
    const [, nome, vez] = i.chave.slice(10).match(/^(.*?)(?: \((\d+)\))?$/s)!;
    return {
      fazer: 'Copie o pedido, abra um terminal e cole lá.', pasta: x.pasta,
      copiar: { rotulo: 'Copiar pedido', texto: `Em ~/projetos/wifi/pendencias.md, ache a pendência "${nome}"${vez ? ` (a ${vez}ª com este título)` : ''}. Me diga em poucas linhas o que falta e espere o meu sim antes de resolver.` },
    };
  }
  return url ? { fazer: 'Abra o endereço do aviso.', ir: { rotulo: 'Abrir', url } } : { fazer: 'Clique em Explicar melhor.' };
}
