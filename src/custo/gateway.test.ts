import { describe, expect, it } from 'vitest';
import Database from 'better-sqlite3';

import { aplicarMigrations } from '../db/migrations.js';
import { OLLAMA_DEFAULT, PRECOS_DEFAULT } from '../config/yaml.js';
import { GestorOllama } from '../ollama/gestor.js';
import type { Provedor } from '../provedores/tipos.js';
import { GatewayLLM } from './gateway.js';
import { Orcamento } from './orcamento.js';
import { calcularCusto } from './precos.js';
import { RegistroCusto } from './registro.js';
import { FakeRunner } from '../fila/runner.js';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { RECUSA_CLAUDE } from '../fila/cota.test.js';

function fake(nome: Provedor['nome'], tokensOut = 10, custo?: number): Provedor & { chamadas: number } {
  const p = { nome, chamadas: 0, async chamar() { p.chamadas += 1; return { texto: `resp-${nome}`, tokensIn: 100, tokensOut, custoUsdInformado: custo }; } };
  return p;
}

function montar(o: { ram?: number; residente?: boolean; mensal?: number; gastoInicial?: number } = {}) {
  const db = new Database(':memory:');
  let t = 1_700_000_000;
  aplicarMigrations(db, () => t);
  const registro = new RegistroCusto(db, () => t);
  const orcamento = new Orcamento(registro, { mensal_usd: o.mensal ?? 50, aviso_pct: 70, trava_pct: 100 });
  const ps = o.residente === false ? [] : [{ name: 'qwen3.8:27b', size: 17e9 }];
  const ollama = new GestorOllama({ url: 'http://x', config: OLLAMA_DEFAULT, lerRamFn: () => ({ totalGb: 119, disponivelGb: o.ram ?? 60, swapUsadoGb: 0 }), fetchFn: (async () => new Response(JSON.stringify({ models: ps }))) as typeof fetch });
  if (o.gastoInicial) registro.gravar({ provedor: 'openrouter', modelo: 'x', tier: 'premium', tokensIn: 0, tokensOut: 0, custoUsd: o.gastoInicial, latenciaMs: 1, ok: true });
  const local = fake('ollama'); const barato = fake('openrouter', 10, 0.002);
  const gw = new GatewayLLM({ provedores: { ollama: local, openrouter: barato }, precos: PRECOS_DEFAULT, registro, orcamento, ollama, decisao: () => ({ principal: { motor: 'jev', modelo: 'latest' } }) });
  return { gw, registro, local, barato, avancar: (s: number) => { t += s; } };
}

