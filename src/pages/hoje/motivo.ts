import { targetWarmth } from '../../engine/suggest'
import type { DailyWeather, Peca } from '../../types'

// Explicação da proposta do dia. Tudo o que sai daqui vem do motor
// (`outfitWarmth` / `targetWarmth`) ou da previsão — nada é inventado.

/** A partir daqui a chuva pesa no score (mesmo limiar de `scoreOutfit`). */
const CHUVA_FORTE = 50
/** Abaixo do limiar do motor, mas já vale a pena avisar. */
const CHUVA_POSSIVEL = 30
/** km/h a partir dos quais o vento muda a sensação percebida. */
const VENTO_RELEVANTE = 30

/** Folga de warmth que ainda conta como "bem ajustado" (igual ao motor). */
const FOLGA = 0.5

const grau = (t: number) => `${Math.round(t)}°`

/** Sensação térmica média do dia — a mesma que o motor usa em `targetWarmth`. */
export function sensacaoMedia(w: DailyWeather): number {
  return (w.apparentMin + w.apparentMax) / 2
}

/**
 * Uma ou duas frases sobre o encaixe do outfit no dia: peso do outfit vs alvo
 * do dia, e depois chuva (ou, na falta dela, vento) quando for relevante.
 */
export function porqueEsteOutfit(
  warmth: number,
  weather: DailyWeather,
  pecas: Peca[],
): string {
  const alvo = targetWarmth(weather)
  const diff = warmth - alvo
  const peso = warmth.toFixed(1).replace('.', ',')
  const sensacao = grau(sensacaoMedia(weather))

  const ajuste =
    diff > FOLGA
      ? `Pode ser quente demais: o peso deste outfit (${peso}) está acima do alvo ${alvo} para uma sensação média de ${sensacao}.`
      : diff < -FOLGA
        ? `Pode ser leve demais: o peso deste outfit (${peso}) está abaixo do alvo ${alvo} para uma sensação média de ${sensacao}.`
        : `Bem ajustado: o peso deste outfit (${peso}) encaixa no alvo ${alvo} para uma sensação média de ${sensacao}.`

  const frases = [ajuste]
  const chuva = Math.round(weather.precipProb)
  const impermeavel = pecas.some((p) => p.waterproof)

  if (chuva >= CHUVA_FORTE) {
    frases.push(
      impermeavel
        ? `Com ${chuva}% de probabilidade de chuva, este conjunto já leva peça impermeável.`
        : `Com ${chuva}% de probabilidade de chuva e nada impermeável, leva algo por cima.`,
    )
  } else if (chuva >= CHUVA_POSSIVEL) {
    frases.push(
      impermeavel
        ? `Pode chover (${chuva}%), mas há peça impermeável no conjunto.`
        : `Pode chover (${chuva}%) — leva guarda-chuva.`,
    )
  } else if (weather.windMax >= VENTO_RELEVANTE) {
    frases.push(
      `Vento até ${Math.round(weather.windMax)} km/h — a sensação vai ser mais fria do que o termómetro.`,
    )
  }

  return frases.join(' ')
}
