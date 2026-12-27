// Central, "Esperando você" (Nei, 27/12/2026): cada item diz o que fazer e para onde ir.
export interface AcaoEsperando { fazer: string; aba?: string; mosaico?: true; url?: string }

export function acaoDe(i: { chave: string; tipo: string; texto: string }): AcaoEsperando {
  const [tipo] = i.chave.split(':');
  const url = i.texto.match(/https?:\/\/[^\s)]+/)?.[0];
  if (tipo === 'pergunta') return { fazer: `Abra o terminal do projeto ${i.texto.split(' pergunta:')[0]} e responda à pergunta.`, mosaico: true };
  if (tipo === 'ok') return { fazer: 'Responda no inemaccbot (Telegram) com o seu OK, ou diga o que mudar.' };
  if (tipo === 'radar') return i.chave === 'radar:esperando' ? { fazer: 'No bot v3 (Telegram), responda "faz N" com o número da pauta.' } : { fazer: 'Veja o erro do radar em Produção.', aba: 'producao' };
  if (tipo === 'radar-pauta') return { fazer: 'Peça no bot v3 para refazer a pauta, ou abra um terminal para ver o erro.', mosaico: true };
  if (tipo === 'zelador-pauta') return { fazer: 'Abra a pauta e decida cada proposta.', ...(url && { url }) };
  if (tipo === 'relatorio-chegou') return { fazer: 'Leia o relatório e marque Feito no Jarvis.', url: url ?? '/jarvis' };
  if (tipo === 'job-falhou') return { fazer: 'No bot que rodou o trabalho (Telegram), peça o motivo ou mande de novo.' };
  if (tipo === 'rodada-falhou' || tipo === 'rodada-presa') return { fazer: 'Veja a rodada em Produção.', aba: 'producao' };
  if (tipo === 'espera') return { fazer: 'Veja o trabalho em O que está rodando; se falhou, abra um terminal no projeto e peça para retomar.', aba: 'rodando' };
  if (tipo === 'terminal-interrompido') return { fazer: 'No Mosaico, use "Recuperar o que caiu".', mosaico: true };
  if (tipo === 'manual') return { fazer: 'Resolva e dê baixa em Avisos com prazo.', aba: 'avisos' };
  if (tipo === 'pendencia') return { fazer: 'Quando quiser resolver, abra um terminal no wifi e peça: resolva esta pendência.', mosaico: true };
  return url ? { fazer: 'Abra o endereço do aviso.', url } : { fazer: 'Veja os detalhes no Jarvis.', url: '/jarvis' };
}