describe('gateway — único ponto de chamada de LLM', () => {
  const ctxCodex = { prompt: 'teste', cwd: '/tmp', vars: {}, perfil: { motor: 'codex', modelo: 'gpt-6.1-sol', esforco: 'medium' }, chamada: { jobId: 1, chatId: 'teste', agente: 'lead' } };
  it('registra uso Codex sem cobrar API mesmo com orçamento esgotado', async () => {
    const { gw, registro, barato } = montar({ mensal: 0 });
    const bruto = [
      { type: 'item.completed', item: { type: 'agent_message', text: 'feito' } },
      { type: 'turn.completed', usage: { input_tokens: 100, output_tokens: 7 } },
    ].map(e => JSON.stringify(e)).join('\n');
    const base = new FakeRunner({ respostas: [bruto] });
    expect(await gw.runnerAssinatura(base).iniciar(ctxCodex).aguardar()).toBe(bruto);
    expect(registro.hoje()).toMatchObject({ chamadas: 1, tokensIn: 100, tokensOut: 7 });
    expect(registro.mesPago().chamadas).toBe(0);
    expect(barato.chamadas).toBe(0);
  });
  it('falha de cota Codex é erro, não resultado concluído nem fallback pago', async () => {
    const { gw, registro, barato } = montar();
    const base = new FakeRunner({ respostas: [JSON.stringify({ type: 'turn.failed', error: { message: 'usage limit' } })] });
    await expect(gw.runnerAssinatura(base).iniciar(ctxCodex).aguardar()).rejects.toThrow(/usage limit/);
    expect(registro.hoje().chamadas).toBe(1);
    expect(barato.chamadas).toBe(0);
    expect(base.chamadas).toHaveLength(1);
  });
  it('o gateway preserva cancelamento e limpeza do processo', async () => {
    const { gw } = montar();
    const base = new FakeRunner({ travar: true });
    const exec = gw.runnerAssinatura(base).iniciar(ctxCodex);
    const p = exec.aguardar();
    await exec.cancelar();
    await expect(p).rejects.toThrow(/cancelado/);
    await exec.limpar();
    expect(base.cancelamentos).toBe(1);
    expect(base.limpezas).toBe(1);
  });
  it('toda chamada é registrada, inclusive Ollama com custo 0', async () => {
    const { gw, registro, local } = montar();
    const r = await gw.chamar({ tier: 'local', mensagens: [{ role: 'user', content: 'oi' }], agente: 't' });
    expect(r.custoUsd).toBe(0);
    expect(local.chamadas).toBe(1);
    expect(registro.hoje()).toMatchObject({ chamadas: 1, tokensIn: 100, tokensOut: 10 });
  });

  it('usa o custo informado pelo OpenRouter quando existe', async () => {
    const { gw, registro } = montar();
    const r = await gw.chamar({ tier: 'barato', mensagens: [], motivoTier: 'teste' });
    expect(r.custoUsd).toBe(0.002);
    expect(registro.mes().custoUsd).toBeCloseTo(0.002);
  });

  it('trava dura: orçamento esgotado rebaixa barato → local', async () => {
    const { gw, local, barato } = montar({ mensal: 1, gastoInicial: 1.5 });
    const r = await gw.chamar({ tier: 'barato', mensagens: [] });
    expect(r.tier).toBe('local');
    expect(r.rebaixado).toMatch(/esgotado/);
    expect(barato.chamadas).toBe(0);
    expect(local.chamadas).toBe(1);
  });

  it('custo de assinatura (claude-cli) fica no registro mas não trava o orçamento', async () => {
    const { gw, registro, barato } = montar({ mensal: 1 });
    registro.gravar({ provedor: 'claude-cli', modelo: 'claude-opus-5-5', tier: 'premium', tokensIn: 0, tokensOut: 0, custoUsd: 5, latenciaMs: 1, ok: true });
    expect(registro.mes().custoUsd).toBe(5);
    expect(registro.mesPago().custoUsd).toBe(0);
    const r = await gw.chamar({ tier: 'barato', mensagens: [] });
    expect(r.tier).toBe('barato');
    expect(barato.chamadas).toBe(1);
  });

  it('sem RAM para o modelo local não residente → cai para barato (nunca carrega)', async () => {
    const { gw, local, barato } = montar({ ram: 12, residente: false });
    const r = await gw.chamar({ tier: 'local', mensagens: [] });
    expect(r.tier).toBe('barato');
    expect(local.chamadas).toBe(0);
    expect(barato.chamadas).toBe(1);
  });

  it('sem RAM e orçamento travado → erro explícito, sem chamar ninguém', async () => {
    const { gw, local, barato } = montar({ ram: 12, residente: false, mensal: 1, gastoInicial: 2 });
    await expect(gw.chamar({ tier: 'local', mensagens: [] })).rejects.toThrow(/não pode carregar/);
    expect(local.chamadas + barato.chamadas).toBe(0);
  });

  it('falha do provedor fica registrada com ok=0 e propaga', async () => {
    const { gw, registro } = montar();
    const quebrado: Provedor = { nome: 'openrouter', async chamar() { throw new Error('502'); } };
    const gw2 = new GatewayLLM({ ...(gw as unknown as { o: ConstructorParameters<typeof GatewayLLM>[0] }).o, provedores: { openrouter: quebrado } });
    await expect(gw2.chamar({ tier: 'barato', mensagens: [] })).rejects.toThrow('502');
    expect(registro.hoje().chamadas).toBe(1);
  });
});

describe('orçamento — alertas por transição', () => {
  it('avisa a 70 % uma vez e trava a 100 % uma vez', () => {
    const { registro } = montar();
    const o = new Orcamento(registro, { mensal_usd: 10, aviso_pct: 70, trava_pct: 100 });
    expect(o.alertaPendente()).toBeNull();
    registro.gravar({ provedor: 'openrouter', modelo: 'x', tier: 'premium', tokensIn: 0, tokensOut: 0, custoUsd: 7.5, latenciaMs: 1, ok: true });
    expect(o.alertaPendente()?.chave).toBe('orcamento.aviso');
    expect(o.alertaPendente()).toBeNull();
    registro.gravar({ provedor: 'openrouter', modelo: 'x', tier: 'premium', tokensIn: 0, tokensOut: 0, custoUsd: 3, latenciaMs: 1, ok: true });
    expect(o.alertaPendente()?.chave).toBe('orcamento.trava');
    expect(o.avaliar('premium').permitido).toBe(false);
    expect(o.avaliar('local').permitido).toBe(true);
  });
});

