import { describe, expect, it } from 'vitest';

import { blocoSkills, type SkillInfo } from './skills.js';
import { identidade } from './agente-cli.js';

const skill = (id: string, rascunho = false): SkillInfo => ({ id, name: id, description: `faz ${id}`, dir: `/x/${id}`, rascunho });

describe('blocoSkills — padrão global antes das skills do bot (job #192229)', () => {
  it('abre apontando CLAUDE.md e ~/.claude/skills como fonte única, para Claude e Codex', () => {
    const t = blocoSkills([skill('inemavox')], '/bot', '/home/u').join('\n');
    expect(t.indexOf('/home/u/.claude/CLAUDE.md')).toBeGreaterThanOrEqual(0);
    expect(t).toContain('/home/u/.claude/skills/<nome>/SKILL.md');
    expect(t).toContain('/home/u/.agents/skills');
    expect(t).toContain('não é entrega');
    // o padrão vem antes da lista do bot
    expect(t.indexOf('CLAUDE.md')).toBeLessThan(t.indexOf('Skills próprias do bot'));
  });

  it('skills do bot entram como complemento; rascunho fica fora', () => {
    const t = blocoSkills([skill('inemavox'), skill('teste', true)], '/bot', '/home/u').join('\n');
    expect(t).toContain('complemento das globais, em /bot/skills/');
    expect(t).toContain('- inemavox — faz inemavox');
    expect(t).not.toContain('- teste');
  });

  it('sem skill do bot, o padrão global continua no prompt', () => {
    const t = blocoSkills([], '/bot', '/home/u').join('\n');
    expect(t).toContain('/home/u/.claude/CLAUDE.md');
    expect(t).not.toContain('Skills próprias do bot');
  });

  it('mesma régua do terminal: modelo do guia, script, trava e pendências do pedido inteiro (Nei 09/12)', () => {
    const t = blocoSkills([], '/bot', '/home/u').join('\n');
    expect(t).toContain('/home/u/projetos/confere-link/guia/');
    expect(t).toContain('pronto-para-revisar.py');
    expect(t).toContain('/home/u/projetos/execucao-longa/regras/avisos-terminal.md');
    expect(t).toContain('Pendências: nenhuma');
  });

  it('IDENTIDADE.md define executar como entregar pelo padrão do terminal', () => {
    expect(identidade()).toContain('Executar é entregar pelo padrão');
  });
});
