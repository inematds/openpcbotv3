// Publicações e fila do x3 no painel: lidas da cópia que a ponte traz da VPS6.
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import Database from 'better-sqlite3';
import { describe, expect, it } from 'vitest';

import { coletarPublicacao } from './fontes/publicacao.js';
import { lerFilaX3 } from './fontes/x3-fila.js';
import { caminhosPadrao, type DepsPainel } from './tipos.js';

const AGORA = Math.floor(new Date(2027, 0, 1, 13, 0, 0).getTime() / 1000);
const HOJE = '2027-01-01 00:00:00', ONTEM = '2026-12-31 23:59:59';

function casa() {
  const home = mkdtempSync(join(tmpdir(), 'x3f-')), raiz = join(home, 'projetos'), dados = join(raiz, 'yt-pub-x3/data');
  mkdirSync(join(dados, 'ponte/espera/a1'), { recursive: true });
  const d = { caminhos: { ...caminhosPadrao(home), raizProjetos: raiz }, agora: () => AGORA } as DepsPainel;
  return { home, dados, d };
}
function banco(dados: string, linhas: [string, string, string, string, string, string][]) {
  const db = new Database(join(dados, 'x3.db'));
  db.exec('CREATE TABLE itens (id INTEGER PRIMARY KEY, titulo TEXT, privacy TEXT); CREATE TABLE entregas (item_id INTEGER, canal TEXT, destino TEXT, status TEXT, motivo TEXT, ref TEXT, url TEXT, concluido_em TEXT)');
  linhas.forEach(([canal, destino, status, motivo, ref, quando], i) => {
    db.prepare('INSERT INTO itens VALUES (?,?,?)').run(i + 1, `Vídeo ${i + 1}`, 'public');
    db.prepare('INSERT INTO entregas VALUES (?,?,?,?,?,?,?,?)').run(i + 1, canal, destino, status, motivo, ref, ref ? `https://www.youtube.com/watch?v=${ref}` : '', quando);
  });
  db.close();
}

describe('fila do x3', () => {
  it('separa o que saiu hoje, a fila da VPS6 e o que ficou no DGX, e conta no quadro Publicação', () => {
    const { home, dados, d } = casa();
    banco(dados, [
      ['lives10', 'youtube', 'feito', '', 'AAAAAAAAAAA', HOJE], ['lives2', 'youtube', 'feito', '', 'BBBBBBBBBBB', ONTEM],
      ['lives2', 'youtube', 'feito', '', 'CCCCCCCCCCC', '2027-01-01 12:30:00'], ['lives2', 'rs', 'feito', '', '', '2027-01-01 12:31:00'],
      ['lives2', 'youtube', 'aguardando', '', '', ''], ['lives2', 'rs', 'enviando', '', '', ''],
      ['lives2', 'youtube', 'pausado', 'A caminho da VPS6: volta', '', ''], ['lives23', 'youtube', 'pausado', 'Vídeo no HD de 8 TB do DGX', '', ''],
      ['lives2', 'youtube', 'pausado', '', '', ''], ['lives2', 'rs', 'erro', 'x', '', ''],
    ]);
    writeFileSync(join(dados, 'ponte/estado.json'), JSON.stringify({ ok: AGORA - 60.5 }));
    expect(lerFilaX3(d)!.travas).toBeNull();  // sem as tabelas da trava: sem leitura, não "nenhuma"
    const db = new Database(join(dados, 'x3.db'));
    db.exec(`CREATE TABLE vigia (canal TEXT, destino TEXT, ligado INTEGER, travado INTEGER, motivo TEXT, desde TEXT); CREATE TABLE vigia_cfg (canal TEXT, dados TEXT);
      CREATE TABLE canal_destino (canal TEXT, destino TEXT, ligado INTEGER, pausa_motivo TEXT, retomar_em TEXT);
      INSERT INTO vigia VALUES ('lives2','youtube',1,1,'3 posts','2026-12-30 11:45:24'),('lives10','youtube',1,1,'x','2026-12-30 11:45:24'),('lives3','youtube',1,0,'','');
      INSERT INTO vigia_cfg VALUES ('lives2','{"auto_pausa": true}'),('lives10','{"auto_pausa": false}'),('lives3','{"auto_pausa": true}');
      INSERT INTO canal_destino VALUES ('lives2','rs',NULL,'cota','2027-01-01 15:00:00'),('lives3','rs',NULL,'velha','2027-01-01 12:00:00')`);
    db.close();
    const f = lerFilaX3(d)!;
    expect(f.travas).toMatchObject([{ live: 'lives2', destino: 'youtube', na_fila: 1, volta: null }, { live: 'lives2', destino: 'redes', motivo: 'cota' }]);
    expect(f).toMatchObject({ fresca: true, publica: 'x3', hoje: 2, hoje_redes: 1, youtube: 1, redes: 1, a_caminho: 1, no_hd: 1, guardados: 1, conferir: 1, espera: 1 });
    expect(f.lives.map((l) => l.live)).toEqual(['lives2', 'lives10', 'lives23']);
    // O histórico do envio direto soma com o x3, e o mesmo vídeo nos dois conta uma vez.
    mkdirSync(join(home, '.local/share/yt-pubx'), { recursive: true });
    writeFileSync(join(home, '.local/share/yt-pubx/historico.jsonl'), ['CCCCCCCCCCC', 'DDDDDDDDDDD'].map((v) => JSON.stringify({ data: '2027-01-01T09:00:00', canal: 'lives2', video_id: v, titulo: 't' })).join('\n'));
    const p = coletarPublicacao(d);
    expect(p.dados).toMatchObject({ hoje: 3, hoje_por_canal: { lives2: 2, lives10: 1 } });
    expect(p.ausentes).not.toContain('banco do x3');
  });

  it('sem banco, sem contato e sem espera nunca viram zero nem "em dia"', () => {
    const { dados, d } = casa();
    expect(lerFilaX3(d)).toBeNull();
    expect(coletarPublicacao(d).ausentes).toContain('banco do x3');
    banco(dados, []);
    expect(lerFilaX3(d)).toMatchObject({ lido_em: null, fresca: false });
    writeFileSync(join(dados, 'ponte/estado.json'), JSON.stringify({ ok: AGORA - 3600 }));
    expect(lerFilaX3(d)).toMatchObject({ fresca: false, lido_em: AGORA - 3600 });
  });
});
