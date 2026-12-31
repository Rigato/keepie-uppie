import { describe, expect, it } from 'vitest'
import {
  GoalSpawner,
  goalContactEnabled,
  isGoalCrossing,
  SCORE_FRAME_ALPHA,
  type GoalSpawn,
} from '../src/core/goal'
import { TUNING } from '../src/game/tuning'

interface Collected {
  meters: number
  spawn: GoalSpawn
}

function collect(spawner: GoalSpawner, upToMeters: number, ballX = 270): Collected[] {
  const out: Collected[] = []
  for (let meters = 0; meters <= upToMeters; meters += 1) {
    const spawn = spawner.update({
      cameraTop: -meters * TUNING.physics.pxPerMeter,
      meters,
      ballX,
    })
    if (spawn) out.push({ meters, spawn })
  }
  return out
}

describe('GoalSpawner', () => {
  it('é determinístico com a mesma seed', () => {
    const a = collect(new GoalSpawner(1234), 4000)
    const b = collect(new GoalSpawner(1234), 4000)
    expect(a).toEqual(b)
    expect(a.length).toBeGreaterThan(2)
  })

  it('reproduz a sequência depois de reset', () => {
    const spawner = new GoalSpawner(77)
    const first = collect(spawner, 2500)
    spawner.reset(77)
    const second = collect(spawner, 2500)
    expect(second).toEqual(first)
  })

  it('muda com seeds diferentes', () => {
    const a = collect(new GoalSpawner(1), 2500)
    const b = collect(new GoalSpawner(2), 2500)
    expect(a).not.toEqual(b)
  })

  it('só emite o primeiro gol a partir de firstAtMeters (300 m)', () => {
    expect(TUNING.goal.firstAtMeters).toBe(300)
    const spawner = new GoalSpawner(7)
    expect(
      spawner.update({
        cameraTop: -199 * TUNING.physics.pxPerMeter,
        meters: TUNING.goal.firstAtMeters - 1,
        ballX: 270,
      }),
    ).toBeNull()

    const first = spawner.update({
      cameraTop: -TUNING.goal.firstAtMeters * TUNING.physics.pxPerMeter,
      meters: TUNING.goal.firstAtMeters,
      ballX: 270,
    })
    expect(first).not.toBeNull()
  })

  it('mantém os intervalos entre gols dentro de minGap..maxGap', () => {
    const goals = collect(new GoalSpawner(55), 5000)
    expect(goals.length).toBeGreaterThanOrEqual(5)

    for (let i = 1; i < goals.length; i += 1) {
      const previous = goals[i - 1]
      const current = goals[i]
      if (!previous || !current) continue
      const gap = current.meters - previous.meters
      expect(gap).toBeGreaterThanOrEqual(TUNING.goal.minGapMeters)
      expect(gap).toBeLessThanOrEqual(TUNING.goal.maxGapMeters)
    }
  })

  it('respeita dimensões, paredes e margem lateral', () => {
    const goals = collect(new GoalSpawner(99), 3000)
    const expectedHeight = TUNING.goal.gapHeight + TUNING.goal.postThickness
    const minEdge = TUNING.world.wallWidth + 20

    for (const { spawn } of goals) {
      const gapWidth = spawn.gapWidth ?? TUNING.goal.gapWidth
      expect(spawn.width).toBe(gapWidth + 2 * TUNING.goal.postThickness)
      expect(spawn.height).toBe(expectedHeight)
      expect(spawn.x - spawn.width / 2).toBeGreaterThanOrEqual(minEdge)
      expect(spawn.x + spawn.width / 2).toBeLessThanOrEqual(TUNING.world.width - minEdge)
    }
  })

  it('só usa a variante estreita a partir de 500 m, com vão e bônus corretos', () => {
    let narrow = 0
    let normal = 0
    for (const seed of [7, 31, 55, 77, 99, 1234]) {
      for (const { meters, spawn } of collect(new GoalSpawner(seed), 4000)) {
        const isNarrow = spawn.variant === 'narrow'
        expect(spawn.gapWidth).toBe(
          isNarrow ? TUNING.goal.narrowGapWidth : TUNING.goal.gapWidth,
        )
        expect(spawn.bonusCoins).toBe(isNarrow ? TUNING.goal.narrowCoinBonus : 0)
        expect(spawn.width).toBe((spawn.gapWidth ?? 0) + 2 * TUNING.goal.postThickness)

        if (meters < 500) {
          expect(isNarrow).toBe(false)
        } else if (isNarrow) {
          narrow += 1
        } else {
          normal += 1
        }
      }
    }
    expect(narrow).toBeGreaterThan(0)
    expect(normal).toBeGreaterThan(0)
  })

  it('nasce acima do topo da câmera, com jitter limitado', () => {
    const goals = collect(new GoalSpawner(31), 2000)
    for (const { meters, spawn } of goals) {
      const cameraTop = -meters * TUNING.physics.pxPerMeter
      const above = cameraTop - spawn.y
      expect(above).toBeGreaterThanOrEqual(TUNING.goal.aboveTop)
      expect(above).toBeLessThanOrEqual(TUNING.goal.aboveTop + 60)
    }
  })

  it('não despeja vários gols quando a altitude salta de uma vez', () => {
    const spawner = new GoalSpawner(9)
    const input = {
      cameraTop: -10_000 * TUNING.physics.pxPerMeter,
      meters: 10_000,
      ballX: 270,
    }
    expect(spawner.update(input)).not.toBeNull()
    expect(spawner.update(input)).toBeNull()
  })
})

