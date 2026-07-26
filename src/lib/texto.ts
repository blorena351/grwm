// Helpers de texto partilhados entre páginas.

/**
 * Minúsculas, sem acentos e sem espaços nas pontas — a pesquisa não pode
 * depender de "ç" nem "ã".
 */
export function normalizar(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase()
}
