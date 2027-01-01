import { describe, expect, it } from 'vitest'
import { interactiveStepAt } from '../src/core/chapters'
import { buildCoinOffsets, type CoinPatternId } from '../src/core/coin-patterns'
import { sampleAnchors } from '../src/core/math'
import { InteractiveSpawner, interactiveRect } from '../src/core/interactive-spawner'
import { overlaps } from '../src/core/spawn-layout'
import { TUNING } from '../src/game/tuning'
import type { InteractiveKind, InteractiveSpawn } from '../src/game/contracts'

function run(spawner: InteractiveSpawner, upToMeters: number): InteractiveSpawn[] {
  const out: InteractiveSpawn[] = []
  for (let meters = 0; meters <= upToMeters; meters += 4) {
    out.push(
      ...spawner.update({
        cameraTop: -meters * TUNING.physics.pxPerMeter,
        meters,
      }),
    )
  }
  return out
}

interface Tracked {
  spec: InteractiveSpawn
  meters: number
  cameraTop: number
}

function runTracked(spawner: InteractiveSpawner, upToMeters: number): Tracked[] {
  const out: Tracked[] = []
  for (let meters = 0; meters <= upToMeters; meters += 4) {
    const cameraTop = -meters * TUNING.physics.pxPerMeter
    for (const spec of spawner.update({ cameraTop, meters })) {
      out.push({ spec, meters, cameraTop })
    }
  }
  return out
}

const PATTERN_IDS: readonly CoinPatternId[] = [
  'trail',
  'row',
  'square',
  'diamond',
  'star',
  'zigzag',
]

/** Forma normalizada (translada o mínimo para a origem), ignorando a posição. */
function shapeOf(points: readonly { x: number; y: number }[]): string[] {
  const minX = Math.min(...points.map((p) => p.x))
  const minY = Math.min(...points.map((p) => p.y))
  return points
    .map((p) => `${(p.x - minX).toFixed(3)}|${(p.y - minY).toFixed(3)}`)
    .sort()
}

/** Offsets são +y para cima; no mundo, y cresce para baixo. */
const PATTERN_SHAPES = new Map(
  PATTERN_IDS.map((id) => [
    id,
    shapeOf(
      buildCoinOffsets(
        id,
        TUNING.interactive.coinSpacing,
        TUNING.interactive.coinArc,
      ).map((offset) => ({ x: offset.x, y: -offset.y })),
    ),
  ]),
)

function bySet(entries: readonly Tracked[]): Map<number, Tracked[]> {
  const sets = new Map<number, Tracked[]>()
  for (const entry of entries) {
    if (entry.spec.kind !== 'coin' || entry.spec.setId === undefined) continue
    const list = sets.get(entry.spec.setId) ?? []
    list.push(entry)
    sets.set(entry.spec.setId, list)
  }
  return sets
}

