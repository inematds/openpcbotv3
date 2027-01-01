import { mkdirSync, mkdtempSync, utimesSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { expect, it } from 'vitest';

import { lerLigacoes } from './fontes/metricool-ligacoes.js';
import type { MarcaX3 } from './fontes/x3.js';
import { caminhosPadrao, type DepsPainel } from './tipos.js';

it('conta as redes ligadas, diz o que o x3 não usa e o que falta, e não inventa zero', () => {
  const home = mkdtempSync(join(tmpdir(), 'lig-')), pasta = join(home, 'projetos/verdade-das-redes/dados/metricool'), arq = join(pasta, 'marcas.json');
  const agora = 1_800_000_000;
  const d = { caminhos: { ...caminhosPadrao(home), raizProjetos: join(home, 'projetos') }, agora: () => agora } as DepsPainel;
  const c = [{ nome: 'x', ligada: true }], marcas: MarcaX3[] = [{ marca: 'A', lives: [], tiktok: c, instagram: c, facebook: [] }];
  expect(lerLigacoes(d, marcas)).toBeNull();
  mkdirSync(pasta, { recursive: true });
  const grava = (j: unknown, idade = 3600) => { writeFileSync(arq, JSON.stringify(j)); utimesSync(arq, agora - idade, agora - idade); };
  grava({ ok: true, marcas: [{ label: 'A', redes: ['instagram', 'linkedin'] }, { label: 'B', redes: ['instagram'] }] });
  expect(lerLigacoes(d, marcas)).toEqual({
    total: 3, lido_em: agora - 3600, fresca: true, por_rede: [{ rede: 'Instagram', n: 2 }, { rede: 'LinkedIn', n: 1 }],
    marcas: [{ marca: 'A', n: 2, sem_uso: ['LinkedIn'], faltam: ['TikTok'] }, { marca: 'B', n: 1, sem_uso: ['Instagram'], faltam: [] }],
  });
  grava({ ok: true, marcas: [{ label: 'A', redes: [] }] }, 40 * 3600);
  expect(lerLigacoes(d, marcas)).toMatchObject({ total: 0, fresca: false });
  for (const ruim of [{ ok: false, erro: 'login' }, { ok: true, marcas: [] }, { ok: true, marcas: [{ label: 'A', redes: 'x' }] }]) { grava(ruim); expect(lerLigacoes(d, marcas)).toBeNull(); }
});
