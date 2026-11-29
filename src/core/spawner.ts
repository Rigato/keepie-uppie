import type { ObstacleKind, ObstacleSpawn } from '../game/contracts'
import { TUNING } from '../game/tuning'
import { chapterAt, chapterIndexAt, obstacleStepAt } from './chapters'
import { smoothstep } from './math'
import { isFree, resolvePlacement, spawnRect, type SpawnRect } from './spawn-layout'

/** PRNG determinístico e barato: mesma seed = mesma sequência. */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export interface SpawnInput {
  /** scrollY da câmera (negativo ao subir). */
  cameraTop: number
  /** Altitude já conquistada, em metros. */
  meters: number
  /** x da bola agora (para não nascer em cima dela). */
  ballX: number
}

const KIND_ORDER: readonly ObstacleKind[] = [
  'barrier',
  'breakable',
  'bird',
  'bumper',
  'ramp',
  'wind',
  'cloud',
  'shutter',
  'well',
]

interface Dimensions {
  width: number
  height: number
}

const BASE_DIMENSIONS: Record<ObstacleKind, Dimensions> = {
  barrier: { width: TUNING.obstacle.barrierWidth, height: TUNING.obstacle.barrierHeight },
  breakable: { width: TUNING.obstacle.breakableWidth, height: TUNING.obstacle.breakableHeight },
  bird: { width: TUNING.obstacle.birdWidth, height: TUNING.obstacle.birdHeight },
  bumper: {
    width: TUNING.obstacle.bumperRadius * 2,
    height: TUNING.obstacle.bumperRadius * 2,
  },
  ramp: { width: TUNING.obstacle.rampWidth, height: TUNING.obstacle.rampHeight },
  rampDouble: {
    width: TUNING.obstacle.rampDoubleWidth,
    height: TUNING.obstacle.rampDoubleHeight,
  },
  wind: { width: TUNING.obstacle.windWidth, height: TUNING.obstacle.windHeight },
  cloud: { width: TUNING.obstacle.cloudWidth, height: TUNING.obstacle.cloudHeight },
  shutter: { width: TUNING.obstacle.shutterWidth, height: TUNING.obstacle.shutterHeight },
  well: { width: TUNING.obstacle.wellWidth, height: TUNING.obstacle.wellHeight },
}

/**
 * Retângulo de layout de um obstáculo já colocado. Usa as dimensões do spec;
 * duas exceções geométricas:
 *  - birds: a formação em V se espalha em y além de um pássaro isolado;
 *  - ramp: a barra é rotacionada, então sua AABB é maior que `rampHeight`.
 */
export function obstacleRect(spec: ObstacleSpawn): SpawnRect {
  if (spec.kind === 'bird') {
    const spread = TUNING.spawn.birdFlockSpread
    return spawnRect(spec.x, spec.y, spec.width + 2 * spread, spec.height + 4 * spread)
  }
  if (spec.kind === 'ramp') {
    const angle = (TUNING.obstacle.rampAngleDeg * Math.PI) / 180
    const cos = Math.abs(Math.cos(angle))
    const sin = Math.abs(Math.sin(angle))
    return spawnRect(
      spec.x,
      spec.y,
      spec.width * cos + spec.height * sin,
      spec.width * sin + spec.height * cos,
    )
  }
  return spawnRect(spec.x, spec.y, spec.width, spec.height)
}

function chapterMix(meters: number): Record<string, number> {
  const chapter = chapterAt(meters)
  const table = TUNING.spawn.chapterMix as Record<number, Record<string, number>>
  const current = table[chapter.id] ?? table[1] ?? {}
  const previous = chapter.id > 1 ? table[chapter.id - 1] : undefined
  const blend = TUNING.chapter.blendMeters

  // Introdução suave: nos primeiros metros do capítulo, os pesos do capítulo
  // anterior ainda pesam. É a mesma janela da transição visual.
  if (!previous || !Number.isFinite(chapter.start) || meters >= chapter.start + blend) {
    return current
  }
  const t = smoothstep(chapter.start, chapter.start + blend, meters)
  const out: Record<string, number> = { ...current }
  for (const key of new Set([...Object.keys(current), ...Object.keys(previous)])) {
    out[key] = (previous[key] ?? 0) * (1 - t) + (current[key] ?? 0) * t
  }
  return out
}

