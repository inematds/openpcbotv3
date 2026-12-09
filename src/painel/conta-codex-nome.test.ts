import { describe, it, expect } from 'vitest';
import { contaCodexNome } from './fontes/motores.js';

describe('contaCodexNome', () => {
  it('traduz a pasta do Codex no nome da conta', () => {
    expect(contaCodexNome('/home/x/.codex-2')).toBe('inematds');
    expect(contaCodexNome('/home/x/.codex-tec/')).toBe('tec');
    expect(contaCodexNome('/home/x/.codex')).toBe('nei');
    expect(contaCodexNome('/home/x/.codex-outra')).toBe('.codex-outra');
  });
});

import { valorEnv } from './fontes/creditos.js';
describe('valorEnv', () => {
  it('lê a conta dos .env do claude-conta e do codex-conta', () => {
    expect(valorEnv('CONTA=inematds\n', 'CONTA')).toBe('inematds');
    expect(valorEnv('# x\nexport CODEX_HOME="/h/.codex-tec"\n', 'CODEX_HOME')).toBe('/h/.codex-tec');
    expect(valorEnv(null, 'CONTA')).toBeNull();
  });
});