describe('isGoalCrossing', () => {
  const gapLeft = 100
  const gapRight = 280
  const scoreY = 500

  it('conta a subida pelo meio do vão', () => {
    expect(isGoalCrossing(520, 480, 190, gapLeft, gapRight, scoreY)).toBe(true)
    expect(isGoalCrossing(500, 499, 100 + 2, gapLeft, gapRight, scoreY)).toBe(true)
    expect(isGoalCrossing(500, 499, 280 - 2, gapLeft, gapRight, scoreY)).toBe(true)
  })

  it('não conta a descida', () => {
    expect(isGoalCrossing(480, 520, 190, gapLeft, gapRight, scoreY)).toBe(false)
  })

  it('não conta fora do vão', () => {
    expect(isGoalCrossing(520, 480, 90, gapLeft, gapRight, scoreY)).toBe(false)
    expect(isGoalCrossing(520, 480, 290, gapLeft, gapRight, scoreY)).toBe(false)
    // A folga de 2 u não pode invadir a espessura do poste.
    expect(isGoalCrossing(520, 480, 101, gapLeft, gapRight, scoreY)).toBe(false)
    expect(isGoalCrossing(520, 480, 279, gapLeft, gapRight, scoreY)).toBe(false)
  })

  it('não conta sem cruzar a linha de pontuação', () => {
    expect(isGoalCrossing(600, 580, 190, gapLeft, gapRight, scoreY)).toBe(false)
    expect(isGoalCrossing(480, 470, 190, gapLeft, gapRight, scoreY)).toBe(false)
    expect(isGoalCrossing(500, 500, 190, gapLeft, gapRight, scoreY)).toBe(false)
  })

  it('precisa de uma subida completa na chamada', () => {
    // A bola já acima da linha e continuando acima não cruza de novo.
    expect(isGoalCrossing(470, 450, 190, gapLeft, gapRight, scoreY)).toBe(false)
  })

  it('usa o vão do spec: um gol estreito não aceita o que passaria no largo', () => {
    const narrowLeft = (TUNING.world.width - TUNING.goal.narrowGapWidth) / 2
    const narrowRight = narrowLeft + TUNING.goal.narrowGapWidth
    const wideLeft = (TUNING.world.width - TUNING.goal.gapWidth) / 2
    const outsideNarrow = wideLeft + 5

    expect(outsideNarrow).toBeLessThan(narrowLeft)
    expect(isGoalCrossing(520, 480, outsideNarrow, narrowLeft, narrowRight, scoreY)).toBe(false)
    expect(
      isGoalCrossing(520, 480, (narrowLeft + narrowRight) / 2, narrowLeft, narrowRight, scoreY),
    ).toBe(true)
  })
})

describe('goalContactEnabled', () => {
  it('antes do gol, o contato pelos postes está habilitado', () => {
    expect(goalContactEnabled({})).toBe(true)
    expect(goalContactEnabled({ destroyed: false, isScored: false })).toBe(true)
  })

  it('após o gol (isScored), o gol não serve mais de contato', () => {
    // Simula o estado após tryScore() marcar o gol no mesmo frame.
    const state = { destroyed: false, isScored: false }
    expect(goalContactEnabled(state)).toBe(true)
    state.isScored = true
    expect(goalContactEnabled(state)).toBe(false)
  })

  it('destruído também desabilita o contato', () => {
    expect(goalContactEnabled({ destroyed: true })).toBe(false)
    expect(goalContactEnabled({ destroyed: true, isScored: false })).toBe(false)
    expect(goalContactEnabled({ destroyed: true, isScored: true })).toBe(false)
  })
})

describe('SCORE_FRAME_ALPHA', () => {
  it('esmaece o frame para 0.26–0.30, sem zerar', () => {
    expect(SCORE_FRAME_ALPHA).toBeGreaterThanOrEqual(0.26)
    expect(SCORE_FRAME_ALPHA).toBeLessThanOrEqual(0.30)
    expect(SCORE_FRAME_ALPHA).toBeGreaterThan(0)
  })
})