describe('InteractiveSpawner', () => {
  it('é determinístico com a mesma seed', () => {
    const a = run(new InteractiveSpawner(7), 500)
    const b = run(new InteractiveSpawner(7), 500)
    expect(a).toEqual(b)
    expect(a.length).toBeGreaterThan(0)
  })

  it('começa depois do primeiro marco', () => {
    const spawner = new InteractiveSpawner(3)
    expect(spawner.update({ cameraTop: -100, meters: TUNING.interactive.firstAtMeters - 1 })).toEqual(
      [],
    )
    expect(
      spawner.update({ cameraTop: -500, meters: TUNING.interactive.firstAtMeters + 1 }).length,
    ).toBeGreaterThan(0)
  })

  it('cada conjunto é um dos seis padrões, sem deformação', () => {
    const seen = new Set<CoinPatternId>()
    for (const seed of [1, 2, 3, 4, 5, 6, 7, 8]) {
      for (const [setId, list] of bySet(runTracked(new InteractiveSpawner(seed), 1400))) {
        expect(setId).toBeGreaterThan(0)
        const shape = shapeOf(list.map((entry) => entry.spec))
        const match = PATTERN_IDS.find((id) =>
          JSON.stringify(PATTERN_SHAPES.get(id)) === JSON.stringify(shape),
        )
        expect(match, `conjunto ${setId} (seed ${seed}) não bate com nenhum padrão`).toBeDefined()
        if (match) seen.add(match)
      }
    }
    for (const id of PATTERN_IDS) expect(seen.has(id), `padrão ${id} nunca apareceu`).toBe(true)
  })

  it('moeda especial só nasce a partir de 400 m, uma por conjunto', () => {
    let below = 0
    let above = 0
    for (const seed of [1, 2, 3, 17, 1234]) {
      for (const list of bySet(runTracked(new InteractiveSpawner(seed), 3000)).values()) {
        const meters = list[0]!.meters
        const specials = list.filter((entry) => entry.spec.special === true)
        if (meters < TUNING.collect.coinSpecialMinMeters) {
          expect(specials).toHaveLength(0)
          below += 1
        } else {
          expect(specials).toHaveLength(1)
          above += 1
        }
      }
    }
    expect(below).toBeGreaterThan(0)
    expect(above).toBeGreaterThan(0)
  })

  it('conjuntos inteiros e especial ficam acima do topo e dentro das paredes', () => {
    for (const seed of [5, 21, 77]) {
      for (const entry of runTracked(new InteractiveSpawner(seed), 1800)) {
        expect(entry.spec.y).toBeLessThan(entry.cameraTop)
        expect(entry.spec.x).toBeGreaterThan(TUNING.world.wallWidth)
        expect(entry.spec.x).toBeLessThan(TUNING.world.width - TUNING.world.wallWidth)

        if (entry.spec.special === true) {
          const rect = interactiveRect(entry.spec)
          expect(rect.width).toBe(36)
          expect(rect.height).toBe(36)
        }
      }
    }
  })

  it('moedas do mesmo conjunto não se sobrepõem', () => {
    const gap = TUNING.spawn.overlapGap
    for (const seed of [1, 2, 3, 17, 1234]) {
      for (const list of bySet(runTracked(new InteractiveSpawner(seed), 1600)).values()) {
        const rects = list.map((entry) => interactiveRect(entry.spec))
        for (let i = 0; i < rects.length; i += 1) {
          for (let j = i + 1; j < rects.length; j += 1) {
            expect(overlaps(rects[i]!, rects[j]!, gap)).toBe(false)
          }
        }
      }
    }
  })

  it('todo interativo nasce acima do topo da câmera', () => {
    const spawner = new InteractiveSpawner(21)
    for (let meters = TUNING.interactive.firstAtMeters; meters <= 400; meters += 4) {
      const cameraTop = -meters * TUNING.physics.pxPerMeter
      for (const spec of spawner.update({ cameraTop, meters })) {
        expect(spec.y).toBeLessThan(cameraTop)
      }
    }
  })

  it('mantém os itens dentro da área jogável', () => {
    for (const spec of run(new InteractiveSpawner(31), 700)) {
      expect(spec.x).toBeGreaterThan(TUNING.world.wallWidth)
      expect(spec.x).toBeLessThan(TUNING.world.width - TUNING.world.wallWidth)
    }
  })

  it('aumenta a densidade com a altitude', () => {
    const curto = run(new InteractiveSpawner(41), 200).length
    const longo = run(new InteractiveSpawner(41), 900).length
    expect(longo).toBeGreaterThan(curto * 3)
  })

  it('nunca sorteia argola: ring saiu do KIND_ORDER', () => {
    for (const seed of [1, 2, 3, 17, 63, 1234]) {
      for (const spec of run(new InteractiveSpawner(seed), 3000)) {
        expect(spec.kind).not.toBe('ring')
      }
    }
  })

  it('respeita o MIN_METERS de cada powerup', () => {
    const limits: Partial<Record<InteractiveKind, number>> = {
      pickupAimed: 300,
      pickupFeather: 500,
      pickupBounceFloor: 600,
      pickupSweet: 700,
      pickupCoinTrail: 800,
      pickupWreckingBall: 900,
      pickupAdrenaline: 1000,
      pickupGiantBall: 1100,
    }
    for (const seed of [1, 2, 3, 17, 63, 64, 1234]) {
      for (const entry of runTracked(new InteractiveSpawner(seed), 2500)) {
        const min = limits[entry.spec.kind]
        if (min !== undefined) expect(entry.meters).toBeGreaterThanOrEqual(min)
      }
    }
  })

  it('introduz os 8 pickups de powerup nas altitudes certas', () => {
    const seen = new Set<InteractiveKind>()
    const expected: readonly InteractiveKind[] = [
      'pickupAimed',
      'pickupFeather',
      'pickupBounceFloor',
      'pickupSweet',
      'pickupCoinTrail',
      'pickupWreckingBall',
      'pickupAdrenaline',
      'pickupGiantBall',
    ]
    for (let seed = 1; seed < 240 && expected.some((kind) => !seen.has(kind)); seed += 1) {
      for (const spec of run(new InteractiveSpawner(seed), 2400)) seen.add(spec.kind)
    }
    for (const kind of expected) expect(seen.has(kind), `${kind} nunca apareceu`).toBe(true)
  })

  it('pickups novos têm a mesma caixa de layout dos pickups existentes', () => {
    for (const kind of [
      'pickupCoinTrail',
      'pickupWreckingBall',
      'pickupAdrenaline',
      'pickupGiantBall',
    ] as const) {
      const rect = interactiveRect({ kind, x: 0, y: 0, variation: 0 })
      expect(rect.width).toBe(TUNING.collect.pickupRadius * 2)
      expect(rect.height).toBe(TUNING.collect.pickupRadius * 2)
    }
  })

  it('mola diagonal aparece a partir de 250 m com vetor de lançamento coerente', () => {
    let diagonals = 0
    let below = 0
    for (const seed of [1, 2, 3, 17, 63, 1234]) {
      for (const entry of runTracked(new InteractiveSpawner(seed), 2000)) {
        if (entry.spec.kind !== 'spring') continue

        // Mesmo inclinada, a hitbox continua retangular e axis-aligned.
        const rect = interactiveRect(entry.spec)
        expect(rect.width).toBe(TUNING.collect.springWidth)
        expect(rect.height).toBe(TUNING.collect.springHeight)

        if (entry.meters < 250) {
          expect(entry.spec.variant).not.toBe('diagonal')
          expect(entry.spec.launchX).toBeUndefined()
          below += 1
          continue
        }
        if (entry.spec.variant !== 'diagonal') {
          expect(entry.spec.launchX).toBeUndefined()
          continue
        }

        diagonals += 1
        expect(entry.meters).toBeGreaterThanOrEqual(250)
        const launchX = entry.spec.launchX ?? 0
        const launchY = entry.spec.launchY ?? 0
        expect(Math.abs(launchX)).toBe(TUNING.collect.springDiagonalSpeedX)
        expect([-1, 1]).toContain(Math.sign(launchX))
        expect(launchY).toBe(-TUNING.collect.springDiagonalSpeedY)
      }
    }
    expect(below).toBeGreaterThan(0)
    expect(diagonals).toBeGreaterThan(0)
  })

  it('mantém os pesos determinísticos na ordem spring/magnet/aimed/bounceFloor/sweet/feather/coinTrail/wreckingBall/adrenaline/giantBall', () => {
    expect(TUNING.interactive.weights).toEqual([10, 8, 6, 5, 5, 4, 4, 3, 3, 2])
    expect(TUNING.interactive.weights).toHaveLength(10)
    expect(TUNING.interactive.weights.reduce((sum, weight) => sum + weight, 0)).toBe(50)
    const first = run(new InteractiveSpawner(2026), 2500).map((spec) => spec.kind)
    const second = run(new InteractiveSpawner(2026), 2500).map((spec) => spec.kind)
    expect(second).toEqual(first)
    const count = (kind: InteractiveKind): number => first.filter((value) => value === kind).length
    expect(count('coin')).toBeGreaterThan(count('pickupFeather'))
    expect(count('spring')).toBeGreaterThan(count('pickupFeather'))
    expect(count('pickupMagnet')).toBeGreaterThanOrEqual(count('pickupFeather'))
  })

  it('passo dos interativos segue a curva unificada de interactiveStepAt', () => {
    expect(interactiveStepAt(0)).toBeCloseTo(70, 5)
    // 100 m: smoothstep(100/800) = 0.04296875 → 70 - 8×0.04296875 = 69.65625.
    expect(interactiveStepAt(100)).toBeCloseTo(69.65625, 5)
    // 400 m: meio do C1 → 66 m.
    expect(interactiveStepAt(400)).toBeCloseTo(66, 5)
    expect(interactiveStepAt(800)).toBeCloseTo(62, 5)
    expect(interactiveStepAt(1600)).toBeCloseTo(54, 5)
    expect(interactiveStepAt(2400)).toBeCloseTo(44, 5)
    expect(interactiveStepAt(3500)).toBeCloseTo(36, 5)
    expect(interactiveStepAt(5000)).toBeCloseTo(34, 5)
    // Sem degrau nas fronteiras de capítulo.
    expect(Math.abs(interactiveStepAt(799) - interactiveStepAt(801))).toBeLessThan(0.1)
    expect(Math.abs(interactiveStepAt(1599) - interactiveStepAt(1601))).toBeLessThan(0.1)
    expect(Math.abs(interactiveStepAt(2399) - interactiveStepAt(2401))).toBeLessThan(0.1)
    expect(Math.abs(interactiveStepAt(3499) - interactiveStepAt(3501))).toBeLessThan(0.1)
  })

  it('o passo agendado pelo spawner coincide com interactiveStepAt', () => {
    for (const meters of [0, 100, 400, 800, 1200, 1600, 2400, 3500, 5000]) {
      const spawner = new InteractiveSpawner(9)
      const internals = spawner as unknown as { nextAt: number }
      internals.nextAt = meters
      spawner.update({
        cameraTop: -meters * TUNING.physics.pxPerMeter,
        meters,
      })
      expect(internals.nextAt - meters).toBeCloseTo(interactiveStepAt(meters), 8)
    }
  })

  it('a fatia de moedas cresce suavemente com a altitude', () => {
    const series = TUNING.interactive.coinWeightAnchors.map((a) => ({
      meters: a.meters,
      value: a.weight,
    }))
    expect(sampleAnchors(series, 0)).toBe(50)
    expect(sampleAnchors(series, 600)).toBe(55)
    expect(sampleAnchors(series, 1500)).toBe(60)
    expect(sampleAnchors(series, 2000)).toBe(60)
    expect(Math.abs(sampleAnchors(series, 599) - sampleAnchors(series, 601))).toBeLessThan(0.1)
  })
})
