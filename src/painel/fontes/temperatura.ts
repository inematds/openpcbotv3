// Temperatura do servidor (Nei, 26/12/2026: "um card para monitorar a temperatura dos servidores, atual e em linha").
// Agora = sensores do kernel, lidos na hora. Linha = CSV que o temperatura.timer grava a cada minuto
// (~/projetos/wifi/scripts/temperatura.sh). Guarda de calor = log do guarda-calor.sh. As VPS são máquinas virtuais, sem
// sensor. Só leitura e sem regra em alertas.ts: quem avisa no v3 é a própria guarda.
import { mkdirSync, readdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { hostname } from 'node:os';
import { dirname, join } from 'node:path';

import type { DepsPainel } from '../tipos.js';
import { lerFim, lerJson, lerTexto } from '../util.js';

/** Os mesmos limites do guarda-calor.sh: entra em 92, solta em 84, avisa em 97. */
export const QUENTE = 92, FRIO = 84, CRITICO = 97;
const JANELA_S = 86400, PASSO_S = 300, PARADO_S = 300;

export interface PontoTemp { t: number; c: number; gpu: number | null; zonas: number[] }
/** Uma parte com sensor próprio. O nome é o que o firmware/kernel dá (TSOC, TGPU, nvme…). */
export interface Parte { nome: string; c: number | null; pico: number | null; hist: [number, number][] }
export interface ConfigCalor { reduz_em: number; vagas_quente: number }
export interface DadosTemperatura {
  servidor: string;
  estado: 'ok' | 'aviso' | 'erro' | 'semdados';
  agora_c: number | null; gpu_c: number | null;
  limites: { quente: number; frio: number; critico: number };
  pico: { c: number; em: number } | null;
  /** Minutos medidos em 92 °C ou mais nas últimas 24 h. */
  min_quente: number;
  /** [epoch, máxima do trecho de 5 min] nas últimas 24 h. */
  hist: [number, number][];
  ultima_em: number | null;
  /** O registro por minuto parou (a leitura de agora continua valendo). */
  parado: boolean;
  guarda: { ativa: boolean | null; nivel: 0 | 1 | 2 | null; desde: number | null; pausas_24h: number };
  sem_sensor: string[];
  partes: Parte[];
  /** Menos renders acima de reduz_em (guarda-calor.sh lê o mesmo arquivo). teto = o que vale agora, ou null. */
  config: ConfigCalor; teto: number | null;
}

export function lerCsvTemp(texto: string, dia: string): PontoTemp[] {
  const out: PontoTemp[] = [];
  for (const l of texto.split('\n')) {
    const c = l.split(',');
    if (!/^\d\d:\d\d:\d\d$/.test(c[0])) continue;
    const t = Math.round(Date.parse(`${dia}T${c[0]}`) / 1000), max = Number(c[1]), g = Number(c[3]);
    if (Number.isFinite(t) && max > 0) out.push({ t, c: max, gpu: g > 0 ? g : null, zonas: (c[2] ?? '').split(' ').filter(Boolean).map(Number) });
  }
  return out;
}

/** Máxima de cada 5 min: a média esconderia os picos. */
export function agrupar(p: PontoTemp[]): [number, number][] {
  const m = new Map<number, number>();
  for (const x of p) { const k = Math.floor(x.t / PASSO_S) * PASSO_S; m.set(k, Math.max(m.get(k) ?? 0, x.c)); }
  return [...m].sort((a, b) => a[0] - b[0]);
}

export function lerGuarda(texto: string, agora: number): Omit<DadosTemperatura['guarda'], 'ativa'> {
  let nivel: 0 | 1 | 2 | null = null, desde: number | null = null, pausas = 0;
  for (const l of texto.split('\n')) {
    const m = /^(\d{4}-\d\d-\d\d) (\d\d:\d\d:\d\d) (.*)$/.exec(l);
    if (!m) continue;
    const t = Math.round(Date.parse(`${m[1]}T${m[2]}`) / 1000), n = /°C: nível ([12])\b/.exec(m[3]);
    if (n) { if (n[1] === '1') { desde = t; if (agora - t < JANELA_S) pausas++; } nivel = n[1] === '1' ? 1 : 2; }
    else if (/solto|guarda no ar/.test(m[3])) { nivel = 0; desde = null; }
  }
  return { nivel, desde, pausas_24h: pausas };
}

function lerSensores(pasta: string): number | null {
  let max = 0;
  try {
    for (const z of readdirSync(pasta)) {
      if (!z.startsWith('thermal_zone')) continue;
      try { max = Math.max(max, Number(readFileSync(join(pasta, z, 'temp'), 'utf8')) || 0); } catch { /* zona sem leitura */ }
    }
  } catch { /* sem sensores */ }
  return max > 0 ? Math.floor(max / 1000) : null;
}

const inteiro = (v: unknown, padrao: number, min: number, max: number) => (typeof v === 'number' && Number.isInteger(v) && v >= min && v <= max ? v : padrao);

export function lerConfigCalor(arq: string): ConfigCalor {
  const j = lerJson<Partial<ConfigCalor>>(arq);
  return { reduz_em: inteiro(j?.reduz_em, QUENTE, 70, CRITICO), vagas_quente: inteiro(j?.vagas_quente, 1, 1, 4) };
}

/** POST /api/calor {campo, valor}: a única escrita do card. */
export function mudarCalor(d: DepsPainel, authorization: string | undefined, bruto: string, porSessao = false): { status: number; corpo: Record<string, unknown> } {
  if (!porSessao) {
    if (!d.token) return { status: 403, corpo: { erro: 'defina o token para mudar o limite' } };
    if (authorization !== `Bearer ${d.token}`) return { status: 401, corpo: { erro: 'token Bearer obrigatório' } };
  }
  let b: { campo?: unknown; valor?: unknown };
  try { b = JSON.parse(bruto || '{}') as typeof b; } catch { return { status: 400, corpo: { erro: 'JSON inválido' } }; }
  const faixa = b.campo === 'reduz_em' ? [70, CRITICO] : b.campo === 'vagas_quente' ? [1, 4] : null;
  if (!faixa) return { status: 400, corpo: { erro: 'campo desconhecido' } };
  if (typeof b.valor !== 'number' || !Number.isInteger(b.valor) || b.valor < faixa[0] || b.valor > faixa[1]) return { status: 400, corpo: { erro: `valor de ${faixa[0]} a ${faixa[1]}` } };
  const arq = d.caminhos.calorConfig, novo = { ...lerConfigCalor(arq), [b.campo as string]: b.valor };
  mkdirSync(dirname(arq), { recursive: true });
  writeFileSync(`${arq}.tmp`, JSON.stringify(novo) + '\n');
  renameSync(`${arq}.tmp`, arq);
  d.cache.apagar('painel');
  return { status: 200, corpo: { ok: true, ...novo } };
}

const ler1 = (p: string) => (lerTexto(p) ?? '').trim();
const graus = (p: string) => { const v = Number(ler1(p)); return v > 0 ? Math.floor(v / 1000) : null; };
const listar = (p: string) => { try { return readdirSync(p).sort((a, b) => a.localeCompare(b, 'en', { numeric: true })); } catch { return []; } };

/** Zonas térmicas (com histórico do CSV, na mesma ordem), GPU e os outros sensores do hwmon (só agora). */
function lerPartes(sensores: string, hwmon: string, pontos: PontoTemp[], gpu: number | null): Parte[] {
  const parte = (nome: string, c: number | null, serie: [number, number][]): Parte => {
    const todos = serie.length ? serie.map((x) => x[1]).concat(c ?? []) : [];   // sem registro não há pico
    return { nome, c, pico: todos.length ? Math.max(...todos) : null, hist: agrupar(serie.map(([t, v]) => ({ t, c: v, gpu: null, zonas: [] }))) };
  };
  const out = listar(sensores).filter((z) => z.startsWith('thermal_zone')).map((z, i) =>
    parte(ler1(join(sensores, z, 'device', 'path')).split('.').pop() || z, graus(join(sensores, z, 'temp')),
      pontos.filter((p) => p.zonas[i] > 0).map((p) => [p.t, p.zonas[i]])));
  const serieGpu = pontos.filter((p) => p.gpu != null).map((p) => [p.t, p.gpu!] as [number, number]);
  if (gpu != null || serieGpu.length) out.push(parte('GPU', gpu, serieGpu));
  // Um por canal: o mesmo nome pode ter vários sensores (nvme) ou vários aparelhos (mlx5).
  const outros: { nome: string; c: number }[] = [], vistos = new Map<string, number>();
  for (const h of listar(hwmon)) {
    const nome = ler1(join(hwmon, h, 'name'));
    if (!nome || nome.startsWith('acpitz')) continue;   // já estão nas zonas
    for (const a of listar(join(hwmon, h)).filter((x) => /^temp\d+_input$/.test(x))) {
      const c = graus(join(hwmon, h, a));
      if (c == null) continue;
      const base = `${nome} ${ler1(join(hwmon, h, a.replace('_input', '_label'))) || a.replace('_input', '')}`;
      const n = (vistos.get(base) ?? 0) + 1;
      vistos.set(base, n);
      outros.push({ nome: n > 1 ? `${base} (${n})` : base, c });
    }
  }
  return out.concat(outros.map((o) => parte(o.nome, o.c, [])));
}

const dataLocal = (s: number) => { const d = new Date(s * 1000), z = (n: number) => String(n).padStart(2, '0'); return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}`; };

export async function coletarTemperatura(d: DepsPainel): Promise<{ dados: DadosTemperatura; ausentes: string[] }> {
  const agora = d.agora(), ausentes: string[] = [], pasta = d.caminhos.temperaturas;
  const { pontos, guarda } = await d.cache.obter('temperatura', 30_000, async () => {
    const dias = [...new Set([dataLocal(agora - JANELA_S), dataLocal(agora)])];
    const pontos = dias.flatMap((dia) => lerCsvTemp(lerTexto(join(pasta, `${dia}.csv`)) ?? '', dia)).filter((p) => p.t > agora - JANELA_S && p.t <= agora + 60);
    const log = lerFim(join(pasta, 'guarda.log'), 200_000);
    const r = await d.exec('systemctl', ['--user', 'is-active', 'guarda-calor.service'], 5000);
    const s = r.stdout.trim();
    return { pontos, guarda: { ativa: s ? s === 'active' : null, ...lerGuarda(log ?? '', agora) } };
  });
  if (!pontos.length) ausentes.push('registro de temperatura');
  const ult = pontos.at(-1) ?? null, parado = !ult || agora - ult.t > PARADO_S;
  const agora_c = lerSensores(d.caminhos.sensores) ?? (parado ? null : ult!.c);
  const pico = pontos.reduce<PontoTemp | null>((a, p) => (!a || p.c >= a.c ? p : a), null);
  const vps = lerJson<{ vps?: { id?: string }[] }>(d.caminhos.vpsInventario)?.vps ?? [];
  const teto = lerJson<{ teto?: number; ate?: number }>(d.caminhos.calorEstado);
  return {
    dados: {
      partes: lerPartes(d.caminhos.sensores, d.caminhos.hwmon, pontos, parado ? null : ult!.gpu),
      config: lerConfigCalor(d.caminhos.calorConfig), teto: teto?.ate && teto.ate > agora ? teto.teto ?? null : null,
      servidor: hostname(), agora_c, gpu_c: parado ? null : ult!.gpu, limites: { quente: QUENTE, frio: FRIO, critico: CRITICO },
      estado: agora_c == null ? 'semdados' : agora_c >= CRITICO ? 'erro' : agora_c >= QUENTE ? 'aviso' : 'ok',
      pico: pico && { c: pico.c, em: pico.t }, min_quente: pontos.filter((p) => p.c >= QUENTE).length,
      hist: agrupar(pontos), ultima_em: ult?.t ?? null, parado,
      // Guarda fora do ar solta tudo ao sair: o nível do log não vale mais.
      guarda: guarda.ativa === false ? { ...guarda, nivel: null, desde: null } : guarda,
      sem_sensor: vps.map((v) => String(v.id ?? '').toUpperCase()).filter(Boolean),
    },
    ausentes,
  };
}
