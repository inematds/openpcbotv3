import { mkdirSync, mkdtempSync, utimesSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import { CONTA_PARADA_S, coletarCreditos, descobrirContasClaude, diasAte, emailCodex, lerLimitesClaude, rotuloConta } from './fontes/creditos.js';
import { caminhosPadrao, type DepsPainel } from './tipos.js';
import { Cache, type Executor } from './util.js';

const AGORA = Math.floor(new Date('2026-11-20T23:00:00').getTime() / 1000);
const semExec: Executor = async () => ({ ok: false, stdout: '', stderr: '', codigo: null, erro: 'ausente' });
const uid = process.getuid?.() ?? 1000;
const jwt = (payload: object) => `x.${Buffer.from(JSON.stringify(payload)).toString('base64url')}.y`;

describe('cotas por conta', () => {
  it('conta sem leitura há mais de 7 dias some (fora do ar)', async () => {
    const home = mkdtempSync(join(tmpdir(), 'cotas-parada-'));
    const cx = join(home, '.codex', 'sessions', '2026', '10', '01');
    mkdirSync(cx, { recursive: true });
    const arq = join(cx, 's.jsonl');
    writeFileSync(arq, JSON.stringify({ payload: { rate_limits: { primary: { used_percent: 5, window_minutes: 10080, resets_at: AGORA + 86400 } } } }) + '\n');
    const velho = AGORA - 8 * 86400; utimesSync(arq, velho, velho);
    const caminhos = caminhosPadrao(home, home);
    caminhos.ccLimitesPasta = mkdtempSync(join(tmpdir(), 'cotas-vazio2-'));
    const d = { versao: 't', caminhos, exec: semExec, agora: () => AGORA, cache: new Cache(), concorrenciaV3: {}, fetch: fetch, sitesLigado: false } as unknown as DepsPainel;
    expect((await coletarCreditos(d)).dados.contas).toEqual([]);
  });

  it('Codex sem créditos não mostra leitura antiga, e duas pastas do mesmo login viram um cartão', async () => {
    const home = mkdtempSync(join(tmpdir(), 'cotas-barrado-'));
    const auth = JSON.stringify({ tokens: { id_token: jwt({ email: 'a@b.c' }), account_id: '1' } });
    const grava = (pasta: string, nome: string, rl: object, ha: number) => {
      const dir = join(home, pasta, 'sessions', '2026', '11', '20');
      mkdirSync(dir, { recursive: true });
      writeFileSync(join(home, pasta, 'auth.json'), auth);
      writeFileSync(join(dir, nome), JSON.stringify({ payload: { rate_limits: rl } }) + '\n');
      utimesSync(join(dir, nome), AGORA - ha, AGORA - ha);
    };
    const boa = { primary: { used_percent: 35, window_minutes: 10080, resets_at: AGORA + 86400 }, rate_limit_reached_type: null };
    grava('.codex', 'a.jsonl', boa, 7200);
    grava('.codex-2', 'b.jsonl', { primary: null, rate_limit_reached_type: 'workspace_owner_credits_depleted' }, 60);
    const ler = async () => {
      const caminhos = caminhosPadrao(home, home);
      caminhos.ccLimitesPasta = mkdtempSync(join(tmpdir(), 'cotas-vazio3-'));
      const d = { versao: 't', caminhos, exec: semExec, agora: () => AGORA, cache: new Cache(), concorrenciaV3: {}, fetch: fetch, sitesLigado: false } as unknown as DepsPainel;
      return (await coletarCreditos(d)).dados.contas;
    };
    let contas = await ler();
    expect(contas.map((c) => c.limites.map((l) => [l.nome, l.pct]))).toEqual([[['Sem créditos', 100]]]);
    grava('.codex-2', 'c.jsonl', { ...boa, primary: { ...boa.primary, used_percent: 0 } }, 1); // resetou
    contas = await ler();
    expect(contas.map((c) => c.limites.map((l) => [l.nome, l.pct]))).toEqual([[['Semana', 0]]]);
  });

  it('Codex no limite do plano (bloco sem primary) mostra 100% e a hora de volta', async () => {
    const home = mkdtempSync(join(tmpdir(), 'cotas-limite-'));
    const dir = join(home, '.codex', 'sessions', '2026', '11', '20');
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(home, '.codex', 'auth.json'), '{}');
    const arq = join(dir, 'a.jsonl');
    writeFileSync(arq, [{ payload: { rate_limits: { primary: null, rate_limit_reached_type: null } } },
      { payload: { error: { message: 'You’ve hit your usage limit. Try again at Nov 26th, 2026 2:14 AM.', codex_error_info: 'usage_limit_exceeded' } } }].map((l) => JSON.stringify(l)).join('\n') + '\n');
    utimesSync(arq, AGORA - 60, AGORA - 60);
    const caminhos = caminhosPadrao(home, home);
    caminhos.ccLimitesPasta = mkdtempSync(join(tmpdir(), 'cotas-vazio4-'));
    const d = { versao: 't', caminhos, exec: semExec, agora: () => AGORA, cache: new Cache(), concorrenciaV3: {}, fetch: fetch, sitesLigado: false } as unknown as DepsPainel;
    const [conta] = (await coletarCreditos(d)).dados.contas;
    expect(conta.limites).toEqual([{ nome: 'Limite atingido', pct: 100, reset_em: Math.floor(new Date('2026-11-26T02:15:00').getTime() / 1000), dias: 6 }]);
  });

  it('diasAte conta dias de calendário até o reset', () => {
    expect(diasAte(null, AGORA)).toBeNull();
    expect(diasAte(AGORA + 3600, AGORA)).toBe(1); // 23:00 + 1 h = amanhã 00:00
    expect(diasAte(AGORA - 7200, AGORA)).toBe(0);
    expect(diasAte(Math.floor(new Date('2026-11-26T11:00:00').getTime() / 1000), AGORA)).toBe(6);
  });

  it('rotuloConta encurta o e-mail e usa a reserva sem e-mail', () => {
    expect(rotuloConta('nei.maldaner2014@gmail.com', 'x')).toBe('nei');
    expect(rotuloConta('inematds@gmail.com', 'x')).toBe('inematds');
    expect(rotuloConta(null, 'padrão')).toBe('padrão');
  });

  it('emailCodex lê só o payload do id_token e aguenta lixo', () => {
    expect(emailCodex({ tokens: { id_token: jwt({ email: 'a@b.c' }) } })).toBe('a@b.c');
    expect(emailCodex({ tokens: { id_token: 'quebrado' } })).toBeNull();
    expect(emailCodex(null)).toBeNull();
  });

  it('descobrirContasClaude acha um cache por pasta de login e ignora o resto', () => {
    const t = mkdtempSync(join(tmpdir(), 'cotas-'));
    for (const n of [`cc_limits_${uid}.json`, `cc_limits_${uid}_.claude-inematds.json`, `cc_limits_${uid + 1}.json`, 'cc_usage_1000.txt'])
      writeFileSync(join(t, n), '{}');
    const r = descobrirContasClaude(t, uid, '/home/x');
    expect(r.map((c) => c.cfg)).toEqual(['/home/x/.claude.json', '/home/x/.claude-inematds/.claude.json']);
    expect(r.map((c) => c.reserva)).toEqual(['padrão', 'inematds']);
  });

  it('coletarCreditos lista as duas contas do Claude e a do Codex com os dias', async () => {
    const home = mkdtempSync(join(tmpdir(), 'cotas-home-'));
    const tmp = mkdtempSync(join(tmpdir(), 'cotas-tmp-'));
    const reset = new Date('2026-11-26T11:00:00').toISOString();
    const lim = (p: number) => JSON.stringify({ limits: [{ kind: 'weekly_all', percent: p, resets_at: reset }, { kind: 'session', percent: 10, resets_at: reset }] });
    writeFileSync(join(tmp, `cc_limits_${uid}.json`), lim(30));
    writeFileSync(join(tmp, `cc_limits_${uid}_.claude-inematds.json`), lim(4));
    writeFileSync(join(home, '.claude.json'), JSON.stringify({ oauthAccount: { emailAddress: 'nei.maldaner2014@x.com' } }));
    mkdirSync(join(home, '.claude-inematds'));
    writeFileSync(join(home, '.claude-inematds', '.claude.json'), JSON.stringify({ oauthAccount: { emailAddress: 'inematds@x.com' } }));
    const cx = join(home, '.codex', 'sessions', '2026', '11', '20');
    mkdirSync(cx, { recursive: true });
    writeFileSync(join(cx, 's.jsonl'), JSON.stringify({ payload: { rate_limits: { primary: { used_percent: 12, window_minutes: 300, resets_at: AGORA + 1800 }, plan_type: 'pro' } } }) + '\n');
    writeFileSync(join(home, '.codex', 'auth.json'), JSON.stringify({ tokens: { id_token: jwt({ email: 'nei.maldaner2014@x.com' }) } }));
    const caminhos = caminhosPadrao(home, home);
    caminhos.ccLimites = join(tmp, `cc_limits_${uid}.json`);
    caminhos.ccLimitesPasta = tmp;
    const d = { versao: 't', caminhos, exec: semExec, agora: () => AGORA, cache: new Cache(), concorrenciaV3: {}, fetch: fetch, sitesLigado: false } as unknown as DepsPainel;
    const { dados } = await coletarCreditos(d);
    expect(dados.contas.map((c) => `${c.servico} ${c.conta}`)).toEqual(['Claude nei', 'Claude inematds', 'Codex nei']);
    expect(dados.contas[0].limites[0]).toMatchObject({ nome: 'Semana (todos)', pct: 30, dias: 6 });
    expect(dados.contas[0].limites[1]).toMatchObject({ nome: '5 horas', dias: null }); // 5 h mostra a hora, não dias
    expect(dados.contas[2].limites[0]).toMatchObject({ nome: 'Janela de 5 h', pct: 12, dias: 0 });
    expect(dados.contas[2].plano).toBe('pro');
    expect(dados.claude.limites[0].pct).toBe(30); // campo antigo continua
  });

  it('conta do Claude sem leitura ou parada há mais de 7 dias aparece como parada, na mesma ordem (29/12/2026)', async () => {
    const home = mkdtempSync(join(tmpdir(), 'cotas-home4-')), tmp = mkdtempSync(join(tmpdir(), 'cotas-tmp4-'));
    writeFileSync(join(home, '.claude.json'), JSON.stringify({ oauthAccount: { emailAddress: 'nei.maldaner2014@x.com' } }));
    for (const n of ['.claude-inematds', '.claude-mem', '.claude-outra']) mkdirSync(join(home, n));
    writeFileSync(join(home, '.claude-outra', '.claude.json'), JSON.stringify({ oauthAccount: { emailAddress: 'outra@x.com' } }));  // login que a troca não aceita
    writeFileSync(join(home, '.claude-inematds', '.claude.json'), JSON.stringify({ oauthAccount: { emailAddress: 'inematds@x.com' } }));
    writeFileSync(join(home, '.claude-mem', '.claude.json'), '{}');  // pasta sem login não é conta
    const caminhos = caminhosPadrao(home, home);
    caminhos.ccLimitesPasta = tmp; caminhos.ccLimites = join(tmp, `cc_limits_${uid}.json`);
    const ler = async (agora: number) => (await coletarCreditos({ versao: 't', caminhos, exec: semExec, agora: () => agora, cache: new Cache(), concorrenciaV3: {}, fetch, sitesLigado: false } as unknown as DepsPainel)).dados.contas;
    const agora = Math.floor(Date.now() / 1000);
    expect((await ler(agora)).map((c) => [c.conta, c.parada, c.padrao, c.limites.length, c.trocavel])).toEqual([['nei', true, true, 0, true], ['inematds', true, false, 0, true], ['outra', true, false, 0, false]]);
    writeFileSync(join(tmp, `cc_limits_${uid}_.claude-inematds.json`), JSON.stringify({ limits: [{ kind: 'weekly_all', percent: 4 }] }));
    writeFileSync(join(tmp, `cc_limits_${uid}.json`), '{"limits":[null]}');  // cache sem nada que sirva
    expect((await ler(agora)).map((c) => [c.conta, !!c.parada])).toEqual([['nei', true], ['inematds', false], ['outra', true]]);
    const velha = (await ler(agora + CONTA_PARADA_S + 60)).find((c) => c.conta === 'inematds');
    expect(velha).toMatchObject({ parada: true, limites: [] }); expect(velha!.idade_s).toBeGreaterThan(CONTA_PARADA_S);
  });

  it('login com o mesmo apelido não some, e botão de troca só com pasta e nome certos (29/12/2026)', async () => {
    const home = mkdtempSync(join(tmpdir(), 'cotas-home5-')), tmp = mkdtempSync(join(tmpdir(), 'cotas-tmp5-'));
    const grava = (dir: string, email: string) => { if (dir) mkdirSync(join(home, dir), { recursive: true }); writeFileSync(join(home, dir, '.claude.json'), JSON.stringify({ oauthAccount: { emailAddress: email } })); };
    const caminhos = caminhosPadrao(home, home); caminhos.ccLimitesPasta = tmp; caminhos.ccLimites = join(tmp, `cc_limits_${uid}.json`);
    const ler = async () => (await coletarCreditos({ versao: 't', caminhos, exec: semExec, agora: () => AGORA, cache: new Cache(), concorrenciaV3: {}, fetch, sitesLigado: false } as unknown as DepsPainel)).dados.contas.map((c) => [c.conta, c.trocavel]);
    grava('', 'nei.maldaner2014@x.com'); grava('.claude-extra', 'nei.outro@x.com'); grava('.claude-inematds', 'inematds@x.com');
    expect(await ler()).toEqual(expect.arrayContaining([['nei', true], ['nei (extra)', false], ['inematds', true]]));
    expect((await ler()).length).toBe(3);
    grava('', 'outra@x.com');
    expect(await ler()).toEqual(expect.arrayContaining([['outra', false], ['nei', false]]));
  });

  it('janela do Codex que já passou aparece zerada', async () => {
    const home = mkdtempSync(join(tmpdir(), 'cotas-home2-'));
    const cx = join(home, '.codex', 'sessions', '2026', '10', '01');
    mkdirSync(cx, { recursive: true });
    writeFileSync(join(cx, 's.jsonl'), JSON.stringify({ payload: { rate_limits: { primary: { used_percent: 40, window_minutes: 10080, resets_at: AGORA - 86400 * 20 } } } }) + '\n');
    const caminhos = caminhosPadrao(home, home);
    caminhos.ccLimitesPasta = mkdtempSync(join(tmpdir(), 'cotas-vazio-'));
    const d = { versao: 't', caminhos, exec: semExec, agora: () => AGORA, cache: new Cache(), concorrenciaV3: {}, fetch: fetch, sitesLigado: false } as unknown as DepsPainel;
    const { dados } = await coletarCreditos(d);
    expect(dados.contas[0].limites[0]).toMatchObject({ nome: 'Semana (zerou)', pct: 0, dias: null });
  });

  it('plano Plus: lê a semana da janela secundária (o inematec ficava sem data de zerar)', async () => {
    const home = mkdtempSync(join(tmpdir(), 'cotas-home3-'));
    const cx = join(home, '.codex', 'sessions', '2026', '10', '01');
    mkdirSync(cx, { recursive: true });
    writeFileSync(join(cx, 's.jsonl'), JSON.stringify({ payload: { rate_limits: { primary: { used_percent: 0, window_minutes: 300, resets_at: AGORA - 3600 }, secondary: { used_percent: 77, window_minutes: 10080, resets_at: AGORA + 86400 } } } }) + '\n');
    const caminhos = caminhosPadrao(home, home);
    caminhos.ccLimitesPasta = mkdtempSync(join(tmpdir(), 'cotas-vazio3-'));
    const d = { versao: 't', caminhos, exec: semExec, agora: () => AGORA, cache: new Cache(), concorrenciaV3: {}, fetch: fetch, sitesLigado: false } as unknown as DepsPainel;
    const { dados } = await coletarCreditos(d);
    expect(dados.contas[0].limites[0]).toMatchObject({ nome: 'Semana', pct: 77, reset_em: AGORA + 86400 });
    expect(dados.contas[0].limites[1]).toMatchObject({ nome: 'Janela de 5 h (zerou)', pct: 0 });
  });
});

describe('janela de 5 horas do Claude', () => {
  it('five_hour null (sem uso na janela) vira 5 horas 0%', () => {
    const l = lerLimitesClaude({ five_hour: null, limits: [{ kind: 'weekly_all', percent: 19, resets_at: '2026-12-05T10:00:00Z' }] });
    expect(l.map((x) => x.nome)).toEqual(['Semana (todos)', '5 horas']);
    expect(l[1]).toMatchObject({ pct: 0, reset_em: null });
  });
  it('não duplica quando a sessão já veio na lista', () => {
    const l = lerLimitesClaude({ five_hour: { utilization: 89 }, limits: [{ kind: 'session', percent: 89 }, { kind: 'weekly_all', percent: 72 }] });
    expect(l.filter((x) => x.nome === '5 horas')).toHaveLength(1);
  });
});
