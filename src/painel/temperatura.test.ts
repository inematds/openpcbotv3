// Card Temperatura: leitura do CSV por minuto, do log da guarda e desenho nas duas telas.
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import { agrupar, coletarTemperatura, lerCsvTemp, lerGuarda, mudarCalor } from './fontes/temperatura.js';
import { JARVIS_TEMP_JS } from './tela/jarvis-temp.js';
import { caminhosPadrao, type DepsPainel } from './tipos.js';
import { Cache } from './util.js';

const em = (s: string) => Math.round(Date.parse(s) / 1000), AGORA = em('2026-12-26T01:40:00');
const CAB = 'hora,max_c,zonas_c,gpu_c,gpu_w,load1,mem_livre_gb,maior_cpu\n';
function deps(zonas: number[], csv: Record<string, string>, guarda = '', ativa = 'active'): DepsPainel {
  const h = mkdtempSync(join(tmpdir(), 'temp-')), c = caminhosPadrao(h, h);
  c.hwmon = join(h, 'hw'); c.sensores = join(h, 'sens'); mkdirSync(c.sensores); mkdirSync(c.temperaturas, { recursive: true });
  zonas.forEach((z, i) => { mkdirSync(join(c.sensores, `thermal_zone${i}`)); writeFileSync(join(c.sensores, `thermal_zone${i}`, 'temp'), `${z}\n`); });
  for (const [d, t] of Object.entries(csv)) writeFileSync(join(c.temperaturas, `${d}.csv`), CAB + t);
  if (guarda) writeFileSync(join(c.temperaturas, 'guarda.log'), guarda);
  return { caminhos: c, cache: new Cache(), agora: () => AGORA, exec: async () => ({ ok: true, stdout: ativa + '\n', stderr: '', codigo: 0 }) } as unknown as DepsPainel;
}

