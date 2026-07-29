// Helpers de data da página Hoje. O `date` do CheckIn é a data de hoje no fuso
// local — ver `hojeISO` em `src/lib/datas.ts`.

/** "Domingo, 26 de julho" — subtítulo do cabeçalho. */
export function dataLonga(iso: string): string {
  const d = new Date(`${iso}T00:00:00`)
  if (Number.isNaN(d.getTime())) return iso
  const texto = d.toLocaleDateString('pt-PT', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  })
  return texto.charAt(0).toUpperCase() + texto.slice(1)
}

/**
 * "08:15" — hora a que um check-in foi criado, para as linhas de "já vestiste
 * hoje". Devolve `null` quando não há instante válido: os check-ins anteriores
 * à v3 ganharam `criadoEm` na migração, mas um restauro de um backup antigo
 * pode trazê-los sem ele — e inventar uma hora seria mentir sobre o histórico.
 */
export function horaCurta(instante: Date | undefined): string | null {
  if (!(instante instanceof Date) || Number.isNaN(instante.getTime())) return null
  return instante.toLocaleTimeString('pt-PT', {
    hour: '2-digit',
    minute: '2-digit',
  })
}
