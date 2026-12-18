import { TUNING } from '../game/tuning'

/** Escala pentatônica maior (graus 0–5, com a oitava no teto). */
export const PENTATONIC_MAJOR = [1, 9 / 8, 5 / 4, 3 / 2, 5 / 3, 2] as const

/**
 * Sequência de moedas: coletas dentro de `windowMs` sobem um degrau da escala
 * até o teto de +1 oitava (2). Um gap maior que a janela (ou a primeira coleta)
 * reseta para o primeiro degrau (1).
 */
export class CoinChainPitch {
  private readonly windowMs: number
  private stepIndex = 0
  private lastAt: number | null = null

  constructor(windowMs: number = TUNING.music.coinChainWindowMs) {
    this.windowMs =
      Number.isFinite(windowMs) && windowMs >= 0 ? windowMs : TUNING.music.coinChainWindowMs
  }

  next(nowMs: number): number {
    const validNow = Number.isFinite(nowMs)
    const chained =
      validNow &&
      this.lastAt !== null &&
      nowMs - this.lastAt >= 0 &&
      nowMs - this.lastAt <= this.windowMs

    if (chained) {
      this.stepIndex = Math.min(this.stepIndex + 1, PENTATONIC_MAJOR.length - 1)
    } else {
      this.stepIndex = 0
    }

    if (validNow) this.lastAt = nowMs
    else this.lastAt = null

    return PENTATONIC_MAJOR[this.stepIndex]
  }

  reset(): void {
    this.stepIndex = 0
    this.lastAt = null
  }
}

/**
 * Pitch do chute conforme o streak limpo: sobe `step` por chute, limitado a
 * `max` (1 + max) e saturado ao atingir `onFireAt`. Streak ≤ 0 devolve 1.
 */
export function kickPitchForStreak(
  streakCount: number,
  onFireAt: number = TUNING.streak.onFireAt,
  step: number = TUNING.music.kickPitchStep,
  max: number = TUNING.music.kickPitchMax,
): number {
  if (!Number.isFinite(streakCount) || streakCount <= 0) return 1
  if (!Number.isFinite(step) || step <= 0 || !Number.isFinite(max) || max <= 0) return 1

  const cappedStreak =
    Number.isFinite(onFireAt) && onFireAt > 0 ? Math.min(streakCount, onFireAt) : streakCount
  const bonus = Math.min(max, step * cappedStreak)
  return 1 + Math.max(0, bonus)
}
