import { describe, expect, it } from 'vitest'
import { isCoinTrailActive, nextCoinTrailSpawn } from '../src/core/coin-trail'
import { TUNING } from '../src/game/tuning'

const P = TUNING.powerup
const C = TUNING.collect
const W = TUNING.world

const neverSpecial = () => 0.99
const alwaysSpecial = () => 0
const rngSequence = (...values: number[]) => {
  let index = 0
  return () => values[Math.min(index++, values.length - 1)] ?? 0
}

function baseInput(overrides: Record<string, unknown> = {}) {
  return {
    x: 270,
    y: 500,
    vx: 0,
    vy: -600,
    now: 1000,
    lastSpawnAt: 1000 - P.coinTrailIntervalMs,
    rng: neverSpecial,
    ...overrides,
  }
}

describe('isCoinTrailActive', () => {
  it('ativo apenas antes de endsAt e ignora tempos inválidos', () => {
    expect(isCoinTrailActive(2000, 1000)).toBe(true)
    expect(isCoinTrailActive(1000, 1000)).toBe(false)
    expect(isCoinTrailActive(900, 1000)).toBe(false)
    expect(isCoinTrailActive(Number.NaN, 1000)).toBe(false)
    expect(isCoinTrailActive(2000, Number.POSITIVE_INFINITY)).toBe(false)
    expect(isCoinTrailActive(Number.POSITIVE_INFINITY, 0)).toBe(false)
  })
})

