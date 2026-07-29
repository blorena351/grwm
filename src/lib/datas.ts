// Helpers de data partilhados entre páginas.

/**
 * Data de hoje no fuso local, em YYYY-MM-DD. Local e não UTC — senão de
 * madrugada a data cairia no dia anterior.
 */
export function hojeISO(agora: Date = new Date()): string {
  const mes = String(agora.getMonth() + 1).padStart(2, '0')
  const dia = String(agora.getDate()).padStart(2, '0')
  return `${agora.getFullYear()}-${mes}-${dia}`
}

/**
 * Meio-dia **local** de um YYYY-MM-DD. É o instante que se atribui a um
 * check-in que só tem data (os anteriores à v3): o meio-dia está longe das
 * fronteiras do dia em qualquer fuso, por isso a data nunca escorrega para a
 * véspera nem para o dia seguinte. `new Date('2026-07-26')` seria UTC — daí o
 * construtor por componentes.
 */
export function meioDiaLocal(date: string): Date {
  const [ano, mes, dia] = date.split('-').map(Number)
  return new Date(ano, mes - 1, dia, 12, 0, 0, 0)
}
