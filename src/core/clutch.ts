import { TUNING } from '../game/tuning'

/**
 * Zona CLUTCH!: últimos 20% da tela (80%–100%) com a bola em queda (`vy > 0`).
 */
export function isClutchZone(
  screenYRatio: number,
  vy: number,
  zoneRatio: number = TUNING.clutch.zoneRatio,
): boolean {
  if (!Number.isFinite(screenYRatio) || !Number.isFinite(vy) || !Number.isFinite(zoneRatio)) {
    return false
  }
  return vy > 0 && screenYRatio >= zoneRatio
}

/**
 * Alpha do pulso quente da faixa inferior: 0 abaixo da zona, sobe linearmente
 * de 0 (em `zoneRatio`) até `maxAlpha` (em 1.0), clampado a `[0, maxAlpha]`.
 */
export function clutchZoneAlpha(
  screenYRatio: number,
  zoneRatio: number = TUNING.clutch.zoneRatio,
  maxAlpha: number = TUNING.clutch.pulseMaxAlpha,
): number {
  if (!Number.isFinite(screenYRatio) || !Number.isFinite(zoneRatio) || !Number.isFinite(maxAlpha)) {
    return 0
  }
  const ceiling = Math.max(0, maxAlpha)
  if (screenYRatio < zoneRatio) return 0

  const span = 1 - zoneRatio
  if (span <= 0) return ceiling

  const t = Math.min(1, Math.max(0, (screenYRatio - zoneRatio) / span))
  return Math.min(ceiling, Math.max(0, ceiling * t))
}

/**
 * Pulso suave compartilhado entre a faixa CLUTCH! e o glow da linha de morte:
 * mesma frequência e faixa (0,64..1,0), garantindo leitura integrada.
 */
export function clutchPulse(nowMs: number): number {
  const { pulseMin, pulseDivisorMs } = TUNING.clutch
  const safeNow = Number.isFinite(nowMs) ? nowMs : 0
  return pulseMin + (1 - pulseMin) * Math.sin(safeNow / pulseDivisorMs)
}
