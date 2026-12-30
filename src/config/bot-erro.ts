// Em que bot chegam as mensagens de erro (Nei, 30/12/2026: "quero que todas as mensagens de erro que iam para o v3 vão para o v2").
// INEMA_ERRO_BOT no modelos.env, trocado no painel (exb, bloco Mensagens de erro) e relido a cada envio. Sem a chave = v3.
// Quem separa erro de pergunta e entrega é o wifi/scripts/aviso_relevante.py; aqui ficam só a leitura e os alertas do próprio v3.
import { execFile } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';

export const BOTS_ERRO = ['v2', 'v3'];
const MODELOS_ENV = join(homedir(), '.config/inema/modelos.env');
const AVISA = join(homedir(), 'projetos/wifi/scripts/avisa-v3.sh');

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