describe('temperatura', () => {
  it('lê o CSV, ignora linha quebrada e guarda a máxima de cada 5 min', () => {
    const p = lerCsvTemp(CAB + '01:35:01,90,90 80,70,20\nlixo\n01:36:01,94,94 80,,\n01:40:00,80,80,60,9\n01:4', '2026-12-26');
    expect(p.map((x) => [x.c, x.gpu])).toEqual([[90, 70], [94, null], [80, 60]]);
    expect(agrupar(p)).toEqual([[em('2026-12-26T01:35:00'), 94], [AGORA, 80]]);
  });
  it('guarda: nível, início da pausa e pausas só das últimas 24 h', () => {
    const base = '2026-12-24 10:00:00 93 °C: nível 1 · x\n2026-12-26 01:00:00 81 °C: solto depois de 90 s\n';
    expect(lerGuarda(base, AGORA)).toEqual({ nivel: 0, desde: null, pausas_24h: 0 });
    expect(lerGuarda(base + '2026-12-26 01:34:34 93 °C: nível 1 · y\n2026-12-26 01:38:04 93 °C: nível 2 · y\n2026-12-26 01:39:00 aviso: os renders estão pausados', AGORA)).toEqual({ nivel: 2, desde: em('2026-12-26T01:34:34'), pausas_24h: 1 });
  });
  it('junta ontem e hoje, corta o que passou de 24 h e usa o sensor de agora', async () => {
    const d = deps([61000, 93500], { '2026-12-25': '01:00:00,99,99,80,9\n23:00:00,95,95,80,9\n', '2026-12-26': '01:39:30,88,88,71,9\n' });
    const r = (await coletarTemperatura(d)).dados;
    expect(r).toMatchObject({ agora_c: 93, gpu_c: 71, estado: 'aviso', parado: false, min_quente: 1, pico: { c: 95, em: em('2026-12-25T23:00:00') } });
    expect(r.hist.length).toBe(2);
  });
  it('registro parado, sem sensor e guarda fora do ar não inventam valor', async () => {
    const r = await coletarTemperatura(deps([], { '2026-12-26': '01:00:00,88,88,71,9\n' }, '2026-12-26 01:00:00 93 °C: nível 1 · y\n', 'inactive'));
    expect(r.dados).toMatchObject({ agora_c: null, gpu_c: null, estado: 'semdados', parado: true, guarda: { ativa: false, nivel: null } });
    expect((await coletarTemperatura(deps([], {}))).ausentes).toContain('registro de temperatura');
  });
  it('cada zona tem nome, valor, pico e história própria', async () => {
    const d = deps([61000, 93500], { '2026-12-26': '01:39:30,88,70 88,71,9\n' });
    mkdirSync(join(d.caminhos.sensores, 'thermal_zone1', 'device')); writeFileSync(join(d.caminhos.sensores, 'thermal_zone1', 'device', 'path'), '\\_TZ_.TGPU\n');
    const p = (await coletarTemperatura(d)).dados.partes;
    expect(p[0]).toMatchObject({ nome: 'thermal_zone0', c: 61, pico: 70 });
    expect(p[1]).toMatchObject({ nome: 'TGPU', c: 93, pico: 93 });
    expect(p.at(-1)).toMatchObject({ nome: 'GPU', c: 71 });
  });
  it('limite do painel: grava, recusa fora da faixa e exige token', () => {
    const d = { ...deps([], {}), token: 't' };
    expect(mudarCalor(d, undefined, '{}').status).toBe(401);
    expect(mudarCalor(d, 'Bearer t', '{"campo":"reduz_em","valor":10}').status).toBe(400);
    expect(mudarCalor(d, 'Bearer t', '{"campo":"reduz_em","valor":85}').corpo).toMatchObject({ reduz_em: 85, vagas_quente: 1 });
    expect(mudarCalor(d, undefined, '{"campo":"vagas_quente","valor":2}', true).corpo).toMatchObject({ reduz_em: 85, vagas_quente: 2 });
  });
  it('Jarvis: desenha a linha, interrompe no buraco e aguenta fonte vazia', () => {
    const f = new Function('DADOS', `var D={},LS={},NOMES={},GLIFO={},EXPLICA={},FRASE={},DET={};function n(v){return String(v)}function hm(){return'01:00'}function quando(){return'x'}function esc(s){return String(s)}function lnt(a,b){return a+b}function bloco(a,b){return a+b}function dg(){return DADOS}function anel(p,r,g,c){return r+c}function alertasAbertos(){return[{grupo:'maquina',chave:'disco:raiz',nivel:'erro'}]}function numero(){return['','']}function graficos(){return'RESTO'}\n${JARVIS_TEMP_JS}\nreturn{i:icMaquina,m:function(){return[tpCurta(),tpAnel(),tpBloco()]},l:tpLinha,g:graficos,n:numero,f:FRASE,d:DET}`);
    const t = Math.floor(Date.now() / 1000), d = { agora_c: 93, estado: 'aviso', limites: { quente: 92 }, pico: { c: 95, em: t }, hist: [[t - 9000, 80], [t - 8700, 90], [t - 600, 93], [t - 300, 91]], guarda: { ativa: true, nivel: 1, desde: t, pausas_24h: 3 }, sem_sensor: ['VPS1', 'VPS7'], min_quente: 60 };
    const c = f(d); const path = /<path d="([^"]+)"/.exec(c.l(d, true))![1];
    expect(path.match(/M/g)?.length).toBe(2); expect(path).not.toContain('NaN');
    expect(c.g()).toContain('93 °C'); expect(c.g()).toContain('RESTO'); expect(c.n('temperatura')[0]).toBe('93 °C');
    expect(c.f.temperatura(d)).toContain('renders segurados'); expect(c.d.temperatura(d)).toContain('VPS1 a VPS7');
    expect(c.m()[0]).toBe(' · 93 °C'); expect(c.m()[1]).toBe('temperatura93 °C'); expect(c.m()[2]).toContain('agora93 °C');
    const ic = f({ ...d, memoria: { disponivel_gb: 96, total_gb: 119 }, disco: { usado_pct: 93, livre_gb: 280 } }).i({}) as string;
    expect([...ic.matchAll(/class="ic (\w+)"/g)].map((x) => x[1])).toEqual(['ok', 'erro', 'aviso']); expect(ic).toContain('93%');
    expect(f(null).i({}).match(/semdados/g)).toHaveLength(3);
    expect(f(null).m()).toEqual(['', '', '']); expect(f(null).g()).toBe('RESTO');
    expect(c.l({ hist: [] }, true)).toContain('sem registro');
  });
});
