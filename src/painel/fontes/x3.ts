// Cards x3 e Metricool (Nei, 27/12/2026): canais, lives e marcas lidos das fichas do yt-pub-x3. Só leitura;
// nada é consultado no Metricool. "Ligado" é o que o x3 usa: a chave do painel dele (canal_destino, em data/x3.db)
// vale sobre a ficha; sem chave, vale a ficha (mesma regra do runner.ligado do x3).
import { readdirSync } from 'node:fs';
import { join } from 'node:path';

import Database from 'better-sqlite3';
import yaml from 'js-yaml';

import type { DepsPainel } from '../tipos.js';
import { lerTexto } from '../util.js';
import { lerFilaX3 } from './x3-fila.js';

const REDES = ['tiktok', 'instagram', 'facebook'] as const;
type Rede = (typeof REDES)[number];

export interface CanalX3 {
  live: string; canal: string; youtube: boolean; marca: string | null; redes_ligadas: boolean;
  tiktok: string | null; instagram: string | null; facebook: string | null;
}
export interface ContaX3 { nome: string; ligada: boolean }
export interface MarcaX3 {
  marca: string; lives: { live: string; canal: string; ligadas: boolean }[];
  tiktok: ContaX3[]; instagram: ContaX3[]; facebook: ContaX3[];
}

type Ficha = {
  ativo?: boolean; destino_nome?: string; youtube?: { ligado?: boolean };
  rs?: { ligado?: boolean; marca?: string; redes?: string[] } & Partial<Record<Rede, string>>;
};

export function coletarX3(d: DepsPainel) {
  const pasta = join(d.caminhos.raizProjetos, 'yt-pub-x3', 'canais');
  const ausentes: string[] = [], canais: CanalX3[] = [];
  let arquivos: string[] = [];
  try { arquivos = readdirSync(pasta).filter((a) => /^lives\d+\.yaml$/.test(a)); } catch { ausentes.push('fichas do x3'); }
  const chaves = chavesDoPainel(join(d.caminhos.raizProjetos, 'yt-pub-x3', 'data', 'x3.db'));
  if (!chaves) ausentes.push('chaves do painel do x3');
  for (const arq of arquivos.sort((a, b) => Number(a.match(/\d+/)![0]) - Number(b.match(/\d+/)![0]))) {
    try {
      const c = lerFicha(arq.replace('.yaml', ''), lerTexto(join(pasta, arq)) ?? '', chaves);
      if (c) canais.push(c); else ausentes.push(arq);
    } catch { ausentes.push(arq); }  // ficha quebrada ou com tipo errado não leva as outras junto
  }
  const fila = lerFilaX3(d);
  if (!fila) ausentes.push('fila do x3');
  return { dados: { canais, marcas: porMarca(canais), fila }, ausentes };
}

function chavesDoPainel(arquivo: string): Map<string, boolean> | null {
  let db: Database.Database | undefined;
  try {
    db = new Database(arquivo, { readonly: true, fileMustExist: true });
    const l = db.prepare('SELECT canal, destino, ligado FROM canal_destino WHERE ligado IS NOT NULL').all() as { canal: string; destino: string; ligado: number }[];
    return new Map(l.map((r) => [`${r.canal}:${r.destino}`, !!r.ligado]));
  } catch { return null; } finally { db?.close(); }
}

function porMarca(canais: CanalX3[]): MarcaX3[] {
  const m = new Map<string, MarcaX3>();
  for (const c of canais) {
    if (!c.marca) continue;
    const x = m.get(c.marca) ?? { marca: c.marca, lives: [], tiktok: [], instagram: [], facebook: [] };
    x.lives.push({ live: c.live, canal: c.canal, ligadas: c.redes_ligadas });
    // Cada conta leva o próprio estado: lives da mesma marca podem ter contas e chaves diferentes.
    for (const r of REDES) {
      const nome = c[r];
      if (!nome) continue;
      const ja = x[r].find((y) => y.nome === nome);
      if (ja) ja.ligada ||= c.redes_ligadas; else x[r].push({ nome, ligada: c.redes_ligadas });
    }
    m.set(c.marca, x);
  }
  return [...m.values()];
}

function lerFicha(live: string, texto: string, chaves: Map<string, boolean> | null): CanalX3 | null {
  const f = yaml.load(texto) as Ficha | null;
  if (!f || typeof f !== 'object' || Array.isArray(f)) return null;
  if (f.rs?.redes != null && !Array.isArray(f.rs.redes)) return null;  // texto no lugar da lista não liga rede
  const marca = String(f.rs?.marca ?? '').trim() || null, ativo = f.ativo === true;  // "false" entre aspas não liga nada
 
  // Só conta a rede que está na lista da ficha; o nome é o da conta, ou "sim" se a ficha não diz.
  const rede = (r: Rede) => (marca && f.rs?.redes?.includes(r) ? String(f.rs[r] || 'sim') : null);
  return {
    live, canal: String(f.destino_nome ?? ''), marca,
    youtube: ativo && (chaves?.get(`${live}:youtube`) ?? f.youtube?.ligado === true),
    redes_ligadas: ativo && !!marca && (chaves?.get(`${live}:rs`) ?? f.rs?.ligado === true),
    tiktok: rede('tiktok'), instagram: rede('instagram'), facebook: rede('facebook'),
  };
}
