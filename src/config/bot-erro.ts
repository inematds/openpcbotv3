// Em que bot do Telegram chega cada tipo de mensagem (Nei, 30/12/2026: erro no v2, "os vídeos prontos vão para o ytbot" e "só devem ir para o
// v3 algo que tem de ter minha resposta, ou que foi específico em algum lugar, ou eu pedi"). Chaves no modelos.env, trocadas no painel (exb,
// bloco Destino das mensagens) e relidas a cada envio. Sem a chave = v3. Quem separa pergunta, aviso e vídeo é o wifi/scripts/aviso_relevante.py;
// aqui ficam as escolhas e os alertas do próprio v3.
import { execFile } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';

export const DESTINOS: Record<string, { chave: string; nome: string; bots: string[]; nota: string }> = {
  AVISO: { chave: 'INEMA_ERRO_BOT', nome: 'Erros e avisos', bots: ['v2', 'v3'], nota: 'falha, alerta, relatório e novidade de todos os sistemas' },
  VIDEO: { chave: 'INEMA_ENTREGA_BOT', nome: 'Vídeos prontos', bots: ['ytbot', 'v2', 'v3'], nota: 'ytbot é o @inemaytbot. Vídeo que espera o seu sim fica no v3' },
};
const MODELOS_ENV = join(homedir(), '.config/inema/modelos.env');
const AVISA = join(homedir(), 'projetos/wifi/scripts/avisa-v3.sh');

export function destinosAtuais(env: Record<string, string>) {
  return Object.entries(DESTINOS).map(([id, d]) => {
    const v = env[d.chave] ?? '', gravado = d.bots.includes(v);
    return { id, nome: d.nome, nota: d.nota, bots: d.bots, atual: gravado ? v : 'v3', gravado };
  });
}

export function lerBotErro(arquivo = MODELOS_ENV): string {
  try { return readFileSync(arquivo, 'utf8').match(/^INEMA_ERRO_BOT=(.*)$/m)?.[1].trim() === 'v2' ? 'v2' : 'v3'; } catch { return 'v3'; }
}

/** Alerta do v3 pelo outro bot. Devolve false quando a escolha é o v3 (quem chamou manda como sempre); se o envio falhar, chama `volta`. */
export function alertaPeloOutroBot(texto: string, volta: () => void, bot = lerBotErro(), avisa = AVISA): boolean {
  if (bot !== 'v2') return false;
  execFile('bash', [avisa, texto], { timeout: 60_000, env: { ...process.env, AVISO_CLASSE: 'erro', AVISA_SEMPRE: '1' } }, (erro, saida) => {
    if (erro || !String(saida).includes('HTTP 200')) volta();
  });
  return true;
}
