/**
 * Lógica pura do Giant Ball (W9.2 / B9.2.3).
 *
 * Enquanto ativo, o raio efetivo da bola (física, coleta de moedas/pickups/gols
 * e área de toque) escala por `TUNING.powerup.giantBallScale` (×1.35), e a
 * bola precisa continuar cabendo entre as paredes com o raio novo. O tween
 * visual fica na cena (L3), usando `effectiveVisualScale`.
 */
import { TUNING } from '../game/tuning'
import { clamp } from './math'

/** Escala visual/física sanitizada: ≥ 1 e finita; inválida vira 1 (sem encolher). */
function sanitizeScale(scale: number): number {
  return Number.isFinite(scale) && scale >= 1 ? scale : 1
}

/** Raio efetivo da bola: `baseRadius × giantBallScale` quando ativo. */
export function effectiveBallRadius(
  baseRadius: number = TUNING.ball.radius,
  active = false,
  scale: number = TUNING.powerup.giantBallScale,
): number {
  const base =
    Number.isFinite(baseRadius) && baseRadius > 0 ? baseRadius : TUNING.ball.radius
  if (!active) return base
  return base * sanitizeScale(scale)
}

/** Área de toque/ângulo efetiva: raio base escalado quando o Giant Ball está ativo. */
export function effectiveTouchRadius(
  baseRadius: number = TUNING.kick.touchRadius,
  active = false,
  scale: number = TUNING.powerup.giantBallScale,
): number {
  const base =
    Number.isFinite(baseRadius) && baseRadius > 0 ? baseRadius : TUNING.kick.touchRadius
  if (!active) return base
  return base * sanitizeScale(scale)
}

/** Escala visual (tween do sprite): 1 inativo, `giantBallScale` ativo. */
export function effectiveVisualScale(
  active = false,
  scale: number = TUNING.powerup.giantBallScale,
): number {
  return active ? sanitizeScale(scale) : 1
}

/**
 * Clamp horizontal da bola entre as paredes: `[wallWidth + raio,
 * worldWidth - wallWidth - raio]`. Se o campo for mais estreito que a bola,
 * devolve o centro do mundo. Entradas inválidas caem nos defaults seguros.
 */
export function clampBallToWalls(
  x: number,
  worldWidth: number = TUNING.world.width,
  wallWidth: number = TUNING.world.wallWidth,
  radius: number = TUNING.ball.radius,
): number {
  const width =
    Number.isFinite(worldWidth) && worldWidth > 0 ? worldWidth : TUNING.world.width
  const wall =
    Number.isFinite(wallWidth) && wallWidth >= 0 ? wallWidth : TUNING.world.wallWidth
  const r = Number.isFinite(radius) && radius >= 0 ? radius : TUNING.ball.radius
  const px = Number.isFinite(x) ? x : width / 2
  const min = wall + r
  const max = width - wall - r
  if (min > max) return width / 2
  return clamp(px, min, max)
}
