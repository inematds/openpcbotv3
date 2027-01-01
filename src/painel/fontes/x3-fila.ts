// O que o x3 publicou e o que ainda tem na fila (Nei, 01/01/2027: "o status das publicações está atualizado no jarvis e
// no central"; "também o que temos de fila no dgx"). Quem publica é a VPS6; aqui se lê a cópia que a ponte traz a cada
// 2 min para data/x3.db. Só leitura, e nada é perguntado à VPS6: se a ponte parar, a hora da leitura mostra.
import { readdirSync } from 'node:fs';
import { join } from 'node:path';

import Database from 'better-sqlite3';

import type { DepsPainel } from '../tipos.js';
import { corta, inicioDoDia, lerJson, lerTexto, paraEpoch } from '../util.js';
import type { Upload } from './publicacao.js';

/** A ponte roda a cada 2 min; passou disto sem falar com a VPS6, os números são velhos. */
export const FRESCA_S = 10 * 60;
const ID_YT = /^[\w-]{11}$/;

export interface FilaLive { live: string; hoje: number; hoje_redes: number; youtube: number; redes: number; no_dgx: number; conferir: number }
/** Destino que o x3 não publica agora, mesmo com fila: alerta de poucas views (shadowban) ou pausa com hora para voltar. */
export interface TravaX3 { live: string; destino: 'youtube' | 'redes'; desde: number | null; volta: number | null; motivo: string; na_fila: number }
export interface FilaX3 {
  lido_em: number | null; fresca: boolean; publica: 'x3' | 'x4';
  hoje: number; hoje_redes: number; youtube: number; redes: number;
  a_caminho: number; no_hd: number; guardados: number; conferir: number; espera: number | null;
  travas: TravaX3[] | null;
  lives: FilaLive[];
}

function comBanco<T>(d: DepsPainel, f: (db: Database.Database) => T): T | null {
  let db: Database.Database | undefined;
  try {
    db = new Database(join(d.caminhos.raizProjetos, 'yt-pub-x3', 'data', 'x3.db'), { readonly: true, fileMustExist: true });
    return f(db);
  } catch { return null; } finally { db?.close(); }
}

const local = (s: number) => { const t = new Date(s * 1000), p = (n: number) => String(n).padStart(2, '0'); return `${t.getFullYear()}-${p(t.getMonth() + 1)}-${p(t.getDate())} ${p(t.getHours())}:${p(t.getMinutes())}:${p(t.getSeconds())}`; };

/** Vídeos que o x3 pôs no YouTube desde `desde`. null = não deu para ler (não é zero). Redes não entram: lá é agendamento. */
export function uploadsX3(d: DepsPainel, desde: number): Upload[] | null {
  return comBanco(d, (db) => (db.prepare(`SELECT e.canal, e.ref, e.url, e.concluido_em, i.titulo, i.privacy FROM entregas e JOIN itens i ON i.id=e.item_id
      WHERE e.destino='youtube' AND e.status='feito' AND e.concluido_em>=?`).all(local(desde)) as Record<string, string>[]).flatMap((r) => {
    const quando = paraEpoch(r.concluido_em);
    if (quando === null) return [];
    const vid = ID_YT.test(r.ref ?? '') ? r.ref! : null;
    return [{ quando, canal: r.canal!, video_id: vid, url: r.url || null, titulo: corta(r.titulo ?? '', 120), publico: r.privacy ? r.privacy === 'public' : null, thumb_ok: null, miniatura: vid ? `https://i.ytimg.com/vi/${vid}/mqdefault.jpg` : null }];
  }));
}

