import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

import { AUSENCIA_S, marcarOcorrencias } from './ocorrencias.js';
import { pastasCodex } from './tipos.js';

describe('ocorrências (Feito volta só quando o erro surge de novo)', () => {
  const arq = () => join(mkdtempSync(join(tmpdir(), 'ocorr-')), 'o.json');
  const ok = () => true;

  it('item presente mantém o desde; some e volta depois da ausência = desde novo', () => {
    const f = arq();
    const k = [{ chave: 'servico:x', grupo: 'v3' }];
    expect(marcarOcorrencias(f, k, ok, 1000).get('servico:x')).toBe(1000);
    expect(marcarOcorrencias(f, k, ok, 1500).get('servico:x')).toBe(1000);
    marcarOcorrencias(f, [], ok, 1500 + AUSENCIA_S);           // leitura sem o item, ausente há 15 min
    expect(marcarOcorrencias(f, k, ok, 1600 + AUSENCIA_S).get('servico:x')).toBe(1600 + AUSENCIA_S);
  });

  it('ausência curta ou grupo sem leitura não encerra a ocorrência', () => {
    const f = arq();
    const k = [{ chave: 'disco:raiz', grupo: 'maquina' }];
    marcarOcorrencias(f, k, ok, 1000);
    marcarOcorrencias(f, [], ok, 1100);                         // 100 s fora: ainda é a mesma
    expect(marcarOcorrencias(f, k, ok, 1200).get('disco:raiz')).toBe(1000);
    marcarOcorrencias(f, [], () => false, 1200 + 3 * AUSENCIA_S); // grupo caiu: não conta como resolvido
    expect(marcarOcorrencias(f, k, ok, 1300 + 3 * AUSENCIA_S).get('disco:raiz')).toBe(1000);
  });

  it('acha toda pasta ~/.codex* com login (o inematec em ~/.codex-tec)', () => {
    const h = mkdtempSync(join(tmpdir(), 'home-'));
    for (const n of ['.codex', '.codex-2', '.codex-tec', '.codex-sem-login']) mkdirSync(join(h, n));
    for (const n of ['.codex', '.codex-2', '.codex-tec']) writeFileSync(join(h, n, 'auth.json'), '{}');
    expect(pastasCodex(h).map((p) => p.split('/').pop())).toEqual(['.codex', '.codex-2', '.codex-tec']);
  });
});
