// Registry de skills (portado do v2). Só METADATA entra no prompt (openclaw
// token-use): nome + descrição; o corpo é lido sob demanda por quem executa.
import fs from 'node:fs';
import { homedir } from 'node:os';
import path from 'node:path';

import { RAIZ } from '../config/env.js';

export interface SkillInfo {
  id: string;
  name: string;
  description: string;
  dir: string;
  rascunho: boolean;
}

export const SKILLS_DIR = path.join(RAIZ, 'skills');

export function parseSkillFrontMatter(md: string): { name: string; description: string } | null {
  const m = md.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!m) return null;
  const body = m[1];
  const field = (key: string): string => {
    const re = new RegExp(`^${key}:[ \\t]*(.*(?:\\r?\\n[ \\t]+.*)*)`, 'm');
    const hit = body.match(re);
    if (!hit) return '';
    return hit[1].replace(/\s*\r?\n\s+/g, ' ').replace(/^["']|["']$/g, '').trim();
  };
  const name = field('name');
  const description = field('description');
  if (!name) return null;
  return { name, description };
}

function lerDir(dir: string, rascunho: boolean): SkillInfo[] {
  let entries: fs.Dirent[];
  try { entries = fs.readdirSync(dir, { withFileTypes: true }); } catch { return []; }
  const out: SkillInfo[] = [];
  for (const e of entries) {
    if (e.name.startsWith('_')) continue;
    const skillDir = path.join(dir, e.name);
    // Aceita pasta ou link para pasta (skill que mora em projeto próprio, ex.: rtexd).
    let ehPasta = e.isDirectory();
    if (!ehPasta && e.isSymbolicLink()) {
      try { ehPasta = fs.statSync(skillDir).isDirectory(); } catch { ehPasta = false; }
    }
    if (!ehPasta) continue;
    let md: string;
    try { md = fs.readFileSync(path.join(skillDir, 'SKILL.md'), 'utf8'); } catch { continue; }
    const meta = parseSkillFrontMatter(md);
    if (!meta) continue;
    out.push({ id: e.name, name: meta.name, description: meta.description, dir: skillDir, rascunho });
  }
  return out.sort((a, b) => a.id.localeCompare(b.id));
}

export function listarSkills(dir: string = SKILLS_DIR): SkillInfo[] {
  return [...lerDir(dir, false), ...lerDir(path.join(dir, '_rascunhos'), true)];
}

export function truncar(text: string, maxChars: number): string {
  const clean = text.trim();
  return clean.length <= maxChars ? clean : `${clean.slice(0, maxChars).trimEnd()}...`;
}

/**
 * Padrão de execução = o mesmo do Claude Code no terminal (Nei, 09/12/2026). O v3
 * não tem padrão próprio: regras em ~/.claude/CLAUDE.md, skills em ~/.claude/skills
 * (o Codex lê as mesmas por ~/.agents/skills). Job #192229 montou um projeto à mão
 * porque este bloco só apontava as skills do bot.
 */
export function blocoPadrao(home: string = homedir()): string[] {
  return [
    '[Padrão INEMA: o mesmo do Claude Code no terminal e do Codex]',
    `Regras: ${home}/.claude/CLAUDE.md é a fonte única (no Codex o AGENTS.md manda ler este mesmo arquivo). Skills: ${home}/.claude/skills/<nome>/SKILL.md é a fonte única (o Codex vê as mesmas em ${home}/.agents/skills).`,
    'Antes de agir num pedido que cria ou publica algo (projeto, guia, página, curso, vídeo, reel, portal, Telegram, YouTube), ache no CLAUDE.md a regra que roteia o pedido e use a skill global que ela indica: pela ferramenta Skill no Claude, lendo o SKILL.md inteiro no Codex. Siga também as leituras obrigatórias que a regra cita (ex.: inema-design/DESIGN.md).',
    'Fazer à mão o que uma skill do padrão cobre não é entrega. Se a skill não puder rodar, diga qual é e por quê antes de seguir por outro caminho, e liste no fim o que ficou fora do padrão.',
    `Guia (guia/index.html): copie o modelo ${home}/projetos/confere-link/guia/ e rode ${home}/projetos/wifi/scripts/pronto-para-revisar.py <repo> até "PRONTO"; o pre-push global do git barra o guia fora do padrão.`,
    `Fim da resposta: liste as pendências do pedido inteiro e onde cada uma fica (⚙️ sozinho: vigia/timer/fila já registrado · 📱 no bot: pergunta já enviada · 🧠 precisa do Nei), como em ${home}/projetos/execucao-longa/regras/avisos-terminal.md, em texto normal. Sem pendência: "Pendências: nenhuma".`,
  ];
}

/** Bloco compacto para o prompt do agente CLI: padrão global + uma linha por skill do bot. */
export function blocoSkills(skills: SkillInfo[], rootDir: string = RAIZ, home: string = homedir()): string[] {
  const ativas = skills.filter((s) => !s.rascunho);
  const doBot = ativas.length ? [
    `Skills próprias do bot (complemento das globais, em ${rootDir}/skills/; leia <skill>/SKILL.md antes de usar):`,
    ...ativas.map((s) => `- ${s.id} — ${truncar(s.description, 160)}`),
  ] : [];
  return [
    ...blocoPadrao(home),
    ...doBot,
    'Skill que cabe no pedido (global ou do bot) vence resposta de memória. Se o preflight (ping) falhar, diga qual serviço está fora.',
  ];
}

/** Escreve um rascunho de skill (loop de aprendizado Hermes). Nunca promove. */
export function gravarRascunho(id: string, nome: string, descricao: string, corpo: string, dir: string = SKILLS_DIR): string {
  const seguro = id.toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'skill';
  const alvo = path.join(dir, '_rascunhos', seguro);
  fs.mkdirSync(alvo, { recursive: true });
  const md = `---\nname: ${nome}\ndescription: ${descricao.replace(/\n/g, ' ')}\nstatus: rascunho\n---\n\n${corpo.trim()}\n`;
  fs.writeFileSync(path.join(alvo, 'SKILL.md'), md);
  return alvo;
}

let cache: SkillInfo[] | null = null;
export function skillsCacheadas(): SkillInfo[] {
  if (cache === null) cache = listarSkills();
  return cache;
}
