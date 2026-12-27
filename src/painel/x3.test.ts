// Cards x3 e Metricool: leitura das fichas do yt-pub-x3.
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import { coletarX3 } from './fontes/x3.js';
import { caminhosPadrao, type DepsPainel } from './tipos.js';

describe('fichas do x3', () => {
  it('agrupa por marca, respeita redes desligadas e não cai com ficha quebrada', () => {
    const home = mkdtempSync(join(tmpdir(), 'x3-')), pasta = join(home, 'projetos/yt-pub-x3/canais');
    mkdirSync(pasta, { recursive: true });
    const ficha = (arq: string, t: string) => writeFileSync(join(pasta, arq), t);
    ficha('lives10.yaml', "ativo: true\ndestino_nome: C\nyoutube: {ligado: true}\nrs: {ligado: false, marca: M, redes: [facebook], facebook: Pagina, instagram: fora}\n");
    ficha('lives2.yaml', "ativo: true\ndestino_nome: A\nyoutube: {ligado: true}\nrs: {ligado: true, marca: M, redes: [facebook], facebook: Pagina}\n");
    ficha('lives3.yaml', "ativo: true\ndestino_nome: B\nyoutube: {ligado: true}\nrs: {ligado: false, marca: '', redes: []}\n");
    ficha('lives4.yaml', 'a: [quebrado');
    ficha('lives5.yaml', 'ativo: true\nrs: {marca: 123, redes: 5}\n');
    ficha('lives6.yaml', '[]');
    ficha('lives7.yaml', 'ativo: "false"\nyoutube: {ligado: true}\n');
    ficha('lives8.yaml', 'ativo: true\nrs: {ligado: true, marca: M, redes: instagram}\n');
    ficha('_exemplo.yaml', 'ativo: false\n');
    const r = coletarX3({ caminhos: { ...caminhosPadrao(home), raizProjetos: join(home, 'projetos') } } as DepsPainel);
    expect(r.dados.canais.map((c) => c.live)).toEqual(['lives2', 'lives3', 'lives7', 'lives10']);
    expect(r.dados.canais[2]).toMatchObject({ live: 'lives7', youtube: false });
    expect(r.dados.canais[3]).toMatchObject({ redes_ligadas: false, facebook: 'Pagina', instagram: null });
    expect(r.dados.marcas).toHaveLength(1);
    expect(r.dados.marcas[0]!.facebook).toEqual([{ nome: 'Pagina', ligada: true }]);
    expect(r.dados.marcas[0]!.lives.map((l) => l.ligadas)).toEqual([true, false]);
    expect(r.ausentes).toEqual(['lives4.yaml', 'lives5.yaml', 'lives6.yaml', 'lives8.yaml']);
  });
});
