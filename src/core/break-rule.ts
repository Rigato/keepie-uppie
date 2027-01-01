import { TUNING } from '../game/tuning'

/** Variantes conhecidas de breakable; qualquer outro valor conta como normal. */
export type BreakableVariant = 'normal' | 'vault' | 'reinforced'

/** Limiares de velocidade de rompimento (u/s). */
export interface BreakThresholds {
  breakSpeed: number
  vaultBreakSpeed: number
  reinforcedBreakSpeed: number
}

/** Normaliza `spec.variant` para a variante de regra. */
export function resolveBreakableVariant(variant: string | undefined): BreakableVariant {
  if (variant === 'reinforced') return 'reinforced'
  if (variant === 'vault') return 'vault'
  return 'normal'
}

/** Velocidade mínima para romper a variante (lê `TUNING.obstacle` por padrão). */
export function breakThresholdFor(
  variant: BreakableVariant | string | undefined,
  thresholds: BreakThresholds = TUNING.obstacle,
): number {
  const kind = resolveBreakableVariant(variant)
  if (kind === 'reinforced') return thresholds.reinforcedBreakSpeed
  if (kind === 'vault') return thresholds.vaultBreakSpeed
  return thresholds.breakSpeed
}

/**
 * Decide se o breakable estilhaça no impacto.
 *
 * - Fora do Fever: exige `speed >= limiar` da variante (ou `breakSpeedOverride`
 *   vindo do spec, quando presente), preservando a regra original.
 * - No Fever: normal e vault quebram com qualquer velocidade; `reinforced`
 *   continua exigindo o limiar reforçado.
 * - Com Wrecking Ball (`wreckingBallActive`): TODAS as variantes (inclusive
 *   `reinforced`) quebram em qualquer velocidade, sem importar o limiar.
 * - Com SNIPER SHOT (`sniperShotActive`, W9.3): o voo do Aimed Shot atravessa
 *   qualquer variante (inclusive `reinforced`/`vault`) sem perder velocidade.
 */
export function shouldShatterBreakable(
  variant: BreakableVariant | string | undefined,
  speed: number,
  feverActive = false,
  breakSpeedOverride?: number,
  wreckingBallActive = false,
  sniperShotActive = false,
): boolean {
  const kind = resolveBreakableVariant(variant)
  if (wreckingBallActive || sniperShotActive) return true
  if (feverActive && kind !== 'reinforced') return true
  const threshold = breakSpeedOverride ?? breakThresholdFor(kind)
  return speed >= threshold
}
