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
