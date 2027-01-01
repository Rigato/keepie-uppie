/**
 * Lógica pura do Adrenaline (W9.2 / B9.2.3).
 *
 * Enquanto ativo: a estamina não drena (ver `StaminaMeter.setAdrenalineActive`)
 * e cada chute limpo soma `adrenalineStreakStep` (2) ao streak em vez de 1.
 */
import { TUNING } from '../game/tuning'

/** Adrenaline ativo enquanto `endsAt > now` (tempos inválidos = inativo). */
export function isAdrenalineActive(endsAt: number, now: number): boolean {
  if (!Number.isFinite(endsAt) || !Number.isFinite(now)) return false
  return endsAt > now
}

/**
 * Passo somado ao streak por chute limpo.
 *
 * Inativo devolve `baseStep` (default 1); ativo devolve
 * `baseStep × activeStep` (default `TUNING.powerup.adrenalineStreakStep`, 2).
 * Valores não finitos ou ≤ 0 caem para os defaults seguros (1 e o tuning).
 */
export function adrenalineStreakStep(
  baseStep = 1,
  active = false,
  activeStep: number = TUNING.powerup.adrenalineStreakStep,
): number {
  const base = Number.isFinite(baseStep) && baseStep > 0 ? baseStep : 1
  if (!active) return base
  const step =
    Number.isFinite(activeStep) && activeStep > 0
      ? activeStep
      : TUNING.powerup.adrenalineStreakStep
  return base * step
}