describe('nextCoinTrailSpawn', () => {
  it('spawna à frente na direção da velocidade e devolve o novo lastSpawnAt', () => {
    const result = nextCoinTrailSpawn(baseInput({ vx: 0, vy: -600 }))
    expect(result.spawned).toBe(true)
    if (!result.spawned) return
    expect(result.y).toBeCloseTo(500 - P.coinTrailAheadOffset, 5)
    expect(result.x).toBeCloseTo(270, 5)
    expect(result.special).toBe(false)
    expect(result.radius).toBe(C.coinRadius)
    expect(result.lastSpawnAt).toBe(1000)
  })

  it('segue a direção normalizada (diagonal)', () => {
    const result = nextCoinTrailSpawn(baseInput({ vx: 300, vy: -400 }))
    expect(result.spawned).toBe(true)
    if (!result.spawned) return
    const inv = 1 / Math.hypot(300, 400)
    expect(result.x).toBeCloseTo(270 + 300 * inv * P.coinTrailAheadOffset, 5)
    expect(result.y).toBeCloseTo(500 - 400 * inv * P.coinTrailAheadOffset, 5)
  })

  it('respeita o intervalo: não spawna antes e spawna exatamente no limite', () => {
    const early = nextCoinTrailSpawn(
      baseInput({ now: 1000 + P.coinTrailIntervalMs - 1, lastSpawnAt: 1000 }),
    )
    expect(early.spawned).toBe(false)
    expect(early.lastSpawnAt).toBe(1000)

    const onEdge = nextCoinTrailSpawn(
      baseInput({ now: 1000 + P.coinTrailIntervalMs, lastSpawnAt: 1000 }),
    )
    expect(onEdge.spawned).toBe(true)
    expect(onEdge.lastSpawnAt).toBe(1000 + P.coinTrailIntervalMs)
  })

  it('não spawna com a bola parada ou abaixo da velocidade mínima', () => {
    const stopped = nextCoinTrailSpawn(baseInput({ vx: 0, vy: 0 }))
    expect(stopped.spawned).toBe(false)
    expect(stopped.lastSpawnAt).toBe(1000 - P.coinTrailIntervalMs)

    const slowSpeed = P.coinTrailMinSpeed - 0.001
    const slow = nextCoinTrailSpawn(baseInput({ vx: slowSpeed, vy: 0 }))
    expect(slow.spawned).toBe(false)

    const atMin = nextCoinTrailSpawn(baseInput({ vx: P.coinTrailMinSpeed, vy: 0 }))
    expect(atMin.spawned).toBe(true)
  })

  it('não spawna com now inválido ou retrocedido', () => {
    expect(nextCoinTrailSpawn(baseInput({ now: Number.NaN })).spawned).toBe(false)
    const backward = nextCoinTrailSpawn(
      baseInput({ now: 999, lastSpawnAt: 1000 - P.coinTrailIntervalMs }),
    )
    expect(backward.spawned).toBe(false)
  })

  it('com minSpeed 0 e bola parada usa direção para cima como fallback', () => {
    const result = nextCoinTrailSpawn(baseInput({ vx: 0, vy: 0, minSpeed: 0 }))
    expect(result.spawned).toBe(true)
    if (!result.spawned) return
    expect(result.x).toBeCloseTo(270, 5)
    expect(result.y).toBeCloseTo(500 - P.coinTrailAheadOffset, 5)
  })

  it('clampa o X dentro das paredes usando o raio da moeda', () => {
    const left = nextCoinTrailSpawn(baseInput({ x: 20, y: 500, vx: -600, vy: 0 }))
    expect(left.spawned).toBe(true)
    if (!left.spawned) return
    expect(left.x).toBe(W.wallWidth + C.coinRadius)

    const right = nextCoinTrailSpawn(baseInput({ x: 520, y: 500, vx: 600, vy: 0 }))
    expect(right.spawned).toBe(true)
    if (!right.spawned) return
    expect(right.x).toBe(W.width - W.wallWidth - C.coinRadius)
  })

  it('clampa X com o raio maior quando a moeda é especial', () => {
    const right = nextCoinTrailSpawn(
      baseInput({ x: 520, y: 500, vx: 600, vy: 0, rng: alwaysSpecial }),
    )
    expect(right.spawned).toBe(true)
    if (!right.spawned) return
    expect(right.special).toBe(true)
    expect(right.radius).toBe(C.coinSpecialRadius)
    expect(right.x).toBe(W.width - W.wallWidth - C.coinSpecialRadius)
  })

  it('clampa o Y entre topo e base jogáveis (com margem do raio)', () => {
    const top = nextCoinTrailSpawn(
      baseInput({ y: 230, vx: 0, vy: -600, topY: 200, bottomY: 1080 }),
    )
    expect(top.spawned).toBe(true)
    if (!top.spawned) return
    expect(top.y).toBe(200 + C.coinRadius)

    const bottom = nextCoinTrailSpawn(
      baseInput({ y: 1020, vx: 0, vy: 600, topY: 200, bottomY: 1080 }),
    )
    expect(bottom.spawned).toBe(true)
    if (!bottom.spawned) return
    expect(bottom.y).toBe(1080 - C.coinRadius)
  })

  it('chance especial é determinística pelo rng e consome exatamente uma chamada por spawn', () => {
    let calls = 0
    const counting = () => {
      calls += 1
      return 0.5
    }
    const notSpawn = nextCoinTrailSpawn(baseInput({ rng: counting }))
    expect(notSpawn.spawned).toBe(true)
    expect(calls).toBe(1)
    if (notSpawn.spawned) expect(notSpawn.special).toBe(false)

    calls = 0
    const skipped = nextCoinTrailSpawn(
      baseInput({ now: 1001, lastSpawnAt: 1000, rng: counting }),
    )
    expect(skipped.spawned).toBe(false)
    expect(calls).toBe(0)

    const belowThreshold = P.coinTrailSpecialChance - 0.001
    const aboveThreshold = P.coinTrailSpecialChance + 0.001
    const specialRun = nextCoinTrailSpawn(
      baseInput({ rng: rngSequence(belowThreshold) }),
    )
    const normalRun = nextCoinTrailSpawn(baseInput({ rng: rngSequence(aboveThreshold) }))
    expect(specialRun.spawned && specialRun.special).toBe(true)
    expect(normalRun.spawned && normalRun.special).toBe(false)

    // Chance 0 nunca é especial; chance 1 sempre é.
    const never = nextCoinTrailSpawn(baseInput({ rng: () => 0, specialChance: 0 }))
    const always = nextCoinTrailSpawn(baseInput({ rng: () => 0.999, specialChance: 1 }))
    expect(never.spawned && never.special).toBe(false)
    expect(always.spawned && always.special).toBe(true)
  })

  it('lastSpawnAt -Infinity (nunca spawnou) libera o primeiro spawn', () => {
    const result = nextCoinTrailSpawn(
      baseInput({ now: 50, lastSpawnAt: Number.NEGATIVE_INFINITY, vy: -400 }),
    )
    expect(result.spawned).toBe(true)
    expect(result.lastSpawnAt).toBe(50)
  })
})
