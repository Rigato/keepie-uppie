import { describe, expect, it } from 'vitest'
import { obstacleStepAt } from '../src/core/chapters'
import { obstacleMixAt, ObstacleSpawner } from '../src/core/spawner'
import { TUNING } from '../src/game/tuning'
import type { ObstacleSpawn } from '../src/game/contracts'

function run(spawner: ObstacleSpawner, upToMeters: number, ballX = 270): ObstacleSpawn[] {
  const out: ObstacleSpawn[] = []
  for (let meters = 0; meters <= upToMeters; meters += 4) {
    out.push(
      ...spawner.update({
        cameraTop: -meters * TUNING.physics.pxPerMeter,
        meters,
        ballX,
      }),
    )
  }
  return out
}

describe('ObstacleSpawner', () => {
  it('é determinístico com a mesma seed', () => {
    const a = run(new ObstacleSpawner(1234), 600)
    const b = run(new ObstacleSpawner(1234), 600)
    expect(a).toEqual(b)
    expect(a.length).toBeGreaterThan(0)
  })

  it('muda com seeds diferentes', () => {
    const a = run(new ObstacleSpawner(1), 600)
    const b = run(new ObstacleSpawner(2), 600)
    expect(a).not.toEqual(b)
  })

  it('não spawna antes do primeiro marco', () => {
    const spawner = new ObstacleSpawner(7)
    expect(spawner.update({ cameraTop: -100, meters: TUNING.spawn.firstAtMeters - 1, ballX: 270 })).toEqual([])
    expect(
      spawner.update({ cameraTop: -600, meters: TUNING.spawn.firstAtMeters + 1, ballX: 270 }).length,
    ).toBe(1)
  })

  it('aumenta a densidade com a altitude', () => {
    const curto = run(new ObstacleSpawner(99), 300).length
    const longo = run(new ObstacleSpawner(99), 1200).length
    expect(longo).toBeGreaterThan(curto * 3)
  })

  it('coloca barras dentro da tela e majoritariamente fora do corredor da bola', () => {
    const specs = run(new ObstacleSpawner(55), 800, 270).filter((spec) => spec.kind !== 'bird')
    expect(specs.length).toBeGreaterThan(0)

    const safe = specs.filter((spec) => Math.abs(spec.x - 270) >= TUNING.spawn.safeXGap)
    expect(safe.length / specs.length).toBeGreaterThan(0.75)

    for (const spec of specs) {
      expect(spec.x - spec.width / 2).toBeGreaterThanOrEqual(TUNING.world.wallWidth)
      expect(spec.x + spec.width / 2).toBeLessThanOrEqual(
        TUNING.world.width - TUNING.world.wallWidth,
      )
    }
  })

  it('barras nascem acima do topo da câmera', () => {
    const spawner = new ObstacleSpawner(5)
    for (let meters = TUNING.spawn.firstAtMeters; meters <= 500; meters += 4) {
      const cameraTop = -meters * TUNING.physics.pxPerMeter
      for (const spec of spawner.update({ cameraTop, meters, ballX: 270 })) {
        if (spec.kind === 'bird') continue
        expect(spec.y).toBeLessThan(cameraTop)
      }
    }
  })

  it('bando nasce fora da tela, dentro da faixa do topo', () => {
    const birds = run(new ObstacleSpawner(77), 900).filter((spec) => spec.kind === 'bird')
    for (const bird of birds) {
      const fora = bird.x + bird.width / 2 < 0 || bird.x - bird.width / 2 > TUNING.world.width
      expect(fora).toBe(true)
    }
  })

  it('não usa Bumper nem Ramp antes de 1600 m (C3 SKY)', () => {
    const early = run(new ObstacleSpawner(101), 1599)
    expect(early.some((spec) => spec.kind === 'bumper')).toBe(false)
    expect(early.some((spec) => spec.kind === 'ramp')).toBe(false)
  })

  it('introduz Bumper e Ramp depois de 1600 m', () => {
    let both = false
    for (let seed = 1; seed < 120 && !both; seed += 1) {
      const kinds = new Set(run(new ObstacleSpawner(seed), 2400).map((spec) => spec.kind))
      both = kinds.has('bumper') && kinds.has('ramp')
    }
    expect(both).toBe(true)
  })

  it('respeita o teto de eventos por atualização', () => {
    const spawner = new ObstacleSpawner(3)
    const specs = spawner.update({ cameraTop: -10_000, meters: 10_000, ballX: 270 })
    expect(specs.length).toBeLessThanOrEqual(TUNING.spawn.maxPerUpdate)
  })

  it('o ObstacleKind não inclui mais o hard', () => {
    for (let seed = 1; seed < 12; seed += 1) {
      for (const spec of run(new ObstacleSpawner(seed), 2400)) {
        expect(spec.kind).not.toBe('hard')
      }
    }
  })

  it('o passo por capítulo é contínuo e cresce de 80 para 35 m nos novos marcos', () => {
    expect(obstacleStepAt(0)).toBeCloseTo(80, 5)
    expect(obstacleStepAt(800)).toBeCloseTo(72, 5)
    expect(obstacleStepAt(1600)).toBeCloseTo(62, 5)
    expect(obstacleStepAt(2400)).toBeCloseTo(48, 5)
    expect(obstacleStepAt(3500)).toBeCloseTo(35, 5)
    expect(obstacleStepAt(5000)).toBeCloseTo(35, 5)
    // Sem degrau: a diferença em 1 m é pequena mesmo cruzando uma fronteira.
    expect(Math.abs(obstacleStepAt(799) - obstacleStepAt(801))).toBeLessThan(0.2)
    expect(Math.abs(obstacleStepAt(1599) - obstacleStepAt(1601))).toBeLessThan(0.2)
    expect(Math.abs(obstacleStepAt(2399) - obstacleStepAt(2401))).toBeLessThan(0.2)
  })

  it('libera as variantes no capítulo certo (C2/C3/C4)', () => {
    const c2 = new Set<string>()
    const high = new Set<string>()
    for (let seed = 1; seed < 80; seed += 1) {
      for (const spec of run(new ObstacleSpawner(seed), 1600)) {
        if (spec.kind === 'barrier' && spec.variant) c2.add(`b${spec.variant}`)
        if (spec.kind === 'breakable' && spec.variant === 'reinforced') c2.add('reinforced')
      }
      for (const spec of run(new ObstacleSpawner(seed), 3800)) {
        if (spec.kind === 'bird' && spec.variant === 'dive') high.add('dive')
        if (spec.kind === 'bumper' && spec.variant === 'move') high.add('bumperMove')
        if (spec.kind === 'rampDouble') high.add('rampDouble')
        if (spec.kind === 'wind') high.add('wind')
        if (spec.kind === 'cloud') high.add('cloud')
        if (spec.kind === 'shutter') high.add('shutter')
        if (spec.kind === 'well') high.add('well')
      }
    }
    expect(c2.has('b2') || c2.has('b3') || c2.has('b5')).toBe(true)
    expect(c2.has('reinforced')).toBe(true)
    for (const kind of ['dive', 'bumperMove', 'rampDouble', 'wind', 'cloud', 'shutter', 'well']) {
      expect(high.has(kind), kind).toBe(true)
    }
  })

  it('Bumper e Ramp entram suavemente a partir do C3 (1600 m), sem salto', () => {
    expect(obstacleMixAt(800).bumper).toBe(0)
    expect(obstacleMixAt(1599).bumper).toBe(0)
    expect(obstacleMixAt(1600).bumper).toBe(0)
    expect(obstacleMixAt(1630).bumper).toBeGreaterThan(0)
    expect(obstacleMixAt(1660).bumper).toBeCloseTo(12, 5)
    expect(obstacleMixAt(1660).ramp).toBeCloseTo(8, 5)
    expect(Math.abs(obstacleMixAt(1659).bumper - obstacleMixAt(1661).bumper)).toBeLessThan(0.3)
  })
})
