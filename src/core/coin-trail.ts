/**
 * Lógica pura do Coin Trail (W9.2 / B9.2.3).
 *
 * Enquanto o powerup está ativo, a cada `coinTrailIntervalMs` e com a bola em
 * movimento (`speed >= coinTrailMinSpeed`), spawna uma moeda à frente da bola
 * (ao longo da trajetória). A posição é clampada entre as paredes laterais e
 * entre os limites verticais passados pelo chamador (topo/base jogável em
 * coordenadas de mundo). Sem Phaser, sem DOM: a cena instancia a moeda.
 */
import { TUNING } from '../game/tuning'
import { clamp } from './math'

export interface CoinTrailInput {
  /** Posição atual da bola (coordenadas de mundo). */
  x: number
  y: number
  vx: number
  vy: number
  /** Relógio do chamador (ms), mesma base de `lastSpawnAt`. */
  now: number
  /** Timestamp do último spawn (`-Infinity` = nunca). */
  lastSpawnAt: number
  /** RNG injetado (0..1), determinístico em teste. Consumido só ao spawnar. */
  rng: () => number

  worldWidth?: number
  wallWidth?: number
  /** Raio da moeda comum / especial (defaults do `TUNING.collect`). */
  coinRadius?: number
  specialCoinRadius?: number
  /**
   * Bordas verticais jogáveis em coordenadas de mundo (o centro é clampado a
   * `[topY + raio, bottomY - raio]`). Omitir desliga o clamp nesse lado; a
   * cena deve passar o topo da câmera e a linha de morte.
   */
  topY?: number
  bottomY?: number
  /** Overrides opcionais de tuning (defaults em `TUNING.powerup`). */
  intervalMs?: number
  aheadOffset?: number
  specialChance?: number
  minSpeed?: number
}

export type CoinTrailSpawn =
  | {
      spawned: true
      x: number
      y: number
      /** true = moeda especial (`coin_special`). */
      special: boolean
      /** Raio coerente com o tipo sorteado. */
      radius: number
      /** Novo `lastSpawnAt` para o chamador guardar. */
      lastSpawnAt: number
    }
  | {
      spawned: false
      /** Mantém o `lastSpawnAt` anterior. */
      lastSpawnAt: number
    }

/** Quantas chamadas de `rng` o sorteio especial consome por spawn. */
export const COIN_TRAIL_RNG_CALLS = 1

/** Coin Trail ativo enquanto `endsAt > now` (tempos inválidos = inativo). */
export function isCoinTrailActive(endsAt: number, now: number): boolean {
  if (!Number.isFinite(endsAt) || !Number.isFinite(now)) return false
  return endsAt > now
}

function finiteOr(value: number | undefined, fallback: number): number {
  return value !== undefined && Number.isFinite(value) ? value : fallback
}

function nonNegativeOr(value: number | undefined, fallback: number): number {
  const v = finiteOr(value, fallback)
  return v >= 0 ? v : fallback
}

/**
 * Decide e calcula o próximo spawn do Coin Trail.
 *
 * - Só spawna quando `now - lastSpawnAt >= intervalMs` (inclusive no limite).
 * - Bola parada (`speed < minSpeed`) não spawna e não altera `lastSpawnAt`.
 * - Direção = `normalize(vx, vy)`; sem direção válida cai para cima `(0, -1)`.
 * - `posição = ball + direção × aheadOffset`, com clamp lateral usando o raio
 *   da moeda sorteada (`[wallWidth + r, worldWidth - wallWidth - r]`) e clamp
 *   vertical opcional (`[topY + r, bottomY - r]`).
 * - `roll = rng() < specialChance` define moeda especial (rng consumido só
 *   quando o spawn acontece).
 */
export function nextCoinTrailSpawn(input: CoinTrailInput): CoinTrailSpawn {
  const t = TUNING.powerup
  const lastSpawnAt = Number.isFinite(input.lastSpawnAt)
    ? input.lastSpawnAt
    : Number.NEGATIVE_INFINITY
  const noSpawn: CoinTrailSpawn = { spawned: false, lastSpawnAt }

  if (!Number.isFinite(input.now)) return noSpawn

  const intervalMs = nonNegativeOr(input.intervalMs, t.coinTrailIntervalMs)
  const elapsed = input.now - lastSpawnAt
  if (!(elapsed >= intervalMs)) return noSpawn

  const minSpeed = nonNegativeOr(input.minSpeed, t.coinTrailMinSpeed)
  const vx = Number.isFinite(input.vx) ? input.vx : 0
  const vy = Number.isFinite(input.vy) ? input.vy : 0
  const speed = Math.hypot(vx, vy)
  if (!(speed >= minSpeed)) return noSpawn

  // Normaliza a direção; velocidade nula/não finita cai para cima com segurança.
  let dirX = speed > 0 ? vx / speed : 0
  let dirY = speed > 0 ? vy / speed : -1
  if (!Number.isFinite(dirX) || !Number.isFinite(dirY) || (dirX === 0 && dirY === 0)) {
    dirX = 0
    dirY = -1
  }

  const worldWidth = finiteOr(input.worldWidth, TUNING.world.width)
  const wallWidth = nonNegativeOr(input.wallWidth, TUNING.world.wallWidth)
  const coinRadius = nonNegativeOr(input.coinRadius, TUNING.collect.coinRadius)
  const specialCoinRadius = nonNegativeOr(
    input.specialCoinRadius,
    TUNING.collect.coinSpecialRadius,
  )

  const specialChanceRaw = finiteOr(input.specialChance, t.coinTrailSpecialChance)
  const specialChance = clamp(specialChanceRaw, 0, 1)
  const roll = input.rng()
  const special =
    typeof roll === 'number' && Number.isFinite(roll) && roll < specialChance
  const radius = special ? specialCoinRadius : coinRadius

  const aheadOffset = finiteOr(input.aheadOffset, t.coinTrailAheadOffset)
  const ballX = Number.isFinite(input.x) ? input.x : worldWidth / 2
  const ballY = Number.isFinite(input.y) ? input.y : 0

  let nextX = ballX + dirX * aheadOffset
  let nextY = ballY + dirY * aheadOffset

  // Clamp lateral: mantém a moeda inteira dentro das paredes.
  const minX = wallWidth + radius
  const maxX = worldWidth - wallWidth - radius
  nextX = minX > maxX ? worldWidth / 2 : clamp(nextX, minX, maxX)

  // Clamp vertical opcional (bordas em coordenadas de mundo).
  const hasTop = input.topY !== undefined && Number.isFinite(input.topY)
  const hasBottom = input.bottomY !== undefined && Number.isFinite(input.bottomY)
  if (hasTop && hasBottom) {
    const top = input.topY as number
    const bottom = input.bottomY as number
    const minY = top + radius
    const maxY = bottom - radius
    nextY = minY > maxY ? (top + bottom) / 2 : clamp(nextY, minY, maxY)
  } else if (hasTop) {
    nextY = Math.max(nextY, (input.topY as number) + radius)
  } else if (hasBottom) {
    nextY = Math.min(nextY, (input.bottomY as number) - radius)
  }

  return {
    spawned: true,
    x: nextX,
    y: nextY,
    special,
    radius,
    lastSpawnAt: input.now,
  }
}
