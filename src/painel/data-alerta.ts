// Datas de eventos no fuso do Nei, independentes do TZ do processo.
export function dataHora(t: number | null | undefined): string {
  if (t == null || !Number.isFinite(t)) return 'data e hora indisponíveis';
  return new Date(t * 1000).toLocaleString('pt-BR', {
    timeZone: 'America/Sao_Paulo', day: '2-digit', month: '2-digit', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  }).replace(', ', ' às ');
}

// A consulta não é a data da falha. Nunca apresentar uma como se fosse a outra.
export function comConsulta(texto: string, t: number): string {
  return /\d{2}\/\d{2}\/\d{4} às \d{2}:\d{2}/.test(texto)
    ? texto : `${texto} (consultado em ${dataHora(t)}; data do evento indisponível)`;
}
