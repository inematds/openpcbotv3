import { afterEach, describe, expect, it, vi } from 'vitest';
import { listarAgentes } from './agentes.js';

afterEach(() => vi.unstubAllEnvs());

describe('agente principal (lead)', () => {
  it('segue o nível MENOR do modelos.env, com esforço medium', () => {
    vi.stubEnv('INEMA_CLAUDE_MENOR', 'claude-teste');
    const lead = listarAgentes('/pasta-que-nao-existe').concat(listarAgentes()).find((a) => a.id === 'lead')!;
    expect([lead.modelo, lead.esforco]).toEqual(['claude-teste', 'medium']);
  });
});