/** Pesos do mix no ponto; exportado para testes e tuning. */
export function obstacleMixAt(meters: number): Record<ObstacleKind, number> {
  const mix = chapterMix(meters)
  const out = {} as Record<ObstacleKind, number>
  for (const kind of KIND_ORDER) out[kind] = Math.max(0, mix[kind] ?? 0)
  return out
}

/**
 * Spawner procedural por altitude e capítulo (a pergunta do GDD: densidade por
 * metro, não por tempo — o placar é metros). Determinístico para teste/replay.
 */
export class ObstacleSpawner {
  private rng: () => number
  private nextAt: number

  constructor(seed = 0x1f2e3d4c) {
    this.rng = mulberry32(seed)
    this.nextAt = TUNING.spawn.firstAtMeters
  }

  reset(seed = 0x1f2e3d4c): void {
    this.rng = mulberry32(seed)
    this.nextAt = TUNING.spawn.firstAtMeters
  }

  /**
   * `occupied` são os rects vivos (e os já aceitos pelo chamador no frame).
   * Cada lote também evita sobrepor a si mesmo; specs sem lugar são pulados.
   */
  update(input: SpawnInput, occupied: readonly SpawnRect[] = []): ObstacleSpawn[] {
    const out: ObstacleSpawn[] = []
    const local = [...occupied]
    let guard = 0
    while (input.meters >= this.nextAt && guard < TUNING.spawn.maxPerUpdate) {
      const spec = this.make(input, local)
      if (spec) {
        out.push(spec)
        local.push(obstacleRect(spec))
      }
      this.nextAt += this.step(input.meters)
      guard += 1
    }
    return out
  }

  /** Passo do capítulo, com gradiente suave até o próximo (80 → 35 m). */
  private step(meters: number): number {
    return obstacleStepAt(meters)
  }

  /** Pesos do capítulo corrente; um kind fora da tabela tem peso 0. */
  private pickKind(meters: number): ObstacleKind {
    const mix = obstacleMixAt(meters)
    const weights = KIND_ORDER.map((kind) => mix[kind] ?? 0)
    const total = weights.reduce((sum, weight) => sum + weight, 0)
    if (total <= 0) return 'barrier'

    let roll = this.rng() * total
    for (let i = 0; i < KIND_ORDER.length; i += 1) {
      roll -= weights[i] ?? 0
      if (roll <= 0) return KIND_ORDER[i] ?? 'barrier'
    }
    return 'barrier'
  }

