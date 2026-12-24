import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

import { lerGasto } from './fontes/gasto.js';
import { JS_AJUDA } from './tela/script-base.js';
import { JS_GRUPOS } from './tela/script-grupos.js';

const AGORA = 1_798_200_000;
const j = (total: number, usd = 0) => ({ chamadas: 1, novo: 0, cache: total, saida: 0, usd, total });
const grava = (o: unknown) => { const f = join(mkdtempSync(join(tmpdir(), 'gasto-')), 'g.json'); writeFileSync(f, JSON.stringify(o)); return f; };
const BASE = { atualizado: AGORA - 3600, erros: ['vps1: <b>fora'], vps: [{ id: 'vps6', d30: j(2e6) }], dias: [{ dia: '2026-12-23', claude: 1.378e9, codex: 296e6 }],
  contas: [{ servico: 'claude', conta: 'inematds', ontem: j(1.355e9), d30: j(14.78e9, 11937) }, { servico: 'claude', conta: 'nei', ontem: j(23e6), d30: j(16.88e9, 11203) }, { servico: 'codex', conta: 'inematec' }] };

describe('tokens por conta (gasto-tokens)', () => {
  it('lê o arquivo; ausente = null; mais de 30 h = parado', () => {
    expect(lerGasto('/nao/existe.json', AGORA)).toBeNull();
    expect(lerGasto(undefined, AGORA)).toBeNull();
    expect(lerGasto(grava(BASE), AGORA)?.parado).toBe(false);
    expect(lerGasto(grava({ ...BASE, atualizado: AGORA - 31 * 3600 }), AGORA)?.parado).toBe(true);
  });
  it('o quadro soma as contas, aguenta janela vazia e escapa HTML', () => {
    const G = new Function(`${JS_AJUDA}\nvar NOMES={};function tok(){return'x'}\n${JS_GRUPOS}\nreturn G;`)() as Record<string, { tile: (d: unknown, g: unknown) => { corpo: string }; detalhe: (d: unknown, g: unknown) => string }>;
    const d = { claude: { limites: [] }, codex: null, contas: [{ servico: 'Claude', conta: 'nei', limites: [], idade_s: 1 }], tokens: lerGasto(grava(BASE), AGORA) };
    expect(G.creditos.tile(d, {}).corpo).toContain('1,38 bi');
    expect(G.creditos.tile(d, {}).corpo).toContain('31,66 bi');
    const det = G.creditos.detalhe(d, {});
    expect(det).toContain('11.937');
    expect(det).not.toContain('<b>fora');
    expect(G.creditos.tile({ ...d, tokens: null }, {}).corpo).not.toContain('Tokens ·');
  });
});
