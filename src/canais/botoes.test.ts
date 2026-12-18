import { describe, expect, it, vi } from 'vitest';

const chamadas: { cmd: string; args: string[] }[] = [];
let resultado: { err: Error | null; out: string; errOut: string } = { err: null, out: 'a03db8bf: publicado', errOut: '' };
vi.mock('node:child_process', () => ({
  execFile: (cmd: string, args: string[], _o: unknown, cb: (e: Error | null, out: string, err: string) => void) => {
    chamadas.push({ cmd, args });
    setTimeout(() => cb(resultado.err, resultado.out, resultado.errOut), 5);
  },
}));

const { acharAcao, chatPodeBotao, criarTratadorBotoes } = await import('./botoes.js');

function ctxFalso(data: string, chat = '42') {
  const ctx = {
    chat: { id: chat },
    callbackQuery: { data, message: { message_id: 7, reply_markup: { inline_keyboard: [[{ text: 'Aprovar', callback_data: data }]] } } },
    respostas: [] as (string | undefined)[], teclados: [] as unknown[], replies: [] as string[],
    answerCallbackQuery: async (o?: { text?: string }) => { ctx.respostas.push(o?.text); },
    editMessageReplyMarkup: async (o: { reply_markup: unknown }) => { ctx.teclados.push(o.reply_markup); },
    reply: async (t: string) => { ctx.replies.push(t); },
  };
  return ctx;
}
const espera = () => new Promise((r) => setTimeout(r, 30));

describe('botões', () => {
  it('só aceita o formato exato', () => {
    expect(acharAcao('exp:a:a03db8bf')).not.toBeNull();
    for (const d of ['exp:a:A03DB8BF', 'exp:a:a03db8bf;rm', 'exp:r:a03db8bf', 'exp:a:123', undefined]) expect(acharAcao(d)).toBeNull();
  });
  it('lista de chats vazia não libera botão', () => {
    expect(chatPodeBotao('42', [])).toBe(false);
    expect(chatPodeBotao('42', ['42'])).toBe(true);
  });
  it('outro chat é recusado sem rodar nada', async () => {
    chamadas.length = 0;
    const c = ctxFalso('exp:a:a03db8bf', '99');
    await criarTratadorBotoes(['42'], () => undefined)(c);
    expect(chamadas).toHaveLength(0);
    expect(c.respostas[0]).toMatch(/não autorizado/);
  });
  it('roda sem shell, trava toque duplo e tira o botão quando dá certo', async () => {
    chamadas.length = 0; resultado = { err: null, out: 'a03db8bf: publicado https://t.me/c/1/2', errOut: '' };
    const t = criarTratadorBotoes(['42'], () => undefined);
    const c1 = ctxFalso('exp:a:a03db8bf'), c2 = ctxFalso('exp:a:a03db8bf');
    await t(c1); await t(c2);
    expect(chamadas).toHaveLength(1);
    expect(chamadas[0]?.args.at(-1)).toBe('a03db8bf');
    expect(c2.respostas[0]).toMatch(/Já está rodando/);
    await espera();
    expect(c1.replies[0]).toMatch(/✅ .*publicado/);
    expect(c1.teclados.at(-1)).toEqual({ inline_keyboard: [] });
  });
  it('falha devolve o botão e mostra o motivo', async () => {
    resultado = { err: new Error('exit 1'), out: '', errOut: 'fora da janela do Telegram' };
    const c = ctxFalso('exp:a:c20e2689');
    await criarTratadorBotoes(['42'], () => undefined)(c);
    await espera();
    expect(c.replies[0]).toMatch(/⚠️ .*fora da janela/);
    expect(c.teclados.at(-1)).toEqual(c.callbackQuery.message.reply_markup);
  });
});
