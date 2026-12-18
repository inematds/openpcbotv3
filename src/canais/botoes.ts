// Botões de aprovação (inline keyboard) mandados por scripts de outros projetos
// pelo token do v3. Só ações desta lista rodam, só no chat de resposta do Nei,
// sem shell, com teto de tempo e trava contra toque duplo. (17/12/2026)
import { execFile } from 'node:child_process';
import { homedir } from 'node:os';
import { join } from 'node:path';

export interface AcaoBotao {
  re: RegExp;
  rotulo: string;
  comando: (m: RegExpMatchArray) => [string, string[]];
}

export const ACOES: AcaoBotao[] = [
  {
    // Expresso 2027: "exp:a:<ref>" = aprova.py <ref> (mural trem2026 + tópico do INEMA.VIP).
    re: /^exp:a:([0-9a-f]{8})$/,
    rotulo: 'Expresso 2027',
    comando: (m) => ['python3', [join(homedir(), 'projetos/output/retrospectiva-inema/scripts/aprova.py'), m[1] as string]],
  },
];

export function acharAcao(dado: string | undefined): { acao: AcaoBotao; m: RegExpMatchArray } | null {
  if (!dado) return null;
  for (const acao of ACOES) {
    const m = dado.match(acao.re);
    if (m) return { acao, m };
  }
  return null;
}

/** Botão só vale no chat de resposta explícito: lista vazia NÃO libera (ao contrário das mensagens). */
export function chatPodeBotao(chatId: string, responder: string[]): boolean {
  return responder.length > 0 && responder.includes(chatId);
}

export function resumoSaida(ok: boolean, stdout: string, stderr: string, erro: string): string {
  const t = (ok ? stdout : stderr || erro).trim();
  return t.split('\n').slice(-6).join('\n').slice(0, 1500) || (ok ? 'feito' : 'falhou sem mensagem');
}

type Teclado = { inline_keyboard: { text: string; callback_data?: string; url?: string }[][] };
export interface CtxBotao {
  chat?: { id: number | string } | undefined;
  callbackQuery: { data?: string; message?: { message_id: number; reply_markup?: Teclado } };
  answerCallbackQuery: (o?: { text?: string }) => Promise<unknown>;
  editMessageReplyMarkup: (o: { reply_markup: Teclado }) => Promise<unknown>;
  reply: (t: string, o?: Record<string, unknown>) => Promise<unknown>;
}

const TIMEOUT_MS = 6 * 60 * 1000;

export function criarTratadorBotoes(chatsResponder: string[], log: (m: string) => void) {
  const emCurso = new Set<string>();
  return async (ctx: CtxBotao): Promise<void> => {
    const dado = ctx.callbackQuery.data;
    const chatId = String(ctx.chat?.id ?? '');
    if (!chatPodeBotao(chatId, chatsResponder)) { await ctx.answerCallbackQuery({ text: 'Botão não autorizado neste chat.' }); return; }
    const achado = acharAcao(dado);
    if (!achado) { await ctx.answerCallbackQuery({ text: dado === 'rodando' ? 'Já está rodando.' : 'Botão desconhecido.' }); return; }
    const chave = dado as string;
    if (emCurso.has(chave)) { await ctx.answerCallbackQuery({ text: 'Já está rodando.' }); return; }
    emCurso.add(chave);
    await ctx.answerCallbackQuery({ text: 'Rodando…' }).catch(() => undefined);
    const original = ctx.callbackQuery.message?.reply_markup;
    const msgId = ctx.callbackQuery.message?.message_id;
    await ctx.editMessageReplyMarkup({ reply_markup: { inline_keyboard: [[{ text: '⏳ processando…', callback_data: 'rodando' }]] } }).catch(() => undefined);
    const [cmd, args] = achado.acao.comando(achado.m);
    log(`[botoes] ${chave} → ${cmd} ${args.join(' ')}`);
    execFile(cmd, args, { timeout: TIMEOUT_MS, maxBuffer: 1024 * 1024 }, (err, stdout, stderr) => {
      emCurso.delete(chave);
      const ok = !err;
      const texto = `${ok ? '✅' : '⚠️'} ${achado.acao.rotulo}: ${resumoSaida(ok, String(stdout), String(stderr), err?.message ?? '')}`;
      log(`[botoes] ${chave} ${ok ? 'ok' : 'falhou'}`);
      // Deu certo: tira o botão. Falhou: devolve o botão original para tentar de novo.
      const teclado: Teclado = ok ? { inline_keyboard: [] } : (original ?? { inline_keyboard: [] });
      void ctx.editMessageReplyMarkup({ reply_markup: teclado }).catch(() => undefined);
      void ctx.reply(texto, msgId ? { reply_parameters: { message_id: msgId } } : {}).catch((e: Error) => log(`[botoes] resposta falhou: ${e.message}`));
    });
  };
}
