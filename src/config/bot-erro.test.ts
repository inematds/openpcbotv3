import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

import { Bus } from '../bus/bus.js';
import { Alertas } from '../telemetria/alertas.js';
import { alertaPeloOutroBot } from './bot-erro.js';

const script = (corpo: string) => { const a = join(mkdtempSync(join(tmpdir(), 'avisa-')), 'a.sh'); writeFileSync(a, corpo); return a; };

describe('alertas do v3 no bot escolhido (30/12/2026)', () => {
  const monta = (outro: (t: string, v: () => void) => boolean) => {
    const bus = new Bus(), aqui: string[] = [];
    bus.on('mensagem.enviar', (m) => { aqui.push(m.texto); });
    return { aqui, al: new Alertas(bus, { canal: 'telegram', chatId: '1' }, () => {}, () => 1000, 1800, outro) };
  };

  it('alerta não pede resposta: todos saem pelo outro bot', () => {
    const fora: string[] = [];
    const { aqui, al } = monta((t) => { fora.push(t); return true; });
    al.disparar({ nivel: 'erro', chave: 'a', texto: 'caiu' });
    al.disparar({ nivel: 'aviso', chave: 'b', texto: 'quase' });
    al.disparar({ nivel: 'info', chave: 'c', texto: 'oi' });
    expect(fora).toEqual(['🔴 caiu', '🟡 quase', 'ℹ️ oi']);
    expect(aqui).toEqual([]);
  });

  it('escolha v3 = manda pelo v3; envio que falha volta ao v3', async () => {
    expect(alertaPeloOutroBot('x', () => {}, 'v3')).toBe(false);
    const espera = (corpo: string) => new Promise<string>((ok) => {
      const t = setTimeout(() => ok('entregue'), 1500);
      expect(alertaPeloOutroBot('x', () => { clearTimeout(t); ok('voltou'); }, 'v2', script(corpo))).toBe(true);
    });
    expect(await espera('echo "avisa-v3: HTTP 200 no v2 (erro), nº 1"')).toBe('entregue');
    expect(await espera('echo "avisa-v3: HTTP 500"')).toBe('voltou');
    expect(await espera('exit 1')).toBe('voltou');
  });
});
