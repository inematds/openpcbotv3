// Tela Central (Nei, 24/12/2026): painel novo em /central, com menu visual e a configuração do exb. O HTML fica em
// central.html (sem dado nenhum dentro: tudo vem de /api/painel/central, com o mesmo login). O tsc não copia .html,
// então a leitura vai à pasta src, que existe ao lado do dist nesta instalação.
import { readFileSync } from 'node:fs';

export const CENTRAL_HTML = readFileSync(new URL('../../../src/painel/tela/central.html', import.meta.url), 'utf8');
