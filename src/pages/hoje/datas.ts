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
