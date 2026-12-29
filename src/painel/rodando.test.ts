// Tela Rodando: leitura do systemd, das chamadas de IA e do que cada vigia espera.
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import type { Painel } from './agregador.js';
import { coletarRodando, contasDoAmbiente, esperaDe, lerIAs, lerTerminais, lerShow, projetoDoCaminho } from './fontes/rodando.js';
import { caminhosPadrao, type DepsPainel } from './tipos.js';
import { Cache } from './util.js';

describe('tela Rodando', () => {
  it('separa chamada automática de terminal aberto', () => {
    const ps = [' 10 60 /h/.local/bin/claude -p --model claude-opus-5-6 --effort low', ' 11 60 timeout 7200 claude -p --model x', ' 12 5 claude -p --dangerously-skip-permissions --model claude-opus-5-6',
      ' 13 900 claude --resume abc', ' 14 30 /h/bin/codex exec -m gpt-6.2-sol -', ' 15 30 node /h/bin/codex exec -', ' 16 30 codex', ' 17 9 claude'].join('\n');
    expect(lerIAs(ps)).toEqual([
      { pid: 10, seg: 60, motor: 'claude', modelo: 'claude-opus-5-6' }, { pid: 12, seg: 5, motor: 'claude', modelo: 'claude-opus-5-6' }, { pid: 14, seg: 30, motor: 'codex', modelo: 'gpt-6.2-sol' }]);
  });
  it('conta do processo pelo ambiente com que começou; terminal não é chamada automática', () => {
    expect(contasDoAmbiente('A=1\0CODEX_HOME=/h/.codex-tec\0')).toEqual({ claude: 'nei', codex: 'inematec' });
    expect(contasDoAmbiente('CLAUDE_CONFIG_DIR=/h/.claude-inematds/\0CODEX_HOME=/h/.codex-2')).toEqual({ claude: 'inematds', codex: 'inematds' });
    expect(lerTerminais(' 1 5 claude -p x\n 2 5 claude --resume a\n 3 5 codex exec -\n 4 5 /h/codex\n 5 5 codex app-server')).toEqual([{ pid: 2, motor: 'claude' }, { pid: 4, motor: 'codex' }]);
  });
  it('acha o projeto no caminho e o que o vigia espera', () => {
    expect(projetoDoCaminho('/usr/bin/bash /h/projetos/output/ev-x/rodar.sh', '/h/projetos')).toBe('output/ev-x');
    expect(projetoDoCaminho('/h/projetos/imobviral/auto', '/h/projetos')).toBe('imobviral');
    expect(projetoDoCaminho('/tmp', '/h/projetos')).toBe('');
    expect(esperaDe('Embed: x · Short', 'x')).toContain('O vídeo sair');
    expect(esperaDe('Fase 2: x', 'x')).toContain('avatar');
    expect(esperaDe('Aviso final', 'y')).toBe('Outros');
  });
  it('junta as fontes sem mostrar a linha de comando nem os serviços do sistema', async () => {
    const h = mkdtempSync(join(tmpdir(), 'rodando-')), pasta = join(h, 'projetos/p'); mkdirSync(pasta, { recursive: true });
    mkdirSync(join(h, 'projetos/wifi/continua'), { recursive: true });
    writeFileSync(join(pasta, 'CONTINUAR.md'), '# CONTINUAR: links do guia\n');
    const agora = 1_798_264_000;
    writeFileSync(join(h, 'projetos/wifi/continua/estado.json'), JSON.stringify({
      a: { pasta, estado: 'esperando', desde: '2026-12-26 01:00', teto_h: 1 }, b: { pasta, estado: 'rodando', inicio: '2026-12-26 02:00', desde: '2026-12-26 01:00' }, c: { pasta, estado: 'feito' },
      f: { pasta, estado: 'falhou', desde: '2026-12-26 01:00', fim: '2026-12-26 02:00', resultado: 'FALHOU: x' } }));
    const show = [`Id=ev-x.service\nDescription=/usr/bin/bash ${h}/projetos/output/ev-x/rodar.sh --chave segredo\nActiveState=active\nTransient=yes\nType=simple\nExecMainStartTimestamp=@${agora - 600}`,
      `Id=dbus.service\nDescription=D-Bus\nActiveState=active\nTransient=no\nFragmentPath=/usr/lib/systemd/user/dbus.service\nType=notify`,
      `Id=bot.service\nDescription=bot\nActiveState=active\nTransient=no\nFragmentPath=${h}/.config/systemd/user/bot.service\nType=simple`,
      `Id=clima.service\nDescription=clima\nActiveState=failed\nTransient=no\nFragmentPath=${h}/.config/systemd/user/clima.service\nType=oneshot`].join('\n\n');
    expect(lerShow(show, h).length).toBe(4);
    const d = { caminhos: { ...caminhosPadrao(h), home: h, raizProjetos: join(h, 'projetos') }, cache: new Cache(), agora: () => agora, exec: async (c: string) => ({ ok: true, stdout: c === 'systemctl' ? show : '', stderr: '', codigo: 0 }) } as unknown as DepsPainel;
    const r = await coletarRodando(d, { grupos: {}, alertas: [] } as unknown as Painel);
    expect(r.lido).toBe(true);
    expect(r.trabalhos.map((x) => [x.nome, x.detalhe])).toEqual([['ev-x', 'output/ev-x']]);
    expect(r.ligados.map((x) => x.nome)).toEqual(['bot']);
    expect(r.esperando).toMatchObject([{ espera: 'Outros', itens: [{ id: 'a', titulo: 'links do guia', nota: 'passou do prazo' }] }]);
    expect(r.sessoes).toHaveLength(1);
    expect(r.ruins.map((x) => x.nome).sort()).toEqual(['clima', 'f']);
    expect(JSON.stringify(r)).not.toContain('segredo');
  });
});
