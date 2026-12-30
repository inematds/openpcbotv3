// EngineBridge e mapa de motores (Nei, 30/11 e 01/12/2026).
// EngineBridge: pools (suspensas/bloqueadas), conta ativa do Claude e do Codex, níveis de modelo
// (SUPER/TOPO/EXECUTOR/MENOR do modelos.env) e as execuções das últimas 24 h (ia-execucoes.jsonl).
// Motores: cada projeto que chama o motor de IA, com o nível de autonomia (AL) que o Nei define
// em ~/.config/inema/motores-nivel.json, e a QUARENTENA: o modelo ou o motor de uma etapa mudou e
// ainda não teve QUARENTENA_LIMPAS execuções limpas seguidas, nem o OK do Nei (Nei, 01/12: "sai com ok ou após 10 limpas").
// O OK fica em ~/.config/inema/motores-quarentena-ok.json ({"projeto" ou "projeto/etapa": data do OK}), gravado pelo
// comando motor-ok do hub; vale para trocas até a data do OK. A quarentena não muda o nível, só põe tarja.
import { realpathSync, renameSync, statSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';

import { abrirSomenteLeitura } from './bots.js';
import type { DepsPainel } from '../tipos.js';
import { lerFim, lerJson, lerTexto } from '../util.js';
import { OPCOES_DECISAO } from '../../provedores/decisao.js';
import { OPCOES_RESERVA_AGENTE } from '../../config/reserva-agente.js';
import { DESTINOS, destinosAtuais } from '../../config/bot-erro.js';

export const QUARENTENA_LIMPAS = 10;
// Janela longa: etapa semanal leva 10 semanas para somar 10 limpas; a troca não pode sair da janela antes.
const DIAS_MOTORES = 90;

interface Exec { data: string; t: number; etapa: string; motor: string; modelo: string; esforco: string; status: string; erro?: string; projeto: string }

function lerEnv(txt: string | null): Record<string, string> {
  const o: Record<string, string> = {};
  for (const l of (txt ?? '').split('\n')) { const m = l.match(/^([A-Z0-9_]+)=(.*)$/); if (m) o[m[1]] = m[2].trim().replace(/^["']|["']$/g, ''); }
  return o;
}

/** Projeto do motor: primeira pasta abaixo de ~/projetos (output/<x> fica como avulso). */
function projetoDe(raiz: string, arq: string): string {
  const p = relative(raiz, arq).split('/');
  return p[0] === 'output' ? 'avulso (output)' : p[0];
}

async function lerExecucoes(d: DepsPainel, dias: number): Promise<Exec[]> {
  const raiz = d.caminhos.raizProjetos;
  const r = await d.exec('find', [raiz, '-maxdepth', '4', '-name', 'ia-execucoes.jsonl', '-mtime', `-${dias + 1}`, '-not', '-path', '*/node_modules/*'], 30_000);
  // find cortado pelo tempo (código null) = lista parcial: não vale como contagem (08/12/2026, 936 viraram 402 logo após reiniciar).
  // Código 1 é normal (pastas sem permissão) e a lista vem inteira.
  if (r.codigo === null && r.erro !== 'ausente') {
    const ultimo = d.cache.ultimo<Exec[]>('motores:exec');
    if (ultimo) return ultimo.v;
    throw new Error('busca dos ia-execucoes.jsonl passou do tempo');
  }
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

/** Execuções da janela longa, no mesmo cache dos cards (tela Central). */
export function execucoesRecentes(d: DepsPainel): Promise<Exec[]> { return d.cache.obter('motores:exec', 600_000, () => lerExecucoes(d, DIAS_MOTORES)); }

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
  // Motor padrão de cada plataforma (Nei, 08/12/2026): o que o terminal usa sem --model.
  const padrao_claude = padraoClaude(join(h, claude === 'inematds' ? '.claude-inematds' : '.claude'));
  const padrao_codex = padraoCodex(codexHome || join(h, '.codex'));
  const envArq = join(h, '.config/inema/modelos.env'), env = lerEnv(lerTexto(envArq)), catalogo = catalogoCodex(d);
  if (!Object.keys(env).length) ausentes.push('modelos.env');
  let envMudou: number | null = null;
  try { envMudou = Math.round(statSync(envArq).mtimeMs / 1000); } catch { /* sem arquivo */ }
  const niveis = ['SUPER', 'TOPO', 'EXECUTOR', 'MENOR'].map((n) => ({
    nivel: n,
    claude: env[`INEMA_CLAUDE_${n}`] || null, claude_esforco: env[`INEMA_CLAUDE_${n}_EFFORT`] || null,
    codex: env[`INEMA_CODEX_${n}`] || null, codex_esforco: env[`INEMA_CODEX_${n}_EFFORT`] || null,
    ollama: env[`INEMA_OLLAMA_${n}`] || null,
  }));
  // Serviços × motor × conta em uso (02/12): o motor-troca lê os arquivos e o ambiente de cada processo.
  const st = await lerStatusTroca(d);
  if (!st) ausentes.push('motor-troca status');
  const ex = await execucoesRecentes(d);
  const dia = ex.filter((e) => e.t >= agora - 86400);
  const porMotor: Record<string, { ok: number; erro: number; seg?: number }> = {};
  for (const e of dia) { const k = e.motor + ' · ' + e.modelo; porMotor[k] = porMotor[k] ?? { ok: 0, erro: 0 }; if (e.status === 'ok') porMotor[k].ok++; else porMotor[k].erro++; }
  const erros = dia.filter((e) => e.status !== 'ok').slice(-10).reverse().map((e) => ({ quando: Math.round(e.t), projeto: e.projeto, etapa: e.etapa, motor: e.motor, modelo: e.modelo, erro: e.erro ?? e.status }));
  return { dados: { pools, conta_claude: claude, conta_codex: codexHome ? contaCodexNome(codexHome) : null, niveis, padrao_claude, padrao_codex,
    traducao: traducaoAtual(env, catalogo), critico: criticoAtual(env, catalogo), revisor: revisorAtual(env, catalogo), recursos: recursosAtuais(env), destinos: destinosAtuais(env), usos_imagem: usosImagem(env), modelo_imagem: env.INEMA_CODEX_IMAGEM || padrao_codex.modelo, modelos_codex: opcoesNivelCodex(env, catalogo), modelos_claude: opcoesNivelClaude(env),
    // Ajuste individual por sistema e etapa (Nei, 22/12/2026), no mesmo card dos modelos.
    sistemas: (st?.agendados ?? []).filter((a) => a.etapas.some((e) => e.ajuste)).map((a) => ({ id: a.id, nome: a.nome, etapas: a.etapas.filter((e) => e.ajuste) })),
    servicos: st?.servicos ?? [], contas: st?.contas ?? null, modelos_mudou_em: envMudou, execucoes_24h: Object.entries(porMotor).map(([k, v]) => ({ motor: k, ...v })).sort((a, b) => b.ok + b.erro - a.ok - a.erro), erros_24h: erros,
    ...semana(ex, agora) }, ausentes };
}

/** Últimos 7 dias (Nei, 08/12/2026): por dia, por motor · modelo e por projeto. */
export function semana(ex: Exec[], agora: number) {
  const sete = ex.filter((e) => e.t >= agora - 7 * 86400);
  const conta = (chave: (e: Exec) => string) => {
    const m: Record<string, { ok: number; erro: number }> = {};
    for (const e of sete) { const k = chave(e); m[k] = m[k] ?? { ok: 0, erro: 0 }; if (e.status === 'ok') m[k].ok++; else m[k].erro++; }
    return m;
  };
  const diaDe = (t: number) => { const x = new Date(t * 1000); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`; };
  const pd = conta((e) => diaDe(e.t));
  const por_dia_7d = Array.from({ length: 7 }, (_, i) => diaDe(agora - (6 - i) * 86400)).map((dia) => ({ dia, ok: pd[dia]?.ok ?? 0, erro: pd[dia]?.erro ?? 0 }));
  const ord = (m: Record<string, { ok: number; erro: number }>, campo: string) => Object.entries(m).map(([k, v]) => ({ [campo]: k, ...v })).sort((a, b) => b.ok + b.erro - a.ok - a.erro);
  const dia = ex.filter((e) => e.t >= agora - 86400), p24: Record<string, { ok: number; erro: number }> = {};
  for (const e of dia) { p24[e.projeto] = p24[e.projeto] ?? { ok: 0, erro: 0 }; if (e.status === 'ok') p24[e.projeto].ok++; else p24[e.projeto].erro++; }
  return { por_dia_7d, execucoes_7d: ord(conta((e) => e.motor + ' · ' + e.modelo), 'motor'), projetos_7d: ord(conta((e) => e.projeto), 'projeto').slice(0, 15), projetos_24h: ord(p24, 'projeto') };
}

/** Modelo e esforço padrão do Claude: settings.json da conta ("opus" → o id que aparece em modelSettings). */
export function padraoClaude(dir: string): { modelo: string | null; id: string | null; esforco: string | null } {
  const s = lerJson<{ model?: string; effortLevel?: string; modelSettings?: Record<string, { effortLevel?: string }> }>(join(dir, 'settings.json'));
  const modelo = s?.model ?? null, ms = s?.modelSettings ?? {};
  const id = !modelo ? null : modelo.startsWith('claude-') ? modelo : Object.keys(ms).filter((k) => k.startsWith(`claude-${modelo}-`)).sort().pop() ?? null;
  return { modelo, id, esforco: (id && ms[id]?.effortLevel) || s?.effortLevel || null };
}

/** Modelo e esforço padrão do Codex: chaves do topo do config.toml do CODEX_HOME ativo. */
export function padraoCodex(home: string): { modelo: string | null; esforco: string | null } {
  const topo = (lerTexto(join(home, 'config.toml')) ?? '').split(/\n\s*\[/)[0];
  const k = (n: string) => topo.match(new RegExp(`^\\s*${n}\\s*=\\s*"([^"]*)"`, 'm'))?.[1] ?? null;
  return { modelo: k('model'), esforco: k('model_reasoning_effort') };
}

const MODELO_OK = /^[a-z0-9][a-z0-9.:_-]{1,60}$/i;
function codexHomeAtivo(d: DepsPainel): string {
  const h = d.caminhos.home;
  return lerEnv(lerTexto(join(h, '.config/inema/codex-conta.env'))).CODEX_HOME || join(h, '.codex');
}
/** Modelos que a conta Codex em uso oferece (models_cache.json, que o próprio CLI renova): modelo novo aparece sozinho (12/12/2026). */
export function catalogoCodex(d: DepsPainel): string[] {
  const c = lerJson<{ models?: { slug?: string; visibility?: string }[] }>(join(codexHomeAtivo(d), 'models_cache.json'));
  return (c?.models ?? []).filter((m) => m.visibility === 'list' && MODELO_OK.test(m.slug ?? '')).map((m) => m.slug as string);
}
function opcoesNivelCodex(env: Record<string, string>, catalogo: string[]): string[] {
  return [...new Set([...catalogo, ...[...NIVEIS_EXB, 'IMAGEM'].map((n) => env[`INEMA_CODEX_${n}`] ?? '')])].filter((x) => MODELO_OK.test(x));
}

// Modelos do Claude que o painel oferece (Nei, 22/12/2026: "selecionar os modelos, incluindo o 5.5 e o 5.6"). O CLI do Claude não tem
// catálogo local, então a lista é INEMA_CLAUDE_OPCOES no modelos.env (vírgula); modelo novo entra só ali.
const OPCOES_CLAUDE = 'claude-fable-5-2,claude-opus-5-6,claude-opus-5-5,claude-sonnet-5-6,claude-sonnet-5-5';
function catalogoClaude(env: Record<string, string>): string[] {
  return (env.INEMA_CLAUDE_OPCOES || OPCOES_CLAUDE).split(',').map((x) => x.trim()).filter((x) => x.startsWith('claude-') && MODELO_OK.test(x));
}
function opcoesNivelClaude(env: Record<string, string>): string[] {
  return [...new Set([...catalogoClaude(env), ...NIVEIS_EXB.map((n) => env[`INEMA_CLAUDE_${n}`] ?? '')])].filter((x) => MODELO_OK.test(x));
}

// Tradutor central (inema-traduz) pelo painel (Nei, 08/12/2026): motor, modelo e esforço em modelos.env.
// Lista FECHADA: os modelos dos níveis do próprio modelos.env + o padrão do inema-traduz de cada motor.
const ESFORCOS = ['', 'low', 'medium', 'high'];
const PADRAO_TRADUCAO: Record<string, string> = { claude: 'claude-sonnet-5-5', codex: 'gpt-6-luna' };
function opcoesTraducao(env: Record<string, string>, catalogo: string[] = []): Record<string, string[]> {
  const o: Record<string, string[]> = {};
  for (const m of ['claude', 'codex']) {
    const pre = `INEMA_${m.toUpperCase()}_`;
    const v = Object.entries(env).filter(([k, x]) => k.startsWith(pre) && !k.endsWith('_EFFORT') && k !== 'INEMA_CLAUDE_BIN' && x).map(([, x]) => x);
    const atual = env.INEMA_TRADUCAO_MOTOR === m ? env.INEMA_TRADUCAO_MODELO : '';
    o[m] = [...new Set([PADRAO_TRADUCAO[m], ...v, ...(m === 'codex' ? catalogo : catalogoClaude(env)), ...(atual ? [atual] : [])])].filter((x) => MODELO_OK.test(x));
  }
  return o;
}
function traducaoAtual(env: Record<string, string>, catalogo: string[]) {
  return { motor: env.INEMA_TRADUCAO_MOTOR || 'claude', modelo: env.INEMA_TRADUCAO_MODELO || null, esforco: env.INEMA_TRADUCAO_EFFORT || '',
    conta_claude: (env.INEMA_TRADUCAO_CLAUDE_DIR || '').replace(/^.*\.claude-?/, '') || 'nei', opcoes: opcoesTraducao(env, catalogo), esforcos: ESFORCOS };
}

// Crítico do explicavideos pelo painel (Nei, 10/12/2026: "eu defino a plataforma, o modelo e o esforço", junto no exb).
// Grava INEMA_CRITICO_MOTOR/MODELO/EFFORT/CLAUDE_DIR no modelos.env; o critico_motor.py lê a cada avaliação.
// Lista FECHADA: modelos dos níveis do modelos.env + o padrão do crítico de cada motor; conta só para o Claude.
const PADRAO_CRITICO: Record<string, string> = { claude: 'claude-opus-5-5', codex: 'gpt-6-astra' };
export const ESFORCOS_CRITICO: Record<string, string[]> = { claude: ['', 'low', 'medium', 'high', 'xhigh', 'max'], codex: ['', 'low', 'medium', 'high', 'xhigh'] };
const CONTA_CRITICO: Record<string, string> = { nei: '', inematds: '~/.claude-inematds' };
// Papel que ninguém escolheu continua sem escolha ao mudar outro campo ou ao desfazer uma troca (29/12/2026).
const SEM_ESCOLHA = 'sem-escolha';
const contaPapelOk = (c: string) => c in CONTA_CRITICO || c === SEM_ESCOLHA, dirPapel = (c: string) => (c === SEM_ESCOLHA ? null : CONTA_CRITICO[c]);
function opcoesCritico(env: Record<string, string>, catalogo: string[] = []): Record<string, string[]> {
  const o: Record<string, string[]> = {};
  for (const m of ['claude', 'codex']) {
    const pre = `INEMA_${m.toUpperCase()}_`;
    const v = Object.entries(env).filter(([k, x]) => k.startsWith(pre) && !k.endsWith('_EFFORT') && k !== 'INEMA_CLAUDE_BIN' && x).map(([, x]) => x);
    const atual = (env.INEMA_CRITICO_MOTOR || 'claude') === m ? env.INEMA_CRITICO_MODELO : '';
    o[m] = [...new Set([PADRAO_CRITICO[m], ...v, ...(m === 'codex' ? catalogo : catalogoClaude(env)), ...(atual ? [atual] : [])])].filter((x) => MODELO_OK.test(x));
  }
  return o;
}
function criticoAtual(env: Record<string, string>, catalogo: string[]) {
  const motor = env.INEMA_CRITICO_MOTOR || 'claude';
  const dir = 'INEMA_CRITICO_CLAUDE_DIR' in env ? env.INEMA_CRITICO_CLAUDE_DIR : '~/.claude-inematds';
  return { motor, modelo: env.INEMA_CRITICO_MODELO || PADRAO_CRITICO[motor] || null,
    esforco: 'INEMA_CRITICO_EFFORT' in env ? env.INEMA_CRITICO_EFFORT : 'medium',
    // Sem a linha gravada, o programa usa a inematds sem avisar: a tela precisa dizer que ninguém escolheu (29/12/2026).
    conta_claude: dir.includes('inematds') ? 'inematds' : 'nei', conta_gravada: 'INEMA_CRITICO_CLAUDE_DIR' in env, opcoes: opcoesCritico(env, catalogo), esforcos: ESFORCOS_CRITICO, contas: Object.keys(CONTA_CRITICO) };
}
function trocarCritico(d: DepsPainel, motor: string, modelo: string, esforco: string, conta: string): { status: number; corpo: unknown } {
  const txt = lerTexto(join(d.caminhos.home, '.config/inema/modelos.env'));
  if (txt === null) return { status: 500, corpo: { erro: 'modelos.env não encontrado' } };
  const env = lerEnv(txt);
  if (!MOTOR_TROCA.has(motor) || !(opcoesCritico(env, catalogoCodex(d))[motor] ?? []).includes(modelo) || !(ESFORCOS_CRITICO[motor] ?? []).includes(esforco)
    || !contaPapelOk(conta)) return { status: 400, corpo: { erro: 'crítico fora da lista (motor, modelo, esforço ou conta)' } };
  const erro = gravarModelosEnv(d, { INEMA_CRITICO_MOTOR: motor, INEMA_CRITICO_MODELO: modelo, INEMA_CRITICO_EFFORT: esforco, INEMA_CRITICO_CLAUDE_DIR: dirPapel(conta) });
  if (erro) return { status: 500, corpo: { erro } };
  return { status: 200, corpo: { ok: true, critico: { motor, modelo, esforco, conta: motor === 'claude' ? conta : null } } };
}

// Revisor independente de guias e cursos pelo painel (Nei, 22/12/2026: "sim faz o bloco revisor no exb agora").
// Grava INEMA_REVISOR_MOTOR/MODELO/EFFORT/CLAUDE_DIR no modelos.env; o wifi/scripts/revisor.sh lê a cada revisão.
// Sem as linhas, o revisor.sh usa o Codex (revisão cruzada: quem escreve costuma ser o Claude). Mesmas listas do crítico.
const PADRAO_REVISOR: Record<string, string> = { claude: 'claude-opus-5-5', codex: 'gpt-6.3-astra' };
function opcoesRevisor(env: Record<string, string>, catalogo: string[] = []): Record<string, string[]> {
  const o = opcoesCritico(env, catalogo);
  for (const m of ['claude', 'codex']) {
    const atual = (env.INEMA_REVISOR_MOTOR || 'codex') === m ? env.INEMA_REVISOR_MODELO : '';
    o[m] = [...new Set([PADRAO_REVISOR[m], ...o[m], ...(atual ? [atual] : [])])].filter((x) => MODELO_OK.test(x));
  }
  return o;
}
function revisorAtual(env: Record<string, string>, catalogo: string[]) {
  const motor = env.INEMA_REVISOR_MOTOR || 'codex';
  const dir = 'INEMA_REVISOR_CLAUDE_DIR' in env ? env.INEMA_REVISOR_CLAUDE_DIR : '~/.claude-inematds';
  return { motor, modelo: env.INEMA_REVISOR_MODELO || PADRAO_REVISOR[motor] || null,
    esforco: 'INEMA_REVISOR_EFFORT' in env ? env.INEMA_REVISOR_EFFORT : 'medium', gravado: 'INEMA_REVISOR_MOTOR' in env,
    conta_claude: dir.includes('inematds') ? 'inematds' : 'nei', conta_gravada: 'INEMA_REVISOR_CLAUDE_DIR' in env, opcoes: opcoesRevisor(env, catalogo), esforcos: ESFORCOS_CRITICO, contas: Object.keys(CONTA_CRITICO) };
}
function trocarRevisor(d: DepsPainel, motor: string, modelo: string, esforco: string, conta: string): { status: number; corpo: unknown } {
  const txt = lerTexto(join(d.caminhos.home, '.config/inema/modelos.env'));
  if (txt === null) return { status: 500, corpo: { erro: 'modelos.env não encontrado' } };
  const env = lerEnv(txt);
  if (!MOTOR_TROCA.has(motor) || !(opcoesRevisor(env, catalogoCodex(d))[motor] ?? []).includes(modelo) || !(ESFORCOS_CRITICO[motor] ?? []).includes(esforco)
    || !contaPapelOk(conta)) return { status: 400, corpo: { erro: 'revisor fora da lista (motor, modelo, esforço ou conta)' } };
  const erro = gravarModelosEnv(d, { INEMA_REVISOR_MOTOR: motor, INEMA_REVISOR_MODELO: modelo, INEMA_REVISOR_EFFORT: esforco, INEMA_REVISOR_CLAUDE_DIR: dirPapel(conta) });
  if (erro) return { status: 500, corpo: { erro } };
  return { status: 200, corpo: { ok: true, revisor: { motor, modelo, esforco, conta: motor === 'claude' ? conta : null } } };
}

// Recursos (Nei, 22/12/2026: "tanto imagem, vídeo, transcrição... são variável"; a segunda opção "tem de estar definida").
// Grava INEMA_<RECURSO>_MOTOR/_MODELO/_RESERVA no modelos.env. Lista FECHADA de motor:modelo; reserva vazia = falhou, para e avisa.
// IMAGEM não grava _MODELO: o modelo do Codex é INEMA_CODEX_IMAGEM (bloco Modelo do Codex). Escolher aqui é a aprovação de uso (Nei, 22/12/2026).
const RECURSOS: Record<string, { nome: string; padrao: string; motores: string[]; reservas: string[]; nota: string; soReserva?: boolean }> = {
  AGENTE: { nome: 'Agente do v3', padrao: 'motor e conta do v3', motores: ['motor e conta do v3'], reservas: OPCOES_RESERVA_AGENTE, soReserva: true,
    nota: 'o principal é o motor e a conta escolhidos acima para o v3. Sem cota, a reserva assume o pedido; com "nenhuma", o v3 só avisa e guarda o pedido de produção até a cota voltar' },
  TRANSCRICAO: { nome: 'Transcrição', padrao: 'whisper-local:large-v3', motores: ['whisper-local:large-v3', 'groq:whisper-large-v3-turbo', 'groq:whisper-large-v3', 'gemini:gemini-transcribe-1'],
    reservas: ['whisper-local:large-v3', 'groq:whisper-large-v3-turbo', 'groq:whisper-large-v3', 'gemini:gemini-transcribe-1'], nota: 'inemavox, explicavideos, refazvideo, r7ex, rtex, rtexjp, cardshorts, promoavatar, reels, makeshorts e otimizevideo. Groq e Gemini são serviços externos: podem cobrar por uso e, na camada grátis do Gemini, o Google usa o áudio para melhorar os produtos dele' },
  IMAGEM: { nome: 'Imagem', padrao: 'codex', motores: ['codex'], reservas: ['agnes:agnes-image-2.1-flash', 'inemaimg:flux2-klein'], nota: 'o modelo do Codex fica no bloco Modelo do Codex. A reserva vale para a thumb do yt-pubx e as imagens sem texto do r7ex, explicavideos, promoavatar, reels e otimizevideo. Capa com manchete desenhada (r7ex, rtex, explicavideos) é só do Codex: falhou, para. A Agnes é serviço externo, sem custo; o inemaimg roda nesta máquina' },
  VIDEO: { nome: 'Vídeo', padrao: 'agnes:agnes-video-2.5-flash', motores: ['agnes:agnes-video-2.5-flash', 'kling:kling-v2_5', 'kling:kling-v2_6', 'kling:kling-v3_0_turbo'], reservas: ['agnes:agnes-video-2.5-flash', 'kling:kling-v2_5', 'kling:kling-v2_6', 'kling:kling-v3_0_turbo'], nota: 'clipe do musicavideo. O Kling gasta crédito da assinatura, inclusive como reserva. No limite do dia da Agnes: com reserva, ela assume; sem reserva, o clipe espera a cota voltar' },
  DECISAO: { nome: 'Decisão (Jev)', padrao: 'jev:latest', motores: OPCOES_DECISAO, reservas: OPCOES_DECISAO.filter((o) => !o.startsWith('desligado')),
    nota: 'compara a rota das mensagens do v3, sem decidir. As duas opções são serviço externo e recebem a mensagem: Jev pelo OpenRouter, pago por uso; Gemini pela camada grátis, em que o Google pode usar o texto para melhorar os produtos dele' },
};
// Escolha por skill (Nei, 22/12/2026: "uma skill usa um padrão e eu posso mudar"): INEMA_IMAGEM_MOTOR__<SKILL>, lida pelo
// inema-imagem e pelo gen-imagem.py. Vazio = segue o padrão. Só entra aqui skill que cria imagem SEM foto de referência e sem
// manchete desenhada (a Agnes não aceita referência e erra letra).
const USOS_IMAGEM: Record<string, string> = { REEL_EDITA_INEMA: 'reel-edita-inema', REEL_EDITA_INEMATDS: 'reel-edita-inematds', FILME: 'filme', PIXFLOW: 'pixflow (motion e trailer)' };
const MOTORES_USO_IMAGEM = ['codex', 'agnes', 'inemaimg'];
function usosImagem(env: Record<string, string>) {
  return { motores: MOTORES_USO_IMAGEM, usos: Object.entries(USOS_IMAGEM).map(([id, nome]) => ({ id, nome, motor: env[`INEMA_IMAGEM_MOTOR__${id}`] || '' })) };
}
function trocarUsoImagem(d: DepsPainel, uso: string, motor: string): { status: number; corpo: unknown } {
  if (!Object.hasOwn(USOS_IMAGEM, uso) || (motor !== '' && !MOTORES_USO_IMAGEM.includes(motor))) return { status: 400, corpo: { erro: 'escolha fora da lista (skill ou gerador)' } };
  const erro = gravarModelosEnv(d, { [`INEMA_IMAGEM_MOTOR__${uso}`]: motor });
  if (erro) return { status: 500, corpo: { erro } };
  return { status: 200, corpo: { ok: true, uso_imagem: { nome: USOS_IMAGEM[uso], motor: motor || null } } };
}
function recursosAtuais(env: Record<string, string>) {
  return Object.entries(RECURSOS).map(([id, r]) => {
    const motor = env[`INEMA_${id}_MOTOR`] || '', modelo = env[`INEMA_${id}_MODELO`] || '';
    return { id, nome: r.nome, nota: r.nota, atual: motor ? (modelo ? `${motor}:${modelo}` : motor) : r.padrao, reserva: env[`INEMA_${id}_RESERVA`] || '', motores: r.motores, reservas: r.reservas };
  });
}
function trocarRecurso(d: DepsPainel, id: string, principal: string, reserva: string): { status: number; corpo: unknown } {
  const r = Object.hasOwn(RECURSOS, id) ? RECURSOS[id] : undefined;
  if (!r || !r.motores.includes(principal) || (reserva !== '' && !r.reservas.includes(reserva))) return { status: 400, corpo: { erro: 'recurso fora da lista (recurso, motor ou reserva)' } };
  if (reserva === principal) return { status: 400, corpo: { erro: 'a reserva precisa ser diferente do principal' } };
  const [motor, modelo] = principal.split(':');
  const erro = gravarModelosEnv(d, r.soReserva ? { [`INEMA_${id}_RESERVA`]: reserva } : { [`INEMA_${id}_MOTOR`]: motor, ...(modelo ? { [`INEMA_${id}_MODELO`]: modelo } : {}), ...(r.reservas.length ? { [`INEMA_${id}_RESERVA`]: reserva } : {}) });
  if (erro) return { status: 500, corpo: { erro } };
  return { status: 200, corpo: { ok: true, recurso: { nome: r.nome, principal, reserva: reserva || null } } };
}

// Menus da tela Central (Nei, 24/12/2026: "quero também menus para reconfigurar o exb"): reserva do crítico, voz, OK da quarentena e baixa de aviso.
/** Reserva do crítico: vazia ou claude:<modelo da lista>:<esforço>, como o critico_motor.py lê. */
function trocarReservaCritico(d: DepsPainel, valor: string): { status: number; corpo: unknown } {
  const env = lerEnv(lerTexto(join(d.caminhos.home, '.config/inema/modelos.env'))), [motor, modelo, esforco, ...resto] = valor.split(':');
  if (valor !== '' && (motor !== 'claude' || resto.length || !opcoesNivelClaude(env).includes(modelo) || !['low', 'medium', 'high'].includes(esforco))) return { status: 400, corpo: { erro: 'reserva do crítico fora da lista' } };
  const erro = gravarModelosEnv(d, { INEMA_CRITICO_RESERVA: valor });
  return erro ? { status: 500, corpo: { erro } } : { status: 200, corpo: { ok: true, critico_reserva: valor || null } };
}
/** Vozes que o inema-som aceita: clonadas (inemavox, local) e as do edge-tts. */
export const VOZES = ['inemavox:rachel', 'inemavox:bella', 'inemavox:nei', 'inemavox:narrador-br', 'edge:pt-BR-FranciscaNeural', 'edge:pt-BR-AntonioNeural'];
function trocarVoz(d: DepsPainel, principal: string, reserva: string): { status: number; corpo: unknown } {
  if (!VOZES.includes(principal) || (reserva !== '' && !VOZES.includes(reserva)) || principal === reserva) return { status: 400, corpo: { erro: 'voz fora da lista ou reserva igual ao principal' } };
  const [motor, voz] = principal.split(':');
  const erro = gravarModelosEnv(d, { INEMA_VOZ_MOTOR: motor, INEMA_VOZ_MODELO: voz, INEMA_VOZ_RESERVA: reserva });
  return erro ? { status: 500, corpo: { erro } } : { status: 200, corpo: { ok: true, voz: { principal, reserva: reserva || null } } };
}
/** OK do Nei numa etapa que está em quarentena agora (mesmo arquivo do comando motor-ok). */
async function okQuarentena(d: DepsPainel, projeto: string, etapa: string): Promise<{ status: number; corpo: unknown }> {
  const m = (await coletarMotores(d)).dados.motores.find((x) => x.projeto === projeto);
  if (!m?.quarentena.some((q) => q.etapa === etapa)) return { status: 400, corpo: { erro: 'esta etapa não está em quarentena' } };
  const arq = join(d.caminhos.home, '.config/inema/motores-quarentena-ok.json'), txt = lerTexto(arq), atual = lerJson<Record<string, string>>(arq);
  if (txt?.trim() && !atual) return { status: 500, corpo: { erro: 'motores-quarentena-ok.json ilegível' } };
  gravarJson(arq, { ...(atual ?? {}), [`${projeto}/${etapa}`]: new Date(d.agora() * 1000).toISOString() });
  d.cache.apagar('painel');
  return { status: 200, corpo: { ok: true, quarentena_ok: `${projeto}/${etapa}` } };
}
/** Dá baixa num aviso manual com prazo (painel-avisos.json); a versão anterior fica em .bak. */
function baixaAviso(d: DepsPainel, titulo: string, ate: string): { status: number; corpo: unknown } {
  const arq = join(d.caminhos.home, '.config/inema/painel-avisos.json'), lido = lerJson<unknown>(arq);
  const l = (Array.isArray(lido) ? lido : (lido as { avisos?: unknown } | null)?.avisos) as { titulo?: string; ate?: string | null }[];
  if (!Array.isArray(l)) return { status: 500, corpo: { erro: 'painel-avisos.json ilegível' } };
  const i = l.findIndex((a) => a.titulo === titulo && (a.ate ?? '') === ate);
  if (i < 0) return { status: 400, corpo: { erro: 'aviso não encontrado' } };
  writeFileSync(`${arq}.bak`, lerTexto(arq) ?? '');
  const resto = l.filter((_, k) => k !== i);
  gravarJson(arq, Array.isArray(lido) ? resto : { ...(lido as object), avisos: resto });
  d.cache.apagar('painel');
  return { status: 200, corpo: { ok: true, aviso_baixa: titulo } };
}
function gravarJson(arq: string, v: unknown): void { const tmp = `${arq}.painel-tmp`; writeFileSync(tmp, JSON.stringify(v, null, 2) + '\n'); renameSync(tmp, arq); }

// Troca antes de o limite acabar (Nei, 26/12/2026: "um lugar para eu mexer nesses números e ligar ou desligar").
// Quem age é o ~/projetos/enginebridge/scripts/chaveamento, pelo timer; aqui só se lê a situação e se grava a escolha.
export interface CfgLimites { ligado: boolean; aviso_pct: number; troca_pct: number; longos: 'avisar' | 'segurar'; outro_motor: boolean; voltar: boolean }
export const LIMITES_PADRAO: CfgLimites = { ligado: false, aviso_pct: 90, troca_pct: 98, longos: 'avisar', outro_motor: true, voltar: true };
const arqLimites = (d: DepsPainel) => join(d.caminhos.home, '.config/inema/chaveamento.json');

export function validarLimites(b: Record<string, unknown> | null): CfgLimites | null {
  if (!b) return null;
  const { ligado, aviso_pct: a, troca_pct: t, longos, outro_motor, voltar } = b;
  if ([ligado, outro_motor, voltar].some((x) => typeof x !== 'boolean') || (longos !== 'avisar' && longos !== 'segurar')) return null;
  if (!Number.isInteger(a) || !Number.isInteger(t) || (a as number) < 50 || (t as number) > 100 || (a as number) >= (t as number)) return null;
  return { ligado, aviso_pct: a, troca_pct: t, longos, outro_motor, voltar } as CfgLimites;
}

export function lerLimites(d: DepsPainel) {
  const e = lerJson<Record<string, unknown>>(join(d.caminhos.home, '.local/state/enginebridge/chaveamento.json'));
  return {
    cfg: validarLimites({ ...LIMITES_PADRAO, ...(lerJson<Record<string, unknown>>(arqLimites(d)) ?? {}) }) ?? LIMITES_PADRAO,
    em: typeof e?.em === 'number' ? e.em : null, erro: e?.erro ?? null, segurar: e?.segurar ?? null, contas: Array.isArray(e?.contas) ? e.contas : [],
    trocada: e?.conta ?? {}, motor: e?.motor ? { de: (e.motor as { de?: string }).de, para: (e.motor as { para?: string }).para } : null,
    pendentes: Object.keys((e?.pendentes as object | undefined) ?? {}), historico: Array.isArray(e?.historico) ? e.historico.slice(0, 20) : [],
  };
}

function gravarLimites(d: DepsPainel, b: Record<string, unknown>): { status: number; corpo: unknown } {
  const c = validarLimites(b);
  if (!c) return { status: 400, corpo: { erro: 'limites inválidos: o aviso vai de 50 a 99 e tem de ser menor que a troca, que vai até 100' } };
  gravarJson(arqLimites(d), c);
  d.cache.apagar('painel');
  return { status: 200, corpo: { ok: true, ...c } };
}

/** Reescreve só as linhas pedidas do modelos.env (cria as que faltam), com troca atômica. */
/** `null` tira a linha: volta ao valor de fábrica do programa. */
function gravarModelosEnv(d: DepsPainel, novo: Record<string, string | null>): string | null {
  const arq = join(d.caminhos.home, '.config/inema/modelos.env'), txt = lerTexto(arq);
  if (txt === null) return 'modelos.env não encontrado';
  const vistos = new Set<string>();
  let saida = txt.split('\n').flatMap((l) => { const m = l.match(/^([A-Z0-9_]+)=/); if (m && m[1] in novo) { vistos.add(m[1]); return novo[m[1]] === null ? [] : [`${m[1]}=${novo[m[1]]}`]; } return [l]; }).join('\n');
  const faltam = Object.keys(novo).filter((k) => !vistos.has(k) && novo[k] !== null);
  if (faltam.length) saida = saida.replace(/\n*$/, '\n') + faltam.map((k) => `${k}=${novo[k]}`).join('\n') + '\n';
  const tmp = `${arq}.painel-tmp`;
  writeFileSync(tmp, saida); renameSync(tmp, arq);
  d.cache.apagar('painel');
  return null;
}

// Esforço do exb por nível pelo painel (Nei, 09/12/2026). Lista FECHADA = o que o core.py do exb aceita.
export const ESFORCOS_EXB: Record<string, string[]> = { claude: ['', 'low', 'medium', 'high', 'max'], codex: ['', 'low', 'medium', 'high', 'xhigh'] };
const NIVEIS_EXB = ['SUPER', 'TOPO', 'EXECUTOR', 'MENOR'];
export function trocarEsforco(d: DepsPainel, plataforma: string, nivel: string, esforco: string): { status: number; corpo: unknown } {
  if (!(ESFORCOS_EXB[plataforma] ?? []).includes(esforco) || !NIVEIS_EXB.includes(nivel)) return { status: 400, corpo: { erro: 'esforço fora da lista (plataforma, nível ou esforço)' } };
  const novo: Record<string, string> = { [`INEMA_${plataforma.toUpperCase()}_${nivel}_EFFORT`]: esforco };
  // INEMA_CLAUDE_EFFORT = esforço do EXECUTOR lido pelo inemaccvbot: anda junto.
  if (plataforma === 'claude' && nivel === 'EXECUTOR') novo.INEMA_CLAUDE_EFFORT = esforco;
  const erro = gravarModelosEnv(d, novo);
  if (erro) return { status: 500, corpo: { erro } };
  return { status: 200, corpo: { ok: true, esforco: { plataforma, nivel, esforco } } };
}

// Modelo do Codex por nível e o de IMAGEM pelo painel (Nei, 12/12/2026). Lista FECHADA = catálogo da conta + o que já está no modelos.env.
// IMAGEM também vira o `model` do config.toml: quem gera imagem chama `codex exec` sem -m.
export function trocarModeloCodex(d: DepsPainel, nivel: string, modelo: string): { status: number; corpo: unknown } {
  const env = lerEnv(lerTexto(join(d.caminhos.home, '.config/inema/modelos.env')));
  if (![...NIVEIS_EXB, 'IMAGEM'].includes(nivel) || !opcoesNivelCodex(env, catalogoCodex(d)).includes(modelo)) return { status: 400, corpo: { erro: 'modelo fora da lista (nível ou modelo)' } };
  if (nivel === 'IMAGEM' && !gravarTopoCodex(codexHomeAtivo(d), 'model', modelo)) return { status: 500, corpo: { erro: 'config.toml não encontrado' } };
  const erro = gravarModelosEnv(d, { [`INEMA_CODEX_${nivel}`]: modelo });
  if (erro) return { status: 500, corpo: { erro } };
  return { status: 200, corpo: { ok: true, modelo_codex: { nivel, modelo } } };
}

/** Modelo do Claude por nível (Nei, 22/12/2026). Lista FECHADA = INEMA_CLAUDE_OPCOES + o que já está nos níveis. */
export function trocarModeloClaude(d: DepsPainel, nivel: string, modelo: string): { status: number; corpo: unknown } {
  const env = lerEnv(lerTexto(join(d.caminhos.home, '.config/inema/modelos.env')));
  if (!NIVEIS_EXB.includes(nivel) || !opcoesNivelClaude(env).includes(modelo)) return { status: 400, corpo: { erro: 'modelo fora da lista (nível ou modelo)' } };
  const erro = gravarModelosEnv(d, { [`INEMA_CLAUDE_${nivel}`]: modelo });
  if (erro) return { status: 500, corpo: { erro } };
  return { status: 200, corpo: { ok: true, modelo_claude: { nivel, modelo } } };
}

/** Troca (ou cria) uma chave do topo do config.toml, sem tocar nas seções. */
function gravarTopoCodex(home: string, chave: string, valor: string): boolean {
  const arq = join(home, 'config.toml'), txt = lerTexto(arq);
  if (txt === null) return false;
  const cab = txt.search(/^\s*\[/m), topo = cab < 0 ? txt : txt.slice(0, cab), resto = cab < 0 ? '' : txt.slice(cab);
  const linha = `${chave} = "${valor}"`, re = new RegExp(`^[ \\t]*${chave}[ \\t]*=.*$`, 'm');
  gravarReal(arq, (re.test(topo) ? topo.replace(re, linha) : linha + '\n' + topo) + resto);
  return true;
}

// Esforço padrão (sem --model) pelo painel (Nei, 09/12/2026). Lista FECHADA.
export const ESFORCOS_PADRAO: Record<string, string[]> = { claude: ['low', 'medium', 'high', 'xhigh', 'max'], codex: ['low', 'medium', 'high', 'xhigh'] };

/** Grava no arquivo real (settings.json e config.toml são links compartilhados entre as contas), troca atômica. */
function gravarReal(arq: string, txt: string): void {
  const real = realpathSync(arq), tmp = `${real}.painel-tmp`;
  writeFileSync(tmp, txt); renameSync(tmp, real);
}

/** Claude: effortLevel do modelo padrão em modelSettings (é o que vence), ou o effortLevel geral. Codex: model_reasoning_effort do topo do config.toml. */
export function trocarEsforcoPadrao(d: DepsPainel, plataforma: string, esforco: string): { status: number; corpo: unknown } {
  if (!(ESFORCOS_PADRAO[plataforma] ?? []).includes(esforco)) return { status: 400, corpo: { erro: 'esforço padrão fora da lista' } };
  const h = d.caminhos.home;
  if (plataforma === 'claude') {
    const conta = lerEnv(lerTexto(join(h, '.config/inema/claude-conta.env'))).CONTA ?? 'nei';
    const arq = join(h, conta === 'inematds' ? '.claude-inematds' : '.claude', 'settings.json'), txt = lerTexto(arq);
    let s: Record<string, unknown>;
    try { s = JSON.parse(txt ?? '') as Record<string, unknown>; } catch { return { status: 500, corpo: { erro: 'settings.json ilegível' } }; }
    const id = padraoClaude(join(arq, '..')).id;
    const ms = (s.modelSettings ?? {}) as Record<string, Record<string, unknown>>;
    if (id && ms[id]) ms[id].effortLevel = esforco; else s.effortLevel = esforco;
    gravarReal(arq, JSON.stringify(s, null, 2) + '\n');
    d.cache.apagar('painel');
    return { status: 200, corpo: { ok: true, esforco_padrao: { plataforma, modelo: id, esforco } } };
  }
  const home = codexHomeAtivo(d);
  if (!gravarTopoCodex(home, 'model_reasoning_effort', esforco)) return { status: 500, corpo: { erro: 'config.toml não encontrado' } };
  d.cache.apagar('painel');
  return { status: 200, corpo: { ok: true, esforco_padrao: { plataforma, modelo: padraoCodex(home).modelo, esforco } } };
}

/** Troca o tradutor: reescreve só as linhas INEMA_TRADUCAO_MOTOR/MODELO/EFFORT (o inema-traduz lê a cada chamada) e, se vier a conta, INEMA_TRADUCAO_CLAUDE_DIR. */
function trocarTraducao(d: DepsPainel, motor: string, modelo: string, esforco: string, conta?: string): { status: number; corpo: unknown } {
  const arq = join(d.caminhos.home, '.config/inema/modelos.env'), txt = lerTexto(arq);
  if (txt === null) return { status: 500, corpo: { erro: 'modelos.env não encontrado' } };
  const env = lerEnv(txt);
  if (!MOTOR_TROCA.has(motor) || !(opcoesTraducao(env, catalogoCodex(d))[motor] ?? []).includes(modelo) || !ESFORCOS.includes(esforco)
    || (conta !== undefined && !Object.hasOwn(CONTA_CRITICO, conta))) return { status: 400, corpo: { erro: 'tradutor fora da lista (motor, modelo, esforço ou conta)' } };
  const erro = gravarModelosEnv(d, { INEMA_TRADUCAO_MOTOR: motor, INEMA_TRADUCAO_MODELO: modelo, INEMA_TRADUCAO_EFFORT: esforco, ...(conta !== undefined ? { INEMA_TRADUCAO_CLAUDE_DIR: CONTA_CRITICO[conta] } : {}) });
  if (erro) return { status: 500, corpo: { erro } };
  return { status: 200, corpo: { ok: true, traducao: { motor, modelo, esforco } } };
}

function lerStatusTroca(d: DepsPainel): Promise<StatusTroca | null> {
  return d.cache.obter('motores:troca', 15_000, async () => {
    const r = await d.exec(d.caminhos.scriptMotorTroca, ['status'], 15_000);
    try { return r.ok ? (JSON.parse(r.stdout) as StatusTroca) : null; } catch { return null; }
  });
}

export interface EtapaAgendada { etapa: string; motor: string; modelo: string | null; esforco: string | null; capacidade?: string | null; trocavel: boolean; motivo: string | null; alerta?: string | null; nivel?: string | null; esforco_proprio?: boolean; ajuste?: 'tudo' | 'nivel' | null; contas_fixas?: Record<string, string>; contas_sem?: string[] }
export interface Agendado { id: string; nome: string; timers: string[]; cron: string[]; motor: string | null; trocavel: boolean; etapas: EtapaAgendada[]; conta: Record<string, string>; alertas?: string[]; motivo?: string; arquivo?: string }

/** Card Agendados (Nei, 02/12/2026): cron e timers que chamam IA, com plataforma, modelo e esforço de cada etapa. */
export async function coletarAgendados(d: DepsPainel) {
  const st = await lerStatusTroca(d);
  return { dados: { agendados: st?.agendados ?? [], contas: st?.contas ?? null }, ausentes: st ? [] : ['motor-troca status'] };
}

interface StatusTroca {
  agendados: Agendado[];
  servicos: { id: string; nome: string; motor: string | null; conta: string | null; diverge: boolean; trocavel: boolean; motivo: string | null; arquivo: string }[];
  contas: Record<string, { escolhida: string; opcoes: string[] }>;
}

// Lista FECHADA do que o painel pode pedir (a rota sai por ccc.inema.pro): nada de texto livre.
const SERV_TROCA = new Set(['exb', 'v3', 'inemaccbot', 'aventuras', 'todos', 'agendados']);
const AG_ID = /^ag:[a-z0-9-]{1,40}$/;  // o motor-troca confere o id na lista fechada dele
const ETAPA_NOME = /^[A-Za-z0-9_][A-Za-z0-9_-]{0,59}$/;  // idem: o motor-troca só aceita etapa que existe no arquivo
const ESFORCO_ETAPA = new Set(['nivel', 'low', 'medium', 'high', 'xhigh', 'max']);
const MOTOR_TROCA = new Set(['claude', 'codex']);
const CONTA_TROCA: Record<string, Set<string>> = { claude: new Set(['nei', 'inematds']), codex: new Set(['inematds', 'tec']) };  // Codex nei banida (04/11)

/** POST {acao:'motor', servico, motor} | {acao:'conta', plataforma, conta} | {acao:'tudo', plataforma, conta}.
 *  Quem chama já autenticou (Bearer na 3142; sessão + X-Painel na 3143). */
export async function trocarMotor(d: DepsPainel, corpoBruto: string): Promise<{ status: number; corpo: unknown }> {
  let b: Record<string, unknown>;
  try { b = JSON.parse(corpoBruto || '{}') as Record<string, unknown>; } catch { return { status: 400, corpo: { erro: 'JSON inválido' } }; }
  const s = (k: string) => (typeof b[k] === 'string' ? (b[k] as string) : '');
  if (s('acao') === 'esforco_padrao') return trocarEsforcoPadrao(d, s('plataforma'), s('esforco'));
  if (s('acao') === 'esforco') return trocarEsforco(d, s('plataforma'), s('nivel'), s('esforco'));
  if (s('acao') === 'modelo') return trocarModeloCodex(d, s('nivel'), s('modelo'));
  if (s('acao') === 'modelo_claude') return trocarModeloClaude(d, s('nivel'), s('modelo'));
  if (s('acao') === 'traducao') return trocarTraducao(d, s('motor'), s('modelo'), s('esforco'), b.conta === undefined ? undefined : s('conta'));
  if (s('acao') === 'critico') return trocarCritico(d, s('motor'), s('modelo'), s('esforco'), s('conta'));
  if (s('acao') === 'critico_reserva') return trocarReservaCritico(d, s('valor'));
  if (s('acao') === 'voz') return trocarVoz(d, s('principal'), s('reserva'));
  if (s('acao') === 'quarentena_ok') return okQuarentena(d, s('projeto'), s('etapa'));
  if (s('acao') === 'chaveamento') return gravarLimites(d, b);
  if (s('acao') === 'aviso_baixa') return baixaAviso(d, s('titulo'), s('ate'));
  if (s('acao') === 'destino') {
    const t = Object.hasOwn(DESTINOS, s('tipo')) ? DESTINOS[s('tipo')] : undefined;
    if (!t || !t.bots.includes(s('bot'))) return { status: 400, corpo: { erro: 'destino fora da lista (tipo ou bot)' } };
    const erro = gravarModelosEnv(d, { [t.chave]: s('bot') });
    return erro ? { status: 500, corpo: { erro } } : { status: 200, corpo: { ok: true, destino: { nome: t.nome, bot: s('bot') } } };
  }
  if (s('acao') === 'uso_imagem') return trocarUsoImagem(d, s('uso'), s('motor'));
  if (s('acao') === 'recurso') return trocarRecurso(d, s('recurso'), s('principal'), s('reserva'));
  if (s('acao') === 'revisor') return trocarRevisor(d, s('motor'), s('modelo'), s('esforco'), s('conta'));
  let args: string[];
  if (s('acao') === 'motor' && (SERV_TROCA.has(s('servico')) || AG_ID.test(s('servico'))) && MOTOR_TROCA.has(s('motor'))) args = ['motor', s('servico'), s('motor')];
  else if ((s('acao') === 'conta' || s('acao') === 'tudo') && MOTOR_TROCA.has(s('plataforma')) && CONTA_TROCA[s('plataforma')].has(s('conta'))) args = [s('acao'), s('plataforma'), s('conta')];
  else if (s('acao') === 'etapa' && AG_ID.test(s('servico')) && ETAPA_NOME.test(s('etapa')) && MOTOR_TROCA.has(s('motor')) && NIVEIS_EXB.includes(s('nivel')) && ESFORCO_ETAPA.has(s('esforco'))) args = ['etapa', s('servico'), s('etapa'), s('motor'), s('nivel'), s('esforco')];
  else return { status: 400, corpo: { erro: 'pedido fora da lista (serviço, etapa, motor, nível, esforço ou conta)' } };
  const r = await d.exec(d.caminhos.scriptMotorTroca, args, 30_000);
  d.cache.apagar('motores:troca'); d.cache.apagar('painel');
  if (!r.ok) return { status: 500, corpo: { erro: 'o motor-troca recusou', saida: (r.stderr || r.stdout || r.erro || '').slice(-500) } };
  // `papeis`: quem troca a conta do Claude pelo Jarvis leva tradutor (vazio = segue a conta em uso), crítico e revisor. A Central manda cada um no rascunho.
  if (b.papeis === true && s('acao') === 'conta' && s('plataforma') === 'claude') {
    const dir = CONTA_CRITICO[s('conta')], erro = gravarModelosEnv(d, { INEMA_TRADUCAO_CLAUDE_DIR: '', INEMA_CRITICO_CLAUDE_DIR: dir, INEMA_REVISOR_CLAUDE_DIR: dir });
    if (erro) return { status: 500, corpo: { erro: 'a conta trocou, mas tradutor, crítico e revisor não: ' + erro } };
  }
  try { return { status: 200, corpo: JSON.parse(r.stdout) as unknown }; } catch { return { status: 200, corpo: { ok: true, saida: r.stdout.slice(0, 500) } }; }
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
  const ex = await execucoesRecentes(d);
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

// Nome da conta do Codex pela pasta (08/12/2026): .codex-2 = inematds, .codex-tec = tec, .codex = nei (banida 04/11).
export function contaCodexNome(home: string): string {
  const b = home.replace(/\/+$/, '').split('/').pop() ?? '';
  return ({ '.codex': 'nei', '.codex-2': 'inematds', '.codex-tec': 'tec' } as Record<string, string>)[b] ?? b;
}
