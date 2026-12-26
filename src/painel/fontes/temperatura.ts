// Temperatura do servidor (Nei, 26/12/2026: "um card para monitorar a temperatura dos servidores, atual e em linha").
// Agora = sensores do kernel, lidos na hora. Linha = CSV que o temperatura.timer grava a cada minuto
// (~/projetos/wifi/scripts/temperatura.sh). Guarda de calor = log do guarda-calor.sh. As VPS são máquinas virtuais, sem
// sensor. Só leitura e sem regra em alertas.ts: quem avisa no v3 é a própria guarda.
import { readdirSync, readFileSync } from 'node:fs';
import { hostname } from 'node:os';
import { join } from 'node:path';

import type { DepsPainel } from '../tipos.js';
import { lerFim, lerJson, lerTexto } from '../util.js';

/** Os mesmos limites do guarda-calor.sh: entra em 92, solta em 84, avisa em 97. */
export const QUENTE = 92, FRIO = 84, CRITICO = 97;
const JANELA_S = 86400, PASSO_S = 300, PARADO_S = 300;

export interface PontoTemp { t: number; c: number; gpu: number | null }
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
}

export function lerCsvTemp(texto: string, dia: string): PontoTemp[] {
  const out: PontoTemp[] = [];
  for (const l of texto.split('\n')) {
    const c = l.split(',');
    if (!/^\d\d:\d\d:\d\d$/.test(c[0])) continue;
    const t = Math.round(Date.parse(`${dia}T${c[0]}`) / 1000), max = Number(c[1]), g = Number(c[3]);
    if (Number.isFinite(t) && max > 0) out.push({ t, c: max, gpu: g > 0 ? g : null });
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
  return {
    dados: {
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
