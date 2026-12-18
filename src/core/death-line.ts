import { TUNING } from '../game/tuning'
import { clutchPulse } from './clutch'
import { clamp, smoothstep01 } from './math'

/**
 * Intensidade pura da linha de morte (Onda 5 / B5.2).
 *
 * A linha na borda inferior tem um glow quente coral/âmbar sutil em repouso.
 * Quando a bola cai abaixo de `warnRatio` (70% da tela) e está descendo, a
 * urgência sobe suavemente até a zona CLUTCH!; o pulso usa a mesma função
 * `clutchPulse` da faixa CLUTCH!, ficando integrado a ela.
 */
export interface DeathLineIntensity {
  /** 0 em repouso; 1 na linha de morte (bola em queda). */
  urgency: number
  /** Alpha da linha fina da borda. */
  lineAlpha: number
  /** Alpha do glow quente que sobe da borda. */
  glowAlpha: number
  /** Altura do glow (u de tela). */
  glowHeight: number
}

/** Urgência 0..1: só cresce com a bola em queda abaixo de `warnRatio`. */
export function deathLineUrgency(screenYRatio: number, vy: number): number {
  const { warnRatio } = TUNING.deathLine
  if (!Number.isFinite(screenYRatio) || !Number.isFinite(vy)) return 0
  if (vy <= 0 || screenYRatio <= warnRatio) return 0
  if (warnRatio >= 1) return 1
  const t = clamp((screenYRatio - warnRatio) / (1 - warnRatio), 0, 1)
  return smoothstep01(t)
}

/**
 * Valores de render da linha/glow em `screenYRatio`. Em repouso devolve os
 * alphas fixos de `TUNING.deathLine`; acima de `warnRatio`, cresce pela
 * urgência e pulsa na mesma frequência do pulso de CLUTCH!.
 */
export function deathLineIntensity(
  screenYRatio: number,
  vy: number,
  nowMs: number,
): DeathLineIntensity {
  const tuning = TUNING.deathLine
  const urgency = deathLineUrgency(screenYRatio, vy)
  const pulse = clutchPulse(nowMs)
  const dynamic = urgency * pulse
  return {
    urgency,
    lineAlpha:
      tuning.restLineAlpha + (tuning.peakLineAlpha - tuning.restLineAlpha) * dynamic,
    glowAlpha:
      tuning.restGlowAlpha + (tuning.peakGlowAlpha - tuning.restGlowAlpha) * dynamic,
    glowHeight:
      tuning.restGlowHeight + (tuning.peakGlowHeight - tuning.restGlowHeight) * urgency,
  }
}