  private make(input: SpawnInput, occupied: readonly SpawnRect[]): ObstacleSpawn | null {
    let kind = this.pickKind(input.meters)
    // Id 1-based do capítulo (C1=1) para as regras de variante.
    const chapter = chapterIndexAt(input.meters) + 1
    const chance = TUNING.spawn.variantChance
    const variant = this.pickVariant(kind, chapter, chance)
    if (kind === 'ramp' && variant === 'double') kind = 'rampDouble'

    const base = BASE_DIMENSIONS[kind]
    let width = base.width
    let height = base.height
    let breakSpeed: number | undefined
    let bonusCoins: number | undefined
    let flockSize: number | undefined
    let moveAmplitude: number | undefined
    let moveSpeed: number | undefined
    let forceX: number | undefined

    if (kind === 'barrier') {
      const count = variant ? Number(variant) : 4
      width = Math.max(2, Math.min(5, count || 4)) * TUNING.obstacle.barrierUnitWidth
    } else if (kind === 'breakable') {
      if (variant === 'reinforced') {
        breakSpeed = TUNING.obstacle.reinforcedBreakSpeed
        bonusCoins = TUNING.obstacle.reinforcedCoins
      } else if (variant === 'vault') {
        breakSpeed = TUNING.obstacle.vaultBreakSpeed
        bonusCoins = TUNING.obstacle.vaultCoins
      }
    } else if (kind === 'bird') {
      flockSize = variant === 'large' ? TUNING.obstacle.flockLargeSize : TUNING.obstacle.flockSize
    } else if (kind === 'bumper') {
      if (variant === 'move') {
        moveAmplitude = TUNING.obstacle.bumperMoveAmplitude
        moveSpeed = TUNING.obstacle.bumperMoveSpeed
      }
    } else if (kind === 'wind') {
      forceX = (this.rng() < 0.5 ? -1 : 1) * TUNING.obstacle.windForce
    }

    const variation = this.rng()
    const direction: 1 | -1 = this.rng() < 0.5 ? -1 : 1

    if (kind === 'bird') {
      const band = TUNING.spawn
      const x = direction === 1 ? -width : TUNING.world.width + width
      const tentative: ObstacleSpawn = {
        kind,
        x,
        y: 0,
        width,
        height,
        direction,
        variation,
        variant,
        flockSize,
      }
      const yFor = (): number =>
        input.cameraTop + band.birdBandTop + this.rng() * band.birdBandHeight
      const rectFor = (y: number): SpawnRect =>
        obstacleRect({ ...tentative, y })

      const gap = TUNING.spawn.overlapGap
      let y = yFor()
      if (!isFree(rectFor(y), occupied, gap)) {
        y = Number.NaN
        for (let attempt = 0; attempt < band.placementAttempts; attempt += 1) {
          const candidate = yFor()
          if (isFree(rectFor(candidate), occupied, gap)) {
            y = candidate
            break
          }
        }
      }
      if (!Number.isFinite(y)) return null

      return { ...tentative, y }
    }

    const margin = TUNING.world.wallWidth + TUNING.spawn.edgeMargin
    const minX = margin + width / 2
    const maxX = TUNING.world.width - margin - width / 2
    let x = minX + this.rng() * Math.max(0, maxX - minX)

    for (let attempt = 0; attempt < 3; attempt += 1) {
      if (Math.abs(x - input.ballX) >= TUNING.spawn.safeXGap) break
      x = minX + this.rng() * Math.max(0, maxX - minX)
    }

    const y = input.cameraTop - TUNING.spawn.aboveTop - this.rng() * TUNING.spawn.jitterY
    const tentative: ObstacleSpawn = {
      kind,
      x,
      y,
      width,
      height,
      direction,
      variation,
      variant,
      breakSpeed,
      bonusCoins,
      flockSize,
      moveAmplitude,
      moveSpeed,
      forceX,
    }
    const resolved = resolvePlacement({
      rect: obstacleRect(tentative),
      occupied,
      rng: this.rng,
      world: TUNING.world,
      gap: TUNING.spawn.overlapGap,
      attempts: TUNING.spawn.placementAttempts,
      levels: TUNING.spawn.placementLevels,
    })
    if (!resolved) return null

    return { ...tentative, x: resolved.cx, y: resolved.cy }
  }

  /** Variantes por capítulo; `chance` é a tabela de tuning. */
  private pickVariant(
    kind: ObstacleKind,
    chapter: number,
    chance: typeof TUNING.spawn.variantChance,
  ): string | undefined {
    if (kind === 'barrier' && chapter >= 2) {
      const roll = this.rng()
      if (roll < chance.barrierSmall) return this.rng() < 0.5 ? '2' : '3'
      if (roll < chance.barrierSmall + chance.barrierLarge) return '5'
      return undefined
    }
    if (kind === 'breakable' && chapter >= 2) {
      const roll = this.rng()
      if (roll < chance.reinforced) return 'reinforced'
      if (chapter >= 3 && roll < chance.reinforced + chance.vault) return 'vault'
      return undefined
    }
    if (kind === 'bird' && chapter >= 3) {
      const roll = this.rng()
      if (roll < chance.flockLarge) return 'large'
      if (chapter >= 4 && roll < chance.flockLarge + chance.dive) return 'dive'
      return undefined
    }
    if (kind === 'bumper' && chapter >= 4 && this.rng() < chance.bumperMove) return 'move'
    if (kind === 'ramp' && chapter >= 4 && this.rng() < chance.rampDouble) return 'double'
    return undefined
  }

}