/** Mesma regra do x3 (vigia.bloqueia e runner.disponivel): a trava só segura quem tem a pausa automática ligada. null = sem leitura. */
function lerTravas(d: DepsPainel, agora: number): TravaX3[] | null {
  return comBanco(d, (db) => {
    const fila = new Map((db.prepare("SELECT canal||':'||destino k, COUNT(*) n FROM entregas WHERE status='aguardando' GROUP BY 1").all() as { k: string; n: number }[]).map((r) => [r.k, r.n]));
    const por = (r: Record<string, string>, motivo: string): TravaX3 => ({ live: r.canal!, destino: r.destino === 'rs' ? 'redes' : 'youtube', desde: paraEpoch(r.desde), volta: paraEpoch(r.volta), motivo, na_fila: fila.get(`${r.canal}:${r.destino}`) ?? 0 });
    const views = db.prepare(`SELECT v.canal, v.destino, v.desde, v.motivo FROM vigia v JOIN vigia_cfg c ON c.canal=v.canal
      WHERE v.ligado=1 AND v.travado=1 AND json_extract(c.dados,'$.auto_pausa')=1`).all() as Record<string, string>[];
    const pausas = db.prepare('SELECT canal, destino, pausa_motivo, retomar_em volta FROM canal_destino WHERE retomar_em>?').all(local(agora)) as Record<string, string>[];
    return [...views.map((r) => por(r, `alerta de poucas views: ${corta(r.motivo, 80)}`)), ...pausas.map((r) => por(r, corta(r.pausa_motivo, 120)))]
      .sort((a, b) => Number(a.live.match(/\d+/)?.[0] ?? 0) - Number(b.live.match(/\d+/)?.[0] ?? 0));
  });
}

export function lerFilaX3(d: DepsPainel): FilaX3 | null {
  const agora = d.agora(), ponte = join(d.caminhos.raizProjetos, 'yt-pub-x3', 'data', 'ponte');
  const linhas = comBanco(d, (db) => db.prepare(`SELECT canal live,
      SUM(destino='youtube' AND status='feito' AND concluido_em>=@ini) hoje, SUM(destino='rs' AND status='feito' AND concluido_em>=@ini) hoje_redes,
      SUM(destino='youtube' AND status IN ('aguardando','enviando')) youtube, SUM(destino='rs' AND status IN ('aguardando','enviando')) redes,
      COUNT(DISTINCT CASE WHEN status='pausado' AND motivo LIKE 'A caminho da VPS6%' THEN item_id END) a_caminho,
      COUNT(DISTINCT CASE WHEN status='pausado' AND motivo LIKE 'Vídeo no HD%' THEN item_id END) no_hd,
      COUNT(DISTINCT CASE WHEN status='pausado' AND motivo NOT LIKE 'A caminho da VPS6%' AND motivo NOT LIKE 'Vídeo no HD%' THEN item_id END) guardados,
      SUM(status IN ('conferir','erro')) conferir
    FROM entregas GROUP BY canal`).all({ ini: local(inicioDoDia(agora)) }) as (Omit<FilaLive, 'no_dgx'> & { a_caminho: number; no_hd: number; guardados: number })[]);
  if (!linhas) return null;
  const soma = (k: keyof (typeof linhas)[number]) => linhas.reduce((a, l) => a + Number(l[k] ?? 0), 0);
  let espera: number | null = null;
  try { espera = readdirSync(join(ponte, 'espera')).length; } catch { /* sem a pasta: sem leitura, não zero */ }
  const lido = paraEpoch(lerJson<{ ok?: number }>(join(ponte, 'estado.json'))?.ok);
  return {
    lido_em: lido, fresca: lido !== null && agora - lido < FRESCA_S,
    publica: /x4/.test(lerTexto(join(d.caminhos.home, '.config', 'yt-pub-x3', 'publicador')) ?? '') ? 'x4' : 'x3',
    hoje: soma('hoje'), hoje_redes: soma('hoje_redes'), youtube: soma('youtube'), redes: soma('redes'),
    a_caminho: soma('a_caminho'), no_hd: soma('no_hd'), guardados: soma('guardados'), conferir: soma('conferir'), espera,
    travas: lerTravas(d, agora),
    lives: linhas.map((l) => ({ live: l.live, hoje: l.hoje, hoje_redes: l.hoje_redes, youtube: l.youtube, redes: l.redes, no_dgx: l.a_caminho + l.no_hd, conferir: l.conferir }))
      .sort((a, b) => Number(a.live.match(/\d+/)?.[0] ?? 0) - Number(b.live.match(/\d+/)?.[0] ?? 0)),
  };
}
