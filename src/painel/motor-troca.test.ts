import { tmpdir } from 'node:os';
import { describe, expect, it } from 'vitest';

import { trocarMotor } from './fontes/motores.js';
import { servidorPainel } from './http-painel.js';
import { caminhosPadrao, type DepsPainel } from './tipos.js';
import { Cache } from './util.js';

// Troca de motor/conta pelo card EngineBridge (02/12/2026): lista fechada e escrita só autenticada.
function deps(chamadas: string[][], token?: string): DepsPainel {
  return {
    versao: 't', caminhos: caminhosPadrao(tmpdir(), tmpdir()), token,
    exec: async (_c, args) => { chamadas.push(args); return { ok: true, stdout: '{"ok":true,"mudou":["v3"],"reiniciando":[],"pulados":{}}', stderr: '', codigo: 0 }; },
    agora: () => 1, cache: new Cache(), concorrenciaV3: {}, fetch: globalThis.fetch, sitesLigado: false,
  } as DepsPainel;
}

describe('motor-troca no painel', () => {
  it('só aceita serviço, motor e conta da lista e passa argumentos em array', async () => {
    const ch: string[][] = [];
    const d = deps(ch);
    expect((await trocarMotor(d, '{"acao":"motor","servico":"v3","motor":"codex"}')).status).toBe(200);
    expect((await trocarMotor(d, '{"acao":"tudo","plataforma":"claude","conta":"inematds"}')).status).toBe(200);
    expect((await trocarMotor(d, '{"acao":"conta","plataforma":"codex","conta":"tec"}')).status).toBe(200);
    expect((await trocarMotor(d, '{"acao":"motor","servico":"ag:clima","motor":"claude"}')).status).toBe(200);
    expect((await trocarMotor(d, '{"acao":"motor","servico":"agendados","motor":"codex"}')).status).toBe(200);
    expect(ch).toEqual([['motor', 'v3', 'codex'], ['tudo', 'claude', 'inematds'], ['conta', 'codex', 'tec'], ['motor', 'ag:clima', 'claude'], ['motor', 'agendados', 'codex']]);
    for (const ruim of ['{"acao":"motor","servico":"traducao","motor":"codex"}', '{"acao":"conta","plataforma":"claude","conta":"tec"}',
      '{"acao":"motor","servico":"v3;rm -rf","motor":"claude"}', '{"acao":"motor","servico":"ag:../etc","motor":"claude"}', '{"acao":"motor","servico":"ag:","motor":"claude"}', '{"acao":"motor","servico":"v3","motor":"openrouter"}', 'nada']) {
      expect((await trocarMotor(d, ruim)).status).toBe(400);
    }
    expect(ch.length).toBe(5);
  });

  it('ajuste de uma etapa: só o que está na lista vira argumento', async () => {
    const ch: string[][] = [], d = deps(ch), ok = { acao: 'etapa', servico: 'ag:vigia-izabela', etapa: 'ficha', motor: 'claude', nivel: 'TOPO', esforco: 'low' };
    expect((await trocarMotor(d, JSON.stringify(ok))).status).toBe(200);
    expect(ch).toEqual([['etapa', 'ag:vigia-izabela', 'ficha', 'claude', 'TOPO', 'low']]);
    for (const ruim of [{ servico: 'exb' }, { servico: 'ag:../x' }, { etapa: '--x' }, { etapa: 'a b' }, { etapa: '' }, { motor: 'openrouter' }, { nivel: 'claude-opus-5-6' }, { nivel: 'IMAGEM' }, { esforco: '' }, { esforco: 'ultra' }])
      expect((await trocarMotor(d, JSON.stringify({ ...ok, ...ruim }))).status).toBe(400);
    expect(ch.length).toBe(1);
  });

  it('na 3142 o POST exige Bearer', async () => {
    const ch: string[][] = [];
    const srv = servidorPainel(deps(ch, 'segredo'));
    await new Promise<void>((r) => srv.listen(0, '127.0.0.1', r));
    const porta = (srv.address() as { port: number }).port;
    const url = `http://127.0.0.1:${porta}/api/motores/trocar`, body = '{"acao":"motor","servico":"v3","motor":"claude"}';
    try {
      expect((await fetch(url, { method: 'POST', body })).status).toBe(401);
      expect((await fetch(url, { method: 'POST', body, headers: { Authorization: 'Bearer errado' } })).status).toBe(401);
      expect((await fetch(url)).status).toBe(405);
      expect((await fetch(url, { method: 'POST', body, headers: { Authorization: 'Bearer segredo' } })).status).toBe(200);
      expect(ch).toEqual([['motor', 'v3', 'claude']]);
    } finally { srv.close(); }
  });
});

