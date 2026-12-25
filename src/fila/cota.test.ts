import { mkdtempSync, utimesSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import Database from 'better-sqlite3';

import { cotaConferir, cotaRegistrar, CotaEsgotada, horarioVolta, poolDe, recusaCotaClaude, recusaCotaCodex } from './cota.js';
import { falhaCodex } from './saida-codex.js';

// Recusa REAL do Claude Code (16/11/2026 14:34, crítico do r7ex; ids de conta removidos).
export const RECUSA_CLAUDE = JSON.stringify({
  type: 'result', subtype: 'success', is_error: true, api_error_status: 429, api_error_type: 'rate_limit_error',
  api_error_origin: 'first_party', api_error: 'usage_limit_reached', num_turns: 1, terminal_reason: 'api_error',
  result: "You've hit your weekly limit · resets 9pm (America/Sao_Paulo)",
});
// 16/11/2026 14:34 em São Paulo (UTC-3) = 17:34Z
const AGORA = Date.UTC(2026, 10, 16, 17, 34) / 1000;

const envTemp = () => ({ INEMA_COTA_DB: join(mkdtempSync(join(tmpdir(), 'cota-')), 'state.sqlite'), CLAUDE_CONFIG_DIR: '/x/.claude' });

describe('trava de cota compartilhada', () => {
  it('recusa real vira o horário de volta (21:00 de São Paulo)', () => {
    expect(recusaCotaClaude(RECUSA_CLAUDE, AGORA)).toBe(Date.UTC(2026, 10, 17, 0, 0) / 1000);
  });

  it('resposta normal falando de limite não trava', () => {
    expect(recusaCotaClaude(JSON.stringify({ type: 'result', is_error: false, result: "You've hit your weekly limit · resets 9pm (America/Sao_Paulo)" }), AGORA)).toBeUndefined();
    expect(recusaCotaClaude('não é json', AGORA)).toBeUndefined();
    expect(recusaCotaClaude(JSON.stringify({ is_error: true, result: 'outro erro' }), AGORA)).toBeUndefined();
  });

  it('horário com data; absurdo ou fuso inválido é ignorado', () => {
    const agora = Date.UTC(2026, 10, 15, 14, 0) / 1000;
    expect(horarioVolta('resets Nov 16, 9pm (America/Sao_Paulo)', agora)).toBe(Date.UTC(2026, 10, 17, 0, 0) / 1000);
    expect(horarioVolta('resets Dec 30, 9pm (America/Sao_Paulo)', agora)).toBeUndefined();
    expect(horarioVolta('resets 9pm (Lugar/Inexistente)', agora)).toBeUndefined();
  });

  describe('recusa do Codex', () => {
    // Mensagem REAL de 24/12/2026 (codex-cli 0.179.0): apóstrofo curvo e hora da máquina.
    const real = (volta: string) => `You\u2019ve hit your usage limit. Upgrade to Pro (https://chatgpt.com/explore/pro), visit https://chatgpt.com/settings/usage to purchase more credits or try again at ${volta}.`;
    const local = (dia: number, h: number, min: number) => new Date(2026, 11, dia, h, min).getTime() / 1000;
    const ate = (mensagem: string, agora: number) => recusaCotaCodex(falhaCodex(JSON.stringify({ type: 'turn.failed', error: { message: mensagem } })), agora);

    it('hora de hoje, com 1 min de folga; hora que já passou é amanhã', () => {
      expect(ate(real('10:24 PM'), local(24, 22, 20))).toBe(local(24, 22, 25));
      expect(ate(real('10:24 PM'), local(24, 23, 0))).toBe(local(25, 22, 25));
      expect(ate(real('10:24 PM'), local(24, 22, 26))).toBe(local(24, 22, 27));
      expect(ate(real('12:10 AM'), local(24, 23, 0))).toBe(local(25, 0, 11));
    });
    it('hora com data', () => {
      expect(ate(real('Dec 25th, 2026 3:24 AM'), local(24, 22, 20))).toBe(local(25, 3, 25));
    });
    it('apóstrofo reto também; sem hora, ilegível ou absurda vale 1 h', () => {
      const agora = local(24, 22, 20);
      expect(ate(real('10:24 PM').replace('\u2019', "'"), agora)).toBe(local(24, 22, 25));
      for (const m of ['You\u2019ve hit your usage limit.', real('logo'), real('99:99 PM'), real('Dec 25th, 2031 3:24 AM'), 'Your workspace is out of credits.']) expect(ate(m, agora)).toBe(agora + 3600);
    });
    it('outro erro que cita limite no meio não trava', () => {
      expect(ate('stream disconnected: You\u2019ve hit your usage limit', 1000)).toBeUndefined();
    });
  });

  it('429 momentâneo trava só 5 min', () => {
    expect(recusaCotaClaude(JSON.stringify({ is_error: true, api_error_status: 429 }), AGORA)).toBe(AGORA + 300);
  });

  it('grava, confere e libera no horário; mesma chave do ia_motor.py', () => {
    const env = envTemp();
    expect(poolDe('claude', env)).toBe('claude:/x/.claude');
    cotaConferir('claude', env, AGORA);                       // livre
    cotaRegistrar('claude', env, AGORA + 3600, AGORA);
    expect(() => cotaConferir('claude', env, AGORA)).toThrow(CotaEsgotada);
    expect(() => cotaConferir('claude', env, AGORA)).toThrow(/claude sem cota \(até/);
    cotaConferir('claude', env, AGORA + 3601);                // passou o horário
    cotaConferir('codex', env, AGORA);                        // outra conta não é afetada
  });

  it('bloqueio manual do EngineBridge também vale', () => {
    const env = envTemp();
    cotaRegistrar('codex', env, 0);                           // cria o banco
    const db = new Database(env.INEMA_COTA_DB);
    db.prepare('UPDATE pools SET blocked=1').run();
    db.prepare("INSERT OR IGNORE INTO pools(pool, blocked) VALUES ('claude:/x/.claude', 1)").run();
    db.close();
    expect(() => cotaConferir('claude', env, AGORA)).toThrow(/bloqueio manual/);
  });

  it('banco inacessível não impede a chamada', () => {
    expect(() => cotaConferir('claude', { INEMA_COTA_DB: '/etc/passwd/nao/state.sqlite' }, AGORA)).not.toThrow();
  });

  describe('soltura automática quando a cota volta antes', () => {
    const medir = (env: { INEMA_COTA_DB: string }, pcts: unknown[], idade = 60) => {
      const dir = mkdtempSync(join(tmpdir(), 'uso-'));
      const arq = join(dir, `cc_limits_${process.getuid?.() ?? 0}_.claude.json`);
      writeFileSync(arq, JSON.stringify({ limits: pcts.map((percent) => ({ percent })) }));
      utimesSync(arq, AGORA - idade, AGORA - idade);
      return { ...env, CLAUDE_CONFIG_DIR: '/x/.claude', INEMA_COTA_USO_DIR: dir };
    };
    // Recusa registrada 2 h antes de AGORA: a hora de espera já passou.
    const travado = (pcts: unknown[], idade?: number, prazo = 86400) => {
      const env = medir(envTemp(), pcts, idade);
      cotaRegistrar('claude', env, AGORA + prazo, AGORA - 7200);
      return env;
    };

    it('uso baixo e recente solta de vez', () => {
      const env = travado([15, 4, 0]);
      cotaConferir('claude', env, AGORA);
      cotaConferir('claude', { ...env, INEMA_COTA_USO_DIR: '/nada' }, AGORA);   // trava zerada no banco
    });

    it('menos de 1 h depois da recusa não solta, nem com uso baixo', () => {
      const env = medir(envTemp(), [4]);
      cotaRegistrar('claude', env, AGORA + 86400, AGORA - 3500);
      expect(() => cotaConferir('claude', env, AGORA)).toThrow(CotaEsgotada);
      cotaConferir('claude', env, AGORA + 200);
    });

    it('um limite cheio na medição recente mantém a trava', () => {
      expect(() => cotaConferir('claude', travado([4, 90]), AGORA)).toThrow(CotaEsgotada);
    });

    it('sem medição válida (velha, vazia, ilegível, ausente): passa 1 sonda e, se recusada, segura 1 hora', () => {
      for (const env of [travado([95], 1801), travado([]), travado([4, null]), { ...travado([4]), INEMA_COTA_USO_DIR: '/nada' }]) {
        cotaConferir('claude', env, AGORA);
        cotaRegistrar('claude', env, AGORA + 86400, AGORA);
        expect(() => cotaConferir('claude', env, AGORA + 60)).toThrow(CotaEsgotada);
        cotaConferir('claude', env, AGORA + 3700);
      }
    });

    it('Codex e 429 curto não são soltos', () => {
      const env = travado([4]);
      cotaRegistrar('codex', env, AGORA + 86400, AGORA - 7200);
      expect(() => cotaConferir('codex', env, AGORA)).toThrow(CotaEsgotada);
      expect(() => cotaConferir('claude', travado([4], 60, 300), AGORA)).toThrow(CotaEsgotada);
    });

    it('bloqueio manual nunca é solto', () => {
      const env = travado([4]);
      const db = new Database(env.INEMA_COTA_DB);
      db.prepare('UPDATE pools SET blocked=1').run(); db.close();
      expect(() => cotaConferir('claude', env, AGORA)).toThrow(/bloqueio manual/);
    });
  });
});
