// EngineBridge e mapa de motores (Nei, 30/11 e 01/12/2026).
// EngineBridge: pools (suspensas/bloqueadas), conta ativa do Claude e do Codex, níveis de modelo
// (SUPER/TOPO/EXECUTOR/MENOR do modelos.env) e as execuções das últimas 24 h (ia-execucoes.jsonl).
// Motores: cada projeto que chama o motor de IA, com o nível de autonomia (AL) que o Nei define
// em ~/.config/inema/motores-nivel.json, e a QUARENTENA: o modelo ou o motor de uma etapa mudou e
// ainda não teve QUARENTENA_LIMPAS execuções limpas seguidas, nem o OK do Nei (Nei, 01/12: "sai com ok ou após 10 limpas").
// O OK fica em ~/.config/inema/motores-quarentena-ok.json ({"projeto" ou "projeto/etapa": data do OK}), gravado pelo
// comando motor-ok do hub; vale para trocas até a data do OK. A quarentena não muda o nível, só põe tarja.
import { statSync } from 'node:fs';
import { join, relative } from 'node:path';

import { abrirSomenteLeitura } from './bots.js';
import type { DepsPainel } from '../tipos.js';
import { lerFim, lerJson, lerTexto } from '../util.js';

export const QUARENTENA_LIMPAS = 10;
// Janela longa: etapa semanal leva 10 semanas para somar 10 limpas; a troca não pode sair da janela antes.
const DIAS_MOTORES = 90;

interface Exec { data: string; t: number; etapa: string; motor: string; modelo: string; esforco: string; status: string; erro?: string; projeto: string }

