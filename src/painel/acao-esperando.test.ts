import { mkdirSync, mkdtempSync, readFileSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import Database from 'better-sqlite3';
import { describe, expect, it } from 'vitest';

import { acaoDe } from './acao-esperando.js';
import { detalheEsperando, gruposSemLeitura, midiasDoOk, montarItens, motivoVigia } from './fontes/esperando.js';
import { pendenciasComTexto } from './fontes/terminais.js';
import { acompanharPendencias, lerMarcas, marcaDe, marcarEsperando } from './marcas-esperando.js';
import { caminhosPadrao, type DepsPainel } from './tipos.js';

const SID = '7c17c6dc-d4c5-477b-a5f2-5b431f1467c4';
function casa() {
  const h = mkdtempSync(join(tmpdir(), 'esp-')), p = (x: string, t: string) => { mkdirSync(join(h, x, '..'), { recursive: true }); writeFileSync(join(h, x), t); };
  p('projetos/wifi/pendencias.md', '# Hub\n\n- [ ] **28/12/2026 — testar o bot**: falta o token.\n  Mais uma linha.\n- [x] **26/12/2026 — pronta**: não aparece.\n### 25/12/2026 — antiga\ntexto dela\n- [ ] **24/12/2026 — outra**: fim.\n## Resolvidas\n- **velha**: não\n');
  p('projetos/output/z/CONTINUAR.md', '# Publicar os vídeos\n\n## O que falta\n1. Portal\n### Detalhe\n2. Telegram\n\n## Travas\n- nenhuma\n');
  p('projetos/wifi/continua/estado.json', JSON.stringify({
    z: { estado: 'parado', pasta: join(h, 'projetos/output/z'), cwd: join(h, 'projetos/wifi'), desde: '2026-12-25 01:09', fim: '2026-12-28 01:19', resultado: 'teto: esperou 72 h' },
    fora: { estado: 'falhou', pasta: join(h, 'projetos/atalho'), resultado: 'FALHOU: sem cota' },
  }));
  p('segredo/CONTINUAR.md', '# fora da raiz\n'); symlinkSync(join(h, 'segredo'), join(h, 'projetos/atalho'));
  p(`.claude/projects/x/${SID}.jsonl`, [{ type: 'user', message: { role: 'user', content: 'conecte o WhatsApp' } }, { type: 'user', message: { role: 'user', content: '<task-notification>\nx' } }, { type: 'assistant', message: { role: 'assistant', content: [{ type: 'text', text: 'Há dois jeitos. senha=abcdef123456\n! Sua resposta: código ou QR?' }] } }].map((x) => JSON.stringify(x)).join('\n'));
  p('.local/share/zelador/noite/2026-12-28.md', 'uma falha grave');
  mkdirSync(join(h, 'projetos/inemaccbot'), { recursive: true });
  p('projetos/inemaccbot/state/musica.txt', `letra da música\nmusica: ${h}/projetos/output/m/faixa-1.mp3\nalt: ${h}/projetos/output/m2/faixa-2.mp3\nfundo: ${h}/projetos/output/m/fundo/x.mp3\nsobe: ${h}/projetos/output/../../segredo/x.mp3\nfora: ${h}/segredo/x.mp3\nnão existe: ${h}/projetos/output/m/2.mp3`);
  p('projetos/output/m/faixa-1.mp3', 'som'); p('segredo/x.mp3', 'fora'); p('hd/m2/faixa-2.mp3', 'som'); symlinkSync(join(h, 'hd/m2'), join(h, 'projetos/output/m2')); symlinkSync(join(h, 'segredo'), join(h, 'projetos/output/m/fundo'));
  const db = new Database(join(h, 'projetos/inemaccbot/inemaccbot.db'));
  db.exec('CREATE TABLE fluxos(id INTEGER, tipo TEXT, prefixo TEXT, slug TEXT, assunto TEXT); CREATE TABLE fluxo_fases(fluxo_id INTEGER, fase TEXT, estado TEXT, dados TEXT)');
  db.prepare("INSERT INTO fluxos VALUES(194,'musicavideo','MVD','s','montanhas e vales')").run();
  db.prepare("INSERT INTO fluxo_fases VALUES(194,'musica','aguardando-ok',?)").run(join(h, 'projetos/inemaccbot/state/musica.txt')); db.close();
  const c = caminhosPadrao(h, h); mkdirSync(join(h, 'store'));
  return { d: { caminhos: c, agora: () => 1000 } as unknown as DepsPainel, h };
}
const texto = (b: ReturnType<typeof detalheEsperando>) => (b ?? []).map((x) => `${x.t}: ${x.x}`).join('\n');

describe('Esperando você: para onde cada item leva', () => {
  it('a pergunta abre a própria sessão, nunca o Jarvis em geral', () => {
    expect(acaoDe({ chave: `pergunta:${SID}:x`, texto: 'p' }).ir?.url).toBe(`/jarvis#term:${SID}:responder`);
    expect(acaoDe({ chave: 'pergunta:"><x:y', texto: 'p' }).ir).toBeUndefined();
  });
  it('o OK do inemaccbot traz o comando exato', () => {
    expect(acaoDe({ chave: 'ok:194:musica', texto: 't' }, { ref: 'MVD#194' }).copiar?.texto).toBe('/aprovar MVD#194');
    expect(acaoDe({ chave: 'ok:194:musica', texto: 't' }, { ref: 'MVD#194' }).ir?.url).toBe('https://t.me/inemaccbot?text=%2Faprovar%20MVD%23194');
    expect(acaoDe({ chave: 'ok:194:musica', texto: 't' }).copiar).toBeUndefined();
  });
  it('monta a lista com motivo, sessão e todas as pendências abertas', () => {
    const { d, h } = casa();
    const l = montarItens(d, [
      { chave: `pergunta:${SID}:código`, tipo: 'pergunta', texto: 'wifi pergunta: código ou QR? Sem resposta, assumo: nada é enviado.', desde: 5 },
      { chave: 'ok:194:musica', tipo: 'ok', texto: 'inemaccbot aguarda' }, { chave: 'espera:z:parado', tipo: 'espera', texto: 'Espera z' }, { chave: 'x:y', tipo: 'falha', texto: 'fora desta tela' },
    ], [{ session_id: SID, projeto: 'wifi', retrato: { nome: 'Airbnb' } }]);
    expect(l.map((i) => i.grupo)).toEqual(['pergunta', 'ok', 'espera', 'pendencia', 'pendencia', 'pendencia']);
    expect(l[0]).toMatchObject({ titulo: 'Código ou QR?', sub: 'wifi · Airbnb', senao: 'nada é enviado.' });
    expect(l[1].titulo).toContain('MVD#194');
    expect(l[2]).toMatchObject({ titulo: 'Publicar os vídeos', sub: 'Esperou 72 horas e o que faltava não chegou. · z' });
    expect(l[2].acao).toMatchObject({ pasta: join(h, 'projetos/wifi') });
    expect(l[2].acao.copiar?.texto).toContain('output/z/CONTINUAR.md');
  });
});

describe('Feito numa pergunta', () => {
  it('some, e volta se a sessão escrever de novo com a mesma pergunta', () => {
    const { d } = casa(), chave = `pergunta:${SID}:x?`, item = [{ chave, tipo: 'pergunta', texto: 'wifi pergunta: x?', desde: 5 }];
    const marca = (em: number) => montarItens(d, item, [{ session_id: SID, projeto: 'wifi', transcript: { ultima_atividade: 9999, pergunta_em: em } }])[0].marca;
    marcarEsperando(d.caminhos.marcasEsperando, 1000, JSON.stringify({ chave, marca: 'feito' }));
    expect(marca(900)).toBe('feito'); expect(marca(1100)).toBeNull();
  });
});

describe('Explicar melhor', () => {
  it('lê a origem de cada tipo e esconde segredo', () => {
    const { d } = casa(), p = texto(detalheEsperando(d, `pergunta:${SID}:código ou QR?`));
    expect(p).toContain('com a pergunta no fim'); expect(texto(detalheEsperando(d, `pergunta:${SID}:outra?`))).toContain('já andou');
    expect(p).toContain('Há dois jeitos'); expect(p).toContain('conecte o WhatsApp'); expect(p).not.toMatch(/abcdef123456|task-notification/);
    expect(texto(detalheEsperando(d, 'ok:194:musica'))).toContain('letra da música');
    const v = detalheEsperando(d, 'espera:z:parado');
    expect(v?.find((b) => b.t === 'O que falta')?.x).toBe('1. Portal\n### Detalhe\n2. Telegram');
    expect(texto(detalheEsperando(d, 'pendencia:28/12/2026 — testar o bot'))).toMatch(/falta o token\.\n\s*Mais uma linha/);
    expect(texto(detalheEsperando(d, 'relatorio-chegou:zelador-noite:2026-12-28'))).toContain('uma falha grave');
  });
  it('a aprovação traz só a mídia que existe em output', () => {
    const { d } = casa();
    expect(midiasDoOk(d, 'ok:194:musica').map((m) => [m.arq.split('/').pop(), m.mime])).toEqual([['faixa-1.mp3', 'audio/mpeg'], ['faixa-2.mp3', 'audio/mpeg']]);
    expect(midiasDoOk(d, 'espera:z:parado')).toEqual([]);
    expect(detalheEsperando(d, 'ok:194:musica')?.find((b) => b.midia)?.midia?.[0].url).toContain('n=0&chave=ok%3A194%3Amusica');
  });
  it('não sai das pastas conhecidas nem quebra com chave inventada', () => {
    const { d } = casa();
    expect(texto(detalheEsperando(d, 'espera:fora:falhou'))).not.toContain('fora da raiz');
    for (const k of ['', 'relatorio-chegou:zelador-noite:../../x', 'relatorio-chegou:constructor:2026-12-28', 'pergunta:../../etc:x', 'espera:__proto__:x', 'ok:1 OR 1:x', 'nada:x']) expect(detalheEsperando(d, k)).toBeNull();
  });
  it('vigia de vídeo diz que esperava o link e mostra por que o trabalho anterior falhou', () => {
    const { d, h } = casa(), p = join(h, 'projetos/output/z');
    writeFileSync(join(p, 'CONTINUAR.md'), `# CONTINUAR — ligar o vídeo ao guia\n\n## Feito (não refazer)\n- kit\n\n## Fazer (dois passos)\n1. Se existir \`${p}/falhou-A\`, parar. Link em URL.txt.\n`);
    writeFileSync(join(p, 'falhou-A'), 'cota do HeyGen esgotada');
    const v = detalheEsperando(d, 'espera:z:parado'), t = texto(v);
    expect(t).toContain('Esperou 72 horas pelo link do vídeo no YouTube, que não chegou.'); expect(t).toContain('cota do HeyGen esgotada');
    expect(v?.find((b) => b.t === 'O que falta')?.x).toMatch(/^1\. Se existir/);
    expect(montarItens(d, [{ chave: 'espera:z:parado', tipo: 'espera', texto: 'z' }], [])[0].titulo).toBe('Ligar o vídeo ao guia');
  });
  it('motivo do vigia em uma frase', () => {
    expect(motivoVigia('FALHOU: sem\ncota')).toBe('sem cota');
    expect(motivoVigia(null)).toBe('O registro não diz o motivo.');
  });
  it('mesmo título em anos diferentes, ou repetido, são itens separados', () => {
    expect(pendenciasComTexto('- **28/12/2026 — x**: um\n- **28/12/2025 — x**: dois\n- **28/12/2025 — x**: três\n')?.map((p) => [p.id, p.titulo])).toEqual([['28/12/2026 — x', '28/12 · x'], ['28/12/2025 — x', '28/12 · x'], ['28/12/2025 — x (2)', '28/12 · x']]);
  });
  it('a anotação vai até a próxima pendência, e a riscada fica de fora', () => {
    expect(pendenciasComTexto('- **a**: um\n  dois\n- ~~**b**~~: não\n  nem isto\n### c\n- parte de c\n')).toEqual([{ id: 'a', titulo: 'a', texto: '**a**: um\n  dois' }, { id: 'c', titulo: 'c', texto: 'c\n- parte de c\n' }]);
  });
});

describe('Feito, Guardar para depois e Ignorar', () => {
  const arq = () => join(mkdtempSync(join(tmpdir(), 'marca-')), 'm.json');
  it('feito volta se acontecer de novo; ignorar e depois, não', () => {
    const a = arq(), m = (chave: string, marca: string) => marcarEsperando(a, 100, JSON.stringify({ chave, marca })).status;
    expect([m('espera:x:falhou', 'feito'), m('espera:y:falhou', 'ignorar'), m('espera:w:falhou', 'depois'), m('pergunta:s:q', 'feito')]).toEqual([200, 200, 200, 200]);
    const ms = lerMarcas(a)!;
    expect(marcaDe(ms, { chave: 'espera:x:falhou', desde: 90 })).toBe('feito');
    expect(marcaDe(ms, { chave: 'espera:x:falhou', desde: 101 })).toBeNull();
    expect(marcaDe(ms, { chave: 'espera:y:falhou', desde: 101 })).toBe('ignorar');
    expect(marcaDe(ms, { chave: 'espera:w:falhou', desde: 101 })).toBe('depois');
    expect(marcaDe(ms, { chave: 'pergunta:s:q' })).toBe('feito');
    expect(m('espera:y:falhou', '')).toBe(200);
    expect(marcaDe(lerMarcas(a)!, { chave: 'espera:y:falhou' })).toBeNull();
  });
  it('guardado continua na lista quando a origem some, e sai com Feito', () => {
    const { d } = casa(), chave = 'relatorio-chegou:zelador-noite:2026-12-27', m = (marca: string) => marcarEsperando(d.caminhos.marcasEsperando, 100, JSON.stringify({ chave, marca, ficha: { grupo: 'ok', titulo: 'Relatório', sub: '' } }));
    const acha = () => montarItens(d, [], []).find((i) => i.chave === chave);
    m('depois'); expect(acha()).toMatchObject({ titulo: 'Relatório', marca: 'depois', saiu: true });
    m('feito'); expect(acha()).toBeUndefined();
  });
  it('vigia que para outra vez volta, mesmo com a mesma chave; registro torto não derruba a lista', () => {
    const { d } = casa(), chave = 'espera:z:parado', item = [{ chave, tipo: 'espera', texto: 'z', desde: 5 }], fim = Date.parse('2026-12-28T01:19:00-03:00') / 1000;
    const marca = (em: number) => { writeFileSync(d.caminhos.marcasEsperando, JSON.stringify({ [chave]: { m: 'feito', em }, 'x:y': null })); return montarItens(d, item, [])[0].marca; };
    expect(marca(fim + 60)).toBe('feito'); expect(marca(fim - 60)).toBeNull();
  });
  it('ignorado que saiu da origem mantém a volta', () => {
    const { d } = casa(), chave = 'relatorio-chegou:zelador-noite:2026-12-27', m = (marca: string) => marcarEsperando(d.caminhos.marcasEsperando, 100, JSON.stringify({ chave, marca, ficha: { grupo: 'ok', titulo: 'R', sub: '' } }));
    m('ignorar'); expect(montarItens(d, [], []).find((i) => i.chave === chave)).toMatchObject({ marca: 'ignorar', saiu: true });
    m(''); expect(montarItens(d, [], []).some((i) => i.chave === chave)).toBe(false);
  });
  it('pendência reaberta volta mesmo com Feito; falta curta no arquivo não conta', () => {
    const a = arq(), chave = 'pendencia:x', com = new Set([chave, 'pendencia:y']), sem = new Set(['pendencia:y']);
    marcarEsperando(a, 100, JSON.stringify({ chave, marca: 'feito' }));
    const tem = () => marcaDe(lerMarcas(a)!, { chave });
    acompanharPendencias(a, sem, 200); acompanharPendencias(a, com, 230); expect(tem()).toBe('feito');
    acompanharPendencias(a, new Set(), 300); acompanharPendencias(a, com, 1200); expect(tem()).toBeNull();
  });
  it('origem sem leitura é dita, e não vira lista vazia', () => {
    const { d, h } = casa(), g = { ok: true, ausentes: [] as string[] };
    expect(gruposSemLeitura(d, { terminais: g, bots: g, producao: g, zelador: g, relatorios: g, tendencias: g })).toEqual([]);
    expect(gruposSemLeitura({ ...d, caminhos: { ...d.caminhos, pendencias: join(h, 'nao-tem.md') } } as DepsPainel, { terminais: { ok: true, ausentes: ['terminais'] }, bots: g, producao: { ok: false }, zelador: g, relatorios: g, tendencias: g })).toEqual(['pergunta', 'espera', 'pendencia']);
  });
  it('Feito numa aba velha vale só para o que estava nela', () => {
    const a = arq(), chave = 'espera:x:falhou';
    marcarEsperando(a, 100, JSON.stringify({ chave, marca: 'feito', visto: 50 }));
    expect(marcaDe(lerMarcas(a)!, { chave, desde: 40 })).toBe('feito');
    expect(marcaDe(lerMarcas(a)!, { chave, desde: 60 })).toBeNull();
    marcarEsperando(a, 100, JSON.stringify({ chave, marca: 'feito', visto: 9999 }));
    expect(marcaDe(lerMarcas(a)!, { chave, desde: 101 })).toBeNull();
  });
  it('recusa pedido torto e não apaga arquivo ilegível', () => {
    const a = arq();
    for (const b of ['{', 'null', '{"chave":"x","marca":"feito"}', '{"chave":"espera:x","marca":"apagar"}', '{"chave":"espera:x"}']) expect(marcarEsperando(a, 1, b).status).toBe(400);
    writeFileSync(a, '{quebrado');
    expect(marcarEsperando(a, 1, '{"chave":"espera:x","marca":"feito"}').status).toBe(500);
    expect(readFileSync(a, 'utf8')).toBe('{quebrado');
    expect(lerMarcas(a)).toBeNull();
  });
});