describe('tradutor, motor padrão e 7 dias (08/12/2026)', () => {
  it('troca o tradutor só dentro da lista e reescreve só as 3 linhas', async () => {
    const { mkdtempSync, mkdirSync, writeFileSync, readFileSync } = await import('node:fs');
    const { join } = await import('node:path');
    const home = mkdtempSync(join(tmpdir(), 'trad-'));
    mkdirSync(join(home, '.config/inema'), { recursive: true });
    const arq = join(home, '.config/inema/modelos.env');
    writeFileSync(arq, '# c\nINEMA_CLAUDE_TOPO=claude-opus-5-5\nINEMA_CODEX_TOPO=gpt-6.2-sol\nINEMA_CODEX_TOPO_EFFORT=high\nINEMA_TRADUCAO_MOTOR=claude\nINEMA_TRADUCAO_MODELO=claude-sonnet-5-5\nINEMA_TRADUCAO_EFFORT=\nINEMA_TRADUCAO_ENXUTO=1\n');
    const ch: string[][] = [];
    const d = { ...deps(ch), caminhos: caminhosPadrao(home, home) } as DepsPainel;
    expect((await trocarMotor(d, '{"acao":"traducao","motor":"codex","modelo":"gpt-6.2-sol","esforco":"medium"}')).status).toBe(200);
    const txt = readFileSync(arq, 'utf8');
    expect(txt).toContain('INEMA_TRADUCAO_MOTOR=codex\nINEMA_TRADUCAO_MODELO=gpt-6.2-sol\nINEMA_TRADUCAO_EFFORT=medium\nINEMA_TRADUCAO_ENXUTO=1');
    expect(txt.startsWith('# c\nINEMA_CLAUDE_TOPO=claude-opus-5-5')).toBe(true);
    for (const ruim of ['{"acao":"traducao","motor":"codex","modelo":"claude-opus-5-5","esforco":""}', '{"acao":"traducao","motor":"openrouter","modelo":"x","esforco":""}',
      '{"acao":"traducao","motor":"codex","modelo":"gpt-6.2-sol\\nINEMA_X=1","esforco":""}', '{"acao":"traducao","motor":"codex","modelo":"gpt-6.2-sol","esforco":"max"}']) {
      expect((await trocarMotor(d, ruim)).status).toBe(400);
    }
    expect(readFileSync(arq, 'utf8')).toBe(txt);
    expect(ch.length).toBe(0);
  });

  it('modelo do Codex: nível e IMAGEM pelo catálogo da conta; IMAGEM também muda o config.toml (12/12/2026)', async () => {
    const { mkdtempSync, mkdirSync, writeFileSync, readFileSync } = await import('node:fs');
    const { join } = await import('node:path');
    const home = mkdtempSync(join(tmpdir(), 'mod-'));
    mkdirSync(join(home, '.config/inema'), { recursive: true }); mkdirSync(join(home, '.codex'));
    const arq = join(home, '.config/inema/modelos.env'), toml = join(home, '.codex/config.toml');
    writeFileSync(arq, 'INEMA_CODEX_SUPER=gpt-6.2-astra\nINEMA_CODEX_IMAGEM=gpt-6.2-sol\n');
    writeFileSync(toml, 'model = "gpt-6.2-sol"\nmodel_reasoning_effort = "medium"\n[perfil.x]\nmodel = "outro"\n');
    writeFileSync(join(home, '.codex/models_cache.json'), JSON.stringify({ models: [{ slug: 'gpt-6.3-astra', visibility: 'list' }, { slug: 'gpt-reserve', visibility: 'hide' }] }));
    const d = { ...deps([]), caminhos: caminhosPadrao(home, home) } as DepsPainel;
    expect((await trocarMotor(d, '{"acao":"modelo","nivel":"SUPER","modelo":"gpt-6.3-astra"}')).status).toBe(200);
    expect(readFileSync(toml, 'utf8')).toContain('model = "gpt-6.2-sol"');
    expect((await trocarMotor(d, '{"acao":"modelo","nivel":"IMAGEM","modelo":"gpt-6.3-astra"}')).status).toBe(200);
    expect(readFileSync(arq, 'utf8')).toBe('INEMA_CODEX_SUPER=gpt-6.3-astra\nINEMA_CODEX_IMAGEM=gpt-6.3-astra\n');
    expect(readFileSync(toml, 'utf8')).toBe('model = "gpt-6.3-astra"\nmodel_reasoning_effort = "medium"\n[perfil.x]\nmodel = "outro"\n');
    expect((await trocarMotor(d, '{"acao":"critico","motor":"codex","modelo":"gpt-6.3-astra","esforco":"medium","conta":"nei"}')).status).toBe(200);
    for (const ruim of ['{"acao":"modelo","nivel":"IMAGEM","modelo":"gpt-reserve"}', '{"acao":"modelo","nivel":"OUTRO","modelo":"gpt-6.3-astra"}', '{"acao":"modelo","nivel":"IMAGEM","modelo":"x\\nY=1"}'])
      expect((await trocarMotor(d, ruim)).status).toBe(400);
  });

  it('revisor de guias pelo painel: grava INEMA_REVISOR_* e recusa fora da lista (22/12/2026)', async () => {
    const { mkdtempSync, mkdirSync, writeFileSync, readFileSync } = await import('node:fs');
    const { join } = await import('node:path');
    const home = mkdtempSync(join(tmpdir(), 'rev-'));
    mkdirSync(join(home, '.config/inema'), { recursive: true });
    const arq = join(home, '.config/inema/modelos.env');
    writeFileSync(arq, '# x\nINEMA_CRITICO_MOTOR=codex\n');
    const d = { ...deps([]), caminhos: caminhosPadrao(home, home) } as DepsPainel;
    const r = await trocarMotor(d, '{"acao":"revisor","motor":"codex","modelo":"gpt-6.3-astra","esforco":"high","conta":"nei"}');
    expect(r.status).toBe(200);
    expect(readFileSync(arq, 'utf8')).toBe('# x\nINEMA_CRITICO_MOTOR=codex\nINEMA_REVISOR_MOTOR=codex\nINEMA_REVISOR_MODELO=gpt-6.3-astra\nINEMA_REVISOR_EFFORT=high\nINEMA_REVISOR_CLAUDE_DIR=\n');
    expect((await trocarMotor(d, '{"acao":"revisor","motor":"claude","modelo":"claude-opus-5-5","esforco":"max","conta":"inematds"}')).status).toBe(200);
    expect(readFileSync(arq, 'utf8')).toContain('INEMA_REVISOR_CLAUDE_DIR=~/.claude-inematds\n');
    // Desfazer para "ninguém escolheu" tira a linha, sem gravar a de fábrica no lugar; repetir não muda nada (29/12/2026).
    for (let i = 0; i < 2; i++) expect((await trocarMotor(d, '{"acao":"revisor","motor":"claude","modelo":"claude-opus-5-5","esforco":"max","conta":"sem-escolha"}')).status).toBe(200);
    expect(readFileSync(arq, 'utf8')).toBe('# x\nINEMA_CRITICO_MOTOR=codex\nINEMA_REVISOR_MOTOR=claude\nINEMA_REVISOR_MODELO=claude-opus-5-5\nINEMA_REVISOR_EFFORT=max\n');
    expect((await trocarMotor(d, '{"acao":"revisor","motor":"claude","modelo":"claude-opus-5-5","esforco":"max"}')).status).toBe(400);
    for (const ruim of ['{"acao":"revisor","motor":"codex","modelo":"gpt-6.3-astra","esforco":"max","conta":"nei"}',
      '{"acao":"revisor","motor":"ollama","modelo":"x","esforco":"","conta":"nei"}', '{"acao":"revisor","motor":"codex","modelo":"x\\nY=1","esforco":"","conta":"nei"}',
      '{"acao":"revisor","motor":"codex","modelo":"gpt-6.3-astra","esforco":"","conta":"outra"}'])
      expect((await trocarMotor(d, ruim)).status).toBe(400);
  });

  it('recursos pelo painel: grava motor, modelo e reserva declarada; recusa fora da lista (22/12/2026)', async () => {
    const { mkdtempSync, mkdirSync, writeFileSync, readFileSync } = await import('node:fs');
    const { join } = await import('node:path');
    const home = mkdtempSync(join(tmpdir(), 'rec-'));
    mkdirSync(join(home, '.config/inema'), { recursive: true });
    const arq = join(home, '.config/inema/modelos.env');
    writeFileSync(arq, 'INEMA_TRANSCRICAO_MODELO=large-v3\nINEMA_CODEX_IMAGEM=gpt-x\n');
    const d = { ...deps([]), caminhos: caminhosPadrao(home, home) } as DepsPainel;
    const pede = (c: object) => trocarMotor(d, JSON.stringify({ acao: 'recurso', ...c }));
    expect((await pede({ recurso: 'TRANSCRICAO', principal: 'whisper-local:large-v3', reserva: 'groq:whisper-large-v3-turbo' })).status).toBe(200);
    expect((await pede({ recurso: 'IMAGEM', principal: 'codex', reserva: '' })).status).toBe(200);
    expect(readFileSync(arq, 'utf8')).toBe('INEMA_TRANSCRICAO_MODELO=large-v3\nINEMA_CODEX_IMAGEM=gpt-x\nINEMA_TRANSCRICAO_MOTOR=whisper-local\nINEMA_TRANSCRICAO_RESERVA=groq:whisper-large-v3-turbo\nINEMA_IMAGEM_MOTOR=codex\nINEMA_IMAGEM_RESERVA=\n');
    const antes = readFileSync(arq, 'utf8');
    for (const ruim of [{ recurso: 'OUTRO', principal: 'codex', reserva: '' }, { recurso: 'constructor', principal: 'x', reserva: '' }, { recurso: 'IMAGEM', principal: 'agnes:x', reserva: '' },
      { recurso: 'TRANSCRICAO', principal: 'whisper-local:large-v3', reserva: 'whisper-local:large-v3' }, { recurso: 'VIDEO', principal: 'agnes:agnes-video-2.5-flash', reserva: 'agnes:agnes-video-2.5-flash' },
      { recurso: 'IMAGEM', principal: 'codex', reserva: 'x\nY=1' }])
      expect((await pede(ruim)).status).toBe(400);
    expect(readFileSync(arq, 'utf8')).toBe(antes);
    // principal + reserva nos três recursos (Nei, 22/12/2026)
    for (const bom of [{ recurso: 'TRANSCRICAO', principal: 'groq:whisper-large-v3-turbo', reserva: 'gemini:gemini-transcribe-1' },
      { recurso: 'IMAGEM', principal: 'codex', reserva: 'agnes:agnes-image-2.1-flash' }, { recurso: 'VIDEO', principal: 'agnes:agnes-video-2.5-flash', reserva: 'kling:kling-v2_6' }])
      expect((await pede(bom)).status).toBe(200);
    expect(readFileSync(arq, 'utf8')).toContain('INEMA_VIDEO_RESERVA=kling:kling-v2_6\n');
    expect((await pede({ recurso: 'DECISAO', principal: 'gemini:gemini-decision-2', reserva: 'jev:latest' })).status).toBe(200);
    expect(readFileSync(arq, 'utf8')).toContain('INEMA_DECISAO_MOTOR=gemini\nINEMA_DECISAO_MODELO=gemini-decision-2\nINEMA_DECISAO_RESERVA=jev:latest\n');
  });

  it('destino das mensagens: grava só a chave do tipo e recusa fora da lista (30/12/2026)', async () => {
    const { mkdtempSync, mkdirSync, writeFileSync, readFileSync } = await import('node:fs');
    const { join } = await import('node:path');
    const { lerBotErro, destinosAtuais } = await import('../config/bot-erro.js');
    const home = mkdtempSync(join(tmpdir(), 'boterro-'));
    mkdirSync(join(home, '.config/inema'), { recursive: true });
    const arq = join(home, '.config/inema/modelos.env');
    writeFileSync(arq, 'INEMA_IMAGEM_MOTOR=codex\n');
    expect(lerBotErro(arq)).toBe('v3');
    const d = { ...deps([]), caminhos: caminhosPadrao(home, home) } as DepsPainel;
    const pede = (tipo: string, bot: string) => trocarMotor(d, JSON.stringify({ acao: 'destino', tipo, bot }));
    expect((await pede('AVISO', 'v2')).status).toBe(200);
    expect((await pede('VIDEO', 'ytbot')).status).toBe(200);
    expect(readFileSync(arq, 'utf8')).toBe('INEMA_IMAGEM_MOTOR=codex\nINEMA_ERRO_BOT=v2\nINEMA_ENTREGA_BOT=ytbot\n');
    expect(lerBotErro(arq)).toBe('v2');
    for (const [t, b] of [['AVISO', ''], ['AVISO', 'ytbot'], ['VIDEO', 'v9'], ['constructor', 'v2'], ['OUTRO', 'v2'], ['AVISO', 'v2\nX=1']]) expect((await pede(t, b)).status).toBe(400);
    expect((await pede('AVISO', 'v3')).status).toBe(200);
    expect(lerBotErro(arq)).toBe('v3');
    expect(destinosAtuais({ INEMA_ENTREGA_BOT: 'ytbot' }).map((x) => [x.id, x.atual, x.gravado])).toEqual([['AVISO', 'v3', false], ['VIDEO', 'ytbot', true]]);
  });

  it('imagem por skill: grava só a linha da skill, vazio volta ao padrão, recusa fora da lista (22/12/2026)', async () => {
    const { mkdtempSync, mkdirSync, writeFileSync, readFileSync } = await import('node:fs');
    const { join } = await import('node:path');
    const home = mkdtempSync(join(tmpdir(), 'uso-'));
    mkdirSync(join(home, '.config/inema'), { recursive: true });
    const arq = join(home, '.config/inema/modelos.env');
    writeFileSync(arq, 'INEMA_IMAGEM_MOTOR=codex\n');
    const d = { ...deps([]), caminhos: caminhosPadrao(home, home) } as DepsPainel;
    const pede = (c: object) => trocarMotor(d, JSON.stringify({ acao: 'uso_imagem', ...c }));
    expect((await pede({ uso: 'FILME', motor: 'agnes' })).status).toBe(200);
    expect(readFileSync(arq, 'utf8')).toBe('INEMA_IMAGEM_MOTOR=codex\nINEMA_IMAGEM_MOTOR__FILME=agnes\n');
    for (const ruim of [{ uso: 'OUTRA', motor: 'agnes' }, { uso: 'constructor', motor: 'agnes' }, { uso: 'FILME', motor: 'kling' }, { uso: 'FILME', motor: 'agnes\nX=1' }])
      expect((await pede(ruim)).status).toBe(400);
    expect((await pede({ uso: 'FILME', motor: '' })).status).toBe(200);
    expect(readFileSync(arq, 'utf8')).toBe('INEMA_IMAGEM_MOTOR=codex\nINEMA_IMAGEM_MOTOR__FILME=\n');
  });

  it('modelo do Claude por nível: lista do modelos.env, vai e volta entre 5.5 e 5.6, resto intacto', async () => {
    const { mkdtempSync, mkdirSync, writeFileSync, readFileSync } = await import('node:fs');
    const { join } = await import('node:path');
    const home = mkdtempSync(join(tmpdir(), 'modc-'));
    mkdirSync(join(home, '.config/inema'), { recursive: true });
    const arq = join(home, '.config/inema/modelos.env'), txt = '# x\nINEMA_CLAUDE_TOPO=claude-opus-5-6\nINEMA_CLAUDE_TOPO_EFFORT=medium\nINEMA_CLAUDE_OPCOES=claude-opus-5-6,claude-opus-5-5,claude-novo-9\n';
    writeFileSync(arq, txt);
    const d = { ...deps([]), caminhos: caminhosPadrao(home, home) } as DepsPainel;
    const troca = async (nivel: string, modelo: string) => (await trocarMotor(d, JSON.stringify({ acao: 'modelo_claude', nivel, modelo }))).status;
    expect(await troca('TOPO', 'claude-opus-5-5')).toBe(200);
    expect(readFileSync(arq, 'utf8')).toBe(txt.replace('TOPO=claude-opus-5-6', 'TOPO=claude-opus-5-5'));
    expect(await troca('TOPO', 'claude-opus-5-6')).toBe(200);
    expect(readFileSync(arq, 'utf8')).toBe(txt);
    expect(await troca('MENOR', 'claude-novo-9')).toBe(200);
    for (const [n, m] of [['IMAGEM', 'claude-opus-5-5'], ['TOPO', 'claude-sonnet-5-5'], ['TOPO', 'gpt-6.2-sol'], ['TOPO', 'claude-opus-5-5\nX=1'], ['TOPO', 'claude-opus-5-6,claude-opus-5-5']]) expect(await troca(n, m)).toBe(400);
    writeFileSync(arq, 'INEMA_CLAUDE_TOPO=claude-opus-5-6\n');
    expect(await troca('TOPO', 'claude-opus-5-5')).toBe(200);
  });

  it('lê o motor padrão do Claude e do Codex', async () => {
    const { mkdtempSync, writeFileSync } = await import('node:fs');
    const { join } = await import('node:path');
    const { padraoClaude, padraoCodex } = await import('./fontes/motores.js');
    const dir = mkdtempSync(join(tmpdir(), 'pad-'));
    writeFileSync(join(dir, 'settings.json'), JSON.stringify({ model: 'opus', effortLevel: 'low', modelSettings: { 'claude-opus-5-5': { effortLevel: 'medium' }, 'claude-sonnet-5-5': {} } }));
    writeFileSync(join(dir, 'config.toml'), 'model = "gpt-6.2-sol"\nmodel_reasoning_effort = "medium"\n[perfil.x]\nmodel = "outro"\n');
    expect(padraoClaude(dir)).toEqual({ modelo: 'opus', id: 'claude-opus-5-5', esforco: 'medium' });
    expect(padraoCodex(dir)).toEqual({ modelo: 'gpt-6.2-sol', esforco: 'medium' });
  });

  it('soma os últimos 7 dias por dia, motor e projeto', async () => {
    const { semana } = await import('./fontes/motores.js');
    const agora = Date.parse('2026-12-08T12:00:00') / 1000;
    const e = (diasAtras: number, status: string, projeto = 'p') => ({ data: '', t: agora - diasAtras * 86400, etapa: 'e', motor: 'claude', modelo: 'm', esforco: '', status, projeto });
    const r = semana([e(10, 'ok'), e(6, 'ok'), e(1, 'erro', 'q'), e(0, 'ok'), e(0, 'ok')], agora);
    expect(r.por_dia_7d.length).toBe(7);
    expect(r.por_dia_7d[6]).toEqual({ dia: '2026-12-08', ok: 2, erro: 0 });
    expect(r.execucoes_7d).toEqual([{ motor: 'claude · m', ok: 3, erro: 1 }]);
    expect(r.projetos_7d[0]).toEqual({ projeto: 'p', ok: 3, erro: 0 });
  });
});
