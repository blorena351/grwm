import type { DailyWeather } from '../../types'

// Frase-resumo do cartão de previsão da viagem — derivada só dos dados reais
// da previsão, sem IA e sem texto escrito à mão por destino.

/** Algum dia com esta probabilidade de precipitação conta como viagem com chuva. */
const LIMITE_CHUVA = 50
/** Amplitude térmica média (tMax − tMin) acima da qual se veste por camadas. */
const LIMITE_AMPLITUDE = 8
/** Temperatura média do período a partir da qual a viagem é "quente". */
const LIMITE_QUENTE = 22
/** …e abaixo da qual é "fria". */
const LIMITE_FRIO = 8
/** O cartão é curto: no máximo duas frases. */
const MAX_FRASES = 2

/** Temperatura média do período: média das médias diárias (tMin/tMax). */
export function temperaturaMedia(dias: DailyWeather[]): number {
  if (dias.length === 0) return 0
  const soma = dias.reduce((total, d) => total + (d.tMin + d.tMax) / 2, 0)
  return soma / dias.length
}

/** Amplitude térmica média do período (tMax − tMin). */
export function amplitudeMedia(dias: DailyWeather[]): number {
  if (dias.length === 0) return 0
  const soma = dias.reduce((total, d) => total + (d.tMax - d.tMin), 0)
  return soma / dias.length
}

/**
 * Frase-resumo da previsão. As regras são avaliadas por esta ordem e ficam
 * pelas primeiras {@link MAX_FRASES}:
 *
 *  1. CHUVA     — algum dia com `precipProb` ≥ 50%
 *                 → "Conta com chuva — leva impermeável."
 *  2. CALOR     — temperatura média do período ≥ 22°
 *                 → "Quente — roupa leve."
 *     FRIO      — temperatura média do período ≤ 8°
 *                 → "Frio — leva casaco quente."
 *  3. AMPLITUDE — amplitude térmica média (tMax − tMin) > 8°
 *                 → "Dias amplos — veste por camadas."
 *
 * Sem nenhuma regra activa, devolve uma frase neutra; sem dias, devolve "".
 */
export function resumoDaPrevisao(dias: DailyWeather[]): string {
  if (dias.length === 0) return ''

  const frases: string[] = []

  if (dias.some((d) => d.precipProb >= LIMITE_CHUVA)) {
    frases.push('Conta com chuva — leva impermeável.')
  }

  const media = temperaturaMedia(dias)
  if (media >= LIMITE_QUENTE) frases.push('Quente — roupa leve.')
  else if (media <= LIMITE_FRIO) frases.push('Frio — leva casaco quente.')

  if (amplitudeMedia(dias) > LIMITE_AMPLITUDE) {
    frases.push('Dias amplos — veste por camadas.')
  }

  if (frases.length === 0) return 'Tempo estável — o essencial chega.'
  return frases.slice(0, MAX_FRASES).join(' ')
}