function lerEnv(txt: string | null): Record<string, string> {
  const o: Record<string, string> = {};
  for (const l of (txt ?? '').split('\n')) { const m = l.match(/^\s*([A-Z0-9_]+)=(.*)$/); if (m) o[m[1]] = m[2].trim().replace(/^["']|["']$/g, ''); }
  return o;
}

/** Projeto do motor: primeira pasta abaixo de ~/projetos (output/<x> fica como avulso). */
function projetoDe(raiz: string, arq: string): string {
  const p = relative(raiz, arq).split('/');
  return p[0] === 'output' ? 'avulso (output)' : p[0];
}

async function lerExecucoes(d: DepsPainel, dias: number): Promise<Exec[]> {
  const raiz = d.caminhos.raizProjetos;
  const r = await d.exec('find', [raiz, '-maxdepth', '4', '-name', 'ia-execucoes.jsonl', '-mtime', `-${dias + 1}`, '-not', '-path', '*/node_modules/*'], 10_000);
  const desde = d.agora() - dias * 86400, out: Exec[] = [];
  for (const arq of r.stdout.split('\n').filter(Boolean).slice(0, 2000)) {
    const txt = lerFim(arq, 256 * 1024) ?? '';
    for (const l of txt.split('\n')) {
      if (!l.startsWith('{')) continue;
      try {
        const j = JSON.parse(l) as Record<string, unknown>;
        const t = Date.parse(String(j.data ?? '')) / 1000;
        if (!Number.isFinite(t) || t < desde) continue;
        out.push({ data: String(j.data), t, etapa: String(j.etapa ?? '?'), motor: String(j.motor ?? '?'), modelo: String(j.modelo ?? '?'), esforco: String(j.esforco ?? ''), status: String(j.status ?? '?'), erro: j.erro ? String(j.erro) : undefined, projeto: projetoDe(raiz, arq) });
      } catch { /* linha cortada no começo do trecho */ }
    }
  }
  return out.sort((a, b) => a.t - b.t);
}

export async function coletarEngineBridge(d: DepsPainel) {
  const h = d.caminhos.home, agora = d.agora(), ausentes: string[] = [];
  let pools: { pool: string; bloqueada: boolean; suspensa_ate: number | null; dono: string | null }[] = [];
  try {
    const db = abrirSomenteLeitura(join(h, '.local/state/enginebridge/state.sqlite'));
    try {
      pools = (db.prepare('SELECT pool, blocked, until, owner FROM pools').all() as { pool: string; blocked: number; until: number; owner: string | null }[])
        .map((p) => ({ pool: p.pool.replace(h, '~'), bloqueada: !!p.blocked, suspensa_ate: p.until > agora ? Math.round(p.until) : null, dono: p.owner }));
    } finally { db.close(); }
  } catch { ausentes.push('estado do EngineBridge'); }
  const claude = lerEnv(lerTexto(join(h, '.config/inema/claude-conta.env'))).CONTA ?? null;
  const codexHome = lerEnv(lerTexto(join(h, '.config/inema/codex-conta.env'))).CODEX_HOME ?? null;
  const envArq = join(h, '.config/inema/modelos.env'), env = lerEnv(lerTexto(envArq));
  if (!Object.keys(env).length) ausentes.push('modelos.env');
  let envMudou: number | null = null;
  try { envMudou = Math.round(statSync(envArq).mtimeMs / 1000); } catch { /* sem arquivo */ }
  const niveis = ['SUPER', 'TOPO', 'EXECUTOR', 'MENOR'].map((n) => ({
    nivel: n,
    claude: env[`INEMA_CLAUDE_${n}`] || null, claude_esforco: env[`INEMA_CLAUDE_${n}_EFFORT`] || null,
    codex: env[`INEMA_CODEX_${n}`] || null, codex_esforco: env[`INEMA_CODEX_${n}_EFFORT`] || null,
  }));
  const ex = await d.cache.obter('motores:exec', 600_000, () => lerExecucoes(d, DIAS_MOTORES));
  const dia = ex.filter((e) => e.t >= agora - 86400);
  const porMotor: Record<string, { ok: number; erro: number; seg?: number }> = {};
  for (const e of dia) { const k = e.motor + ' · ' + e.modelo; porMotor[k] = porMotor[k] ?? { ok: 0, erro: 0 }; if (e.status === 'ok') porMotor[k].ok++; else porMotor[k].erro++; }
  const erros = dia.filter((e) => e.status !== 'ok').slice(-10).reverse().map((e) => ({ quando: Math.round(e.t), projeto: e.projeto, etapa: e.etapa, motor: e.motor, modelo: e.modelo, erro: e.erro ?? e.status }));
  return { dados: { pools, conta_claude: claude, conta_codex: codexHome ? codexHome.split('/').pop() : null, niveis, modelos_mudou_em: envMudou, execucoes_24h: Object.entries(porMotor).map(([k, v]) => ({ motor: k, ...v })).sort((a, b) => b.ok + b.erro - a.ok - a.erro), erros_24h: erros }, ausentes };
}

export interface Quarentena { etapa: string; de: string; para: string; desde: number; limpas: number; precisa: number }

/** Mudou motor/modelo/esforço na etapa e ainda não teve QUARENTENA_LIMPAS execuções limpas depois disso. */
export function quarentenas(ex: Exec[], ok: (etapa: string) => number | null = () => null): Quarentena[] {
  const porEtapa = new Map<string, Exec[]>();
  for (const e of ex) { const l = porEtapa.get(e.etapa) ?? []; l.push(e); porEtapa.set(e.etapa, l); }
  const out: Quarentena[] = [];
  for (const [etapa, l] of porEtapa) {
    const sig = (e: Exec) => `${e.motor} ${e.modelo}${e.esforco ? ' ' + e.esforco : ''}`;
    let i = l.length - 1;
    while (i > 0 && sig(l[i - 1]) === sig(l[i])) i--;
    if (i === 0) continue;                                     // sem troca na janela
    // Limpas = seguidas desde a última falha depois da troca (uma falha zera a contagem).
    const depois = l.slice(i), uf = depois.map((e) => e.status !== 'ok').lastIndexOf(true);
    const limpas = depois.length - 1 - uf;
    if (limpas >= QUARENTENA_LIMPAS) continue;
    const okEm = ok(etapa);
    if (okEm !== null && okEm >= l[i].t) continue;              // o Nei deu OK depois da troca
    out.push({ etapa, de: sig(l[i - 1]), para: sig(l[i]), desde: Math.round(l[i].t), limpas, precisa: QUARENTENA_LIMPAS });
  }
  return out;
}

export async function coletarMotores(d: DepsPainel) {
  const agora = d.agora(), ausentes: string[] = [];
  const arqNivel = join(d.caminhos.home, '.config/inema/motores-nivel.json');
  const niveis = lerJson<Record<string, string>>(arqNivel);
  const oks = lerJson<Record<string, string>>(join(d.caminhos.home, '.config/inema/motores-quarentena-ok.json')) ?? {};
  const okDe = (projeto: string) => (etapa: string) => {
    const t = [oks[`${projeto}/${etapa}`], oks[projeto]].map((v) => (v ? Date.parse(v) / 1000 : NaN)).filter(Number.isFinite);
    return t.length ? Math.max(...t) : null;
  };
  if (!niveis) ausentes.push('motores-nivel.json');
  const ex = await d.cache.obter('motores:exec', 600_000, () => lerExecucoes(d, DIAS_MOTORES));
  const porProj = new Map<string, Exec[]>();
  for (const e of ex) { const l = porProj.get(e.projeto) ?? []; l.push(e); porProj.set(e.projeto, l); }
  const motores = [...porProj.entries()].filter(([projeto]) => projeto !== 'avulso (output)').map(([projeto, l]) => {
    const sete = l.filter((e) => e.t >= agora - 7 * 86400), falhas = sete.filter((e) => e.status !== 'ok').length;
    const ult = l[l.length - 1];
    return {
      projeto, nivel: niveis?.[projeto] || null, ultimo: Math.round(ult.t), ultimo_ok: ult.status === 'ok',
      execucoes_7d: sete.length, falhas_7d: falhas, etapas: [...new Set(l.map((e) => e.etapa))].length,
      modelos: [...new Set(sete.map((e) => `${e.motor} ${e.modelo}`))], quarentena: quarentenas(l, okDe(projeto)),
    };
  }).sort((a, b) => (b.quarentena.length - a.quarentena.length) || (b.ultimo - a.ultimo));
  return { dados: { motores, arquivo_nivel: '~/.config/inema/motores-nivel.json', limpas_para_sair: QUARENTENA_LIMPAS, comando_ok: 'motor-ok <projeto> [etapa]', janela_dias: DIAS_MOTORES }, ausentes };
}
