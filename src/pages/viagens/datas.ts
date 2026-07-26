// Helpers de data para o modo viagem. Todas as datas são YYYY-MM-DD.
// Usamos o meio-dia local para formatar/subtrair — evita saltos de dia por
// causa de fusos horários e mudanças de hora.

import { hojeISO } from '../../lib/datas'

const aoMeioDia = (iso: string) => new Date(`${iso}T12:00:00`)

const MS_POR_DIA = 86_400_000

const fmtDia = new Intl.DateTimeFormat('pt-PT', {
  weekday: 'short',
  day: '2-digit',
  month: 'short',
})

const fmtCurto = new Intl.DateTimeFormat('pt-PT', {
  day: '2-digit',
  month: 'short',
})

const fmtSemana = new Intl.DateTimeFormat('pt-PT', { weekday: 'short' })

/** Ex. "seg., 27 jul." */
export const formatarDia = (iso: string) => fmtDia.format(aoMeioDia(iso))

/** Ex. "SEG" — dia da semana para os mini-cartões da previsão. */
export const diaDaSemanaCurto = (iso: string) =>
  fmtSemana.format(aoMeioDia(iso)).replace('.', '').toUpperCase()

/** Ex. "27 jul." — data curta, para badges e mini-cartões. */
export const formatarDataCurta = (iso: string) => fmtCurto.format(aoMeioDia(iso))

/** Ex. "27 jul. – 30 jul." (ou um só dia quando início = fim). */
export function formatarIntervalo(inicio: string, fim: string): string {
  if (inicio === fim) return fmtCurto.format(aoMeioDia(inicio))
  return `${fmtCurto.format(aoMeioDia(inicio))} – ${fmtCurto.format(aoMeioDia(fim))}`
}

/** Nº de dias, inclusive, entre duas datas. */
export function numeroDeDias(inicio: string, fim: string): number {
  const ms = aoMeioDia(fim).getTime() - aoMeioDia(inicio).getTime()
  return Math.round(ms / MS_POR_DIA) + 1
}

/**
 * Dias de previsão a pedir à API para cobrir a viagem: a Open-Meteo conta
 * sempre a partir de hoje, logo é preciso pedir até ao fim da viagem.
 */
export const diasDePrevisaoAte = (fim: string) => numeroDeDias(hojeISO(), fim)