describe('preços', () => {
  it('calcula por 1M tokens e Ollama é zero', () => {
    expect(calcularCusto(PRECOS_DEFAULT, 'openrouter', 'anthropic/claude-haiku-4.5', 1_000_000, 100_000)).toBeCloseTo(1.5);
    expect(calcularCusto(PRECOS_DEFAULT, 'ollama', 'qwen3.8:27b', 1e6, 1e6)).toBe(0);
    expect(calcularCusto(PRECOS_DEFAULT, 'anthropic', 'claude-sonnet-5', 1000, 1000)).toBeCloseTo(0.012);
  });
});

describe('gateway Jev — orçamento e custo',()=>{
  const pedido={state:{mensagem:'teste'},questions:{rota:{type:'choice' as const,instructions:'rota?',criteria:{direto:'direto',incerto:'incerto'}}}};
  it('contabiliza custo real e modelo resolvido sem chamar chat',async()=>{
    const {gw,registro,barato}=montar();
    Object.assign(barato,{decidirJev:async()=>({modelo:'typesafe/jev-resolvido',answers:{},tokensIn:100,tokensOut:20,custoUsdInformado:.0000042})});
    const r=await gw.decidirJev(pedido);
    expect(r.custoUsdInformado).toBe(.0000042);expect(registro.hoje().custoUsd).toBeCloseTo(.0000042,10);expect(barato.chamadas).toBe(0);
  });
  it('orçamento bloqueado não chama Jev nem substitui por chat local',async()=>{
    const {gw,local,barato}=montar({mensal:1,gastoInicial:2});
    let chamadas=0;Object.assign(barato,{decidirJev:async()=>{chamadas++;throw new Error('não deveria chamar');}});
    await expect(gw.decidirJev(pedido)).rejects.toThrow('esgotado');expect(chamadas).toBe(0);expect(local.chamadas+barato.chamadas).toBe(0);
  });
  it('falha de decisão gera registro de chamada sem vazar erro externo',async()=>{
    const {gw,registro,barato}=montar();Object.assign(barato,{decidirJev:async()=>{throw new Error('segredo');}});
    await expect(gw.decidirJev(pedido)).rejects.toThrow('custo não confirmado');expect(registro.hoje().chamadas).toBe(1);
  });
});

describe('gateway — trava de cota da assinatura', () => {
  const ctxClaude = (dir: string) => ({ prompt: 'teste', cwd: '/tmp', vars: { INEMA_COTA_DB: join(dir, 's.sqlite'), CLAUDE_CONFIG_DIR: '/x/.claude' },
    perfil: { motor: 'claude', modelo: 'opus', esforco: 'low' }, chamada: { jobId: 1, chatId: 'teste', agente: 'lead' } });
  it('recusa real do Claude grava a trava e a próxima chamada nem abre o programa', async () => {
    const { gw } = montar();
    const dir = mkdtempSync(join(tmpdir(), 'gw-cota-'));
    let aberturas = 0;
    const base = { nome: 'claude', iniciar: () => { aberturas += 1; return {
      aguardar: async () => { throw Object.assign(new Error('claude saiu com código 1: '), { saida: RECUSA_CLAUDE }); },
      cancelar: async () => {}, limpar: async () => {} }; } };
    const r = gw.runnerAssinatura(base);
    await expect(r.iniciar(ctxClaude(dir)).aguardar()).rejects.toThrow(/claude sem cota \(até/);
    expect(() => r.iniciar(ctxClaude(dir))).toThrow(/claude sem cota/);
    expect(aberturas).toBe(1);
  });
  it('erro comum do Claude não trava', async () => {
    const { gw } = montar();
    const dir = mkdtempSync(join(tmpdir(), 'gw-cota-'));
    const base = { nome: 'claude', iniciar: () => ({
      aguardar: async () => { throw Object.assign(new Error('claude saiu com código 1: boom'), { saida: '{"is_error":true,"result":"x"}' }); },
      cancelar: async () => {}, limpar: async () => {} }) };
    const r = gw.runnerAssinatura(base);
    await expect(r.iniciar(ctxClaude(dir)).aguardar()).rejects.toThrow(/boom/);
    await expect(r.iniciar(ctxClaude(dir)).aguardar()).rejects.toThrow(/boom/);
  });
});
