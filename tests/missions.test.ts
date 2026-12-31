import { describe, expect, it } from 'vitest'
import {
  MISSION_BY_ID,
  MISSION_POOL,
  createMissionsSave,
  emptyMissionCounters,
  evaluateMissions,
  isMissionId,
  metersGained,
  missionById,
  newlyCompletedMissions,
  rankForXp,
  rankProgressForXp,
  resolveMissions,
  sanitizeMissionsSave,
  type MissionCounters,
  type MissionsSave,
  type MissionSlot,
} from '../src/core/missions'

function counters(overrides: Partial<MissionCounters> = {}): MissionCounters {
  return { ...emptyMissionCounters(), ...overrides }
}

function evaluateOne(
  id: string,
  runCounters: MissionCounters,
  progress = 0,
): ReturnType<typeof evaluateMissions>[number] {
  const [result] = evaluateMissions([{ id, progress }], runCounters)
  if (!result) throw new Error(`missão inexistente: ${id}`)
  return result
}

function saveWith(active: MissionSlot[], overrides: Partial<MissionsSave> = {}): MissionsSave {
  return {
    active,
    completedCount: 0,
    rankXp: 0,
    nextSeed: 42,
    ...overrides,
  }
}

function allCompleteCounters(): MissionCounters {
  return {
    meters: 10_000,
    perfects: 100,
    maxStreak: 100,
    clutchKicks: 100,
    volleys: 100,
    bankShots: 100,
    shatters: 100,
    goals: 100,
    coins: 10_000,
  }
}

describe('pool de missões', () => {
  it('tem 15 missões em inglês com títulos, modos, alvos e recompensas exatos', () => {
    const expected = [
      ['reach_400m', 'Reach 400 m in one run', 'run', 'meters', 400, 30],
      ['reach_1000m', 'Reach 1000 m in one run', 'run', 'meters', 1000, 50],
      ['reach_2000m', 'Reach 2000 m in one run', 'run', 'meters', 2000, 80],
      ['perfects_3_run', 'Score 3 Perfects in one run', 'run', 'perfects', 3, 30],
      ['perfects_8_run', 'Score 8 Perfects in one run', 'run', 'perfects', 8, 60],
      ['streak_6_run', 'Hit a 6+ Streak', 'run', 'maxStreak', 6, 35],
      ['streak_12_run', 'Hit a 12+ Streak', 'run', 'maxStreak', 12, 70],
      ['clutch_2_run', 'Land 2 Clutch Kicks in one run', 'run', 'clutchKicks', 2, 40],
      ['clutch_5_total', 'Land 5 Clutch Kicks total', 'total', 'clutchKicks', 5, 55],
      ['volleys_2_run', 'Land 2 Volleys in one run', 'run', 'volleys', 2, 45],
      ['bank_shots_3_total', 'Land 3 Bank Shots total', 'total', 'bankShots', 3, 35],
      ['shatters_4_run', 'Shatter 4 Breakables in one run', 'run', 'shatters', 4, 40],
      ['goals_1_total', 'Score 1 Goal', 'run', 'goals', 1, 45],
      ['goals_3_total', 'Score 3 Goals total', 'total', 'goals', 3, 80],
      ['coins_40_run', 'Collect 40 coins in one run', 'run', 'coins', 40, 45],
    ] as const

    expect(MISSION_POOL).toHaveLength(15)
    expect(new Set(MISSION_POOL.map((mission) => mission.id)).size).toBe(15)
    expect(new Set(MISSION_POOL.map((mission) => mission.title)).size).toBe(15)

    for (const [id, title, mode, metric, target, reward] of expected) {
      const mission = missionById(id)
      expect(mission).toBeDefined()
      expect(mission).toMatchObject({ id, title, mode, metric, target, reward, xp: reward })
      expect(MISSION_BY_ID[id as keyof typeof MISSION_BY_ID]).toEqual(mission)
    }
  })

  it('valida ids conhecidos no lookup', () => {
    expect(isMissionId('reach_400m')).toBe(true)
    expect(isMissionId('reach_1000m')).toBe(true)
    expect(isMissionId('reach_2000m')).toBe(true)
    // Ids antigos da escala 250/500/1000 foram aposentados em W7.
    expect(isMissionId('reach_200m')).toBe(false)
    expect(isMissionId('reach_750m')).toBe(false)
    expect(isMissionId('nope')).toBe(false)
    expect(isMissionId(123)).toBe(false)
    expect(missionById('nope')).toBeUndefined()
  })
})

describe('seleção inicial e seed', () => {
  it('cria 3 slots sem duplicatas, zerados e determinísticos', () => {
    const first = createMissionsSave(12345)
    const second = createMissionsSave(12345)
    expect(first).toEqual(second)
    expect(first.active).toHaveLength(3)
    expect(new Set(first.active.map((slot) => slot.id)).size).toBe(3)
    expect(first.active.every((slot) => slot.progress === 0)).toBe(true)
    expect(first.active.every((slot) => isMissionId(slot.id))).toBe(true)
    expect(first.completedCount).toBe(0)
    expect(first.rankXp).toBe(0)
    expect(first.nextSeed).not.toBe(12345)
    expect(Number.isInteger(first.nextSeed)).toBe(true)
  })

  it('nunca repete id na seleção inicial para vários seeds', () => {
    for (let seed = 0; seed <= 200; seed += 1) {
      const save = createMissionsSave(seed)
      expect(save.active).toHaveLength(3)
      expect(new Set(save.active.map((slot) => slot.id)).size).toBe(3)
    }
  })

  it('não compartilha arrays entre saves criados', () => {
    const first = createMissionsSave(7)
    const second = createMissionsSave(7)
    first.active[0]!.progress = 9
    first.active.pop()
    expect(second.active).toHaveLength(3)
    expect(second.active[0]!.progress).toBe(0)
  })

  it('seeds diferentes geram trios diferentes e seed padrão é estável', () => {
    const defaultSave = createMissionsSave()
    expect(defaultSave).toEqual(createMissionsSave(1337))
    const trios = new Set(
      [1, 2, 3, 4, 5].map((seed) =>
        createMissionsSave(seed)
          .active.map((slot) => slot.id)
          .join(','),
      ),
    )
    expect(trios.size).toBeGreaterThan(1)
  })
})

describe('avaliação ao vivo por métrica', () => {
  it('altitude: progresso parcial e conclusão clampada no alvo', () => {
    const partial = evaluateOne('reach_400m', counters({ meters: 399 }))
    expect(partial).toMatchObject({ progress: 399, target: 400, completed: false, reward: 30 })
    const done = evaluateOne('reach_400m', counters({ meters: 500 }))
    expect(done).toMatchObject({ progress: 400, target: 400, completed: true })

    expect(evaluateOne('reach_1000m', counters({ meters: 1000 })).completed).toBe(true)
    expect(evaluateOne('reach_2000m', counters({ meters: 1999 })).completed).toBe(false)
    expect(evaluateOne('reach_2000m', counters({ meters: 2000 })).completed).toBe(true)
  })

  it('perfects e streak', () => {
    expect(evaluateOne('perfects_3_run', counters({ perfects: 2 })).completed).toBe(false)
    expect(evaluateOne('perfects_3_run', counters({ perfects: 3 })).completed).toBe(true)
    expect(evaluateOne('perfects_8_run', counters({ perfects: 7 })).progress).toBe(7)
    expect(evaluateOne('perfects_8_run', counters({ perfects: 8 })).completed).toBe(true)

    expect(evaluateOne('streak_6_run', counters({ maxStreak: 5 })).completed).toBe(false)
    expect(evaluateOne('streak_6_run', counters({ maxStreak: 6 })).completed).toBe(true)
    expect(evaluateOne('streak_12_run', counters({ maxStreak: 11 })).progress).toBe(11)
    expect(evaluateOne('streak_12_run', counters({ maxStreak: 12 })).completed).toBe(true)
  })

  it('clutch kicks em run e em total acumulado', () => {
    expect(evaluateOne('clutch_2_run', counters({ clutchKicks: 1 })).completed).toBe(false)
    expect(evaluateOne('clutch_2_run', counters({ clutchKicks: 2 })).completed).toBe(true)

    expect(evaluateOne('clutch_5_total', counters({ clutchKicks: 1 }), 3)).toMatchObject({
      progress: 4,
      target: 5,
      completed: false,
    })
    expect(evaluateOne('clutch_5_total', counters({ clutchKicks: 1 }), 4)).toMatchObject({
      progress: 5,
      completed: true,
    })
    expect(evaluateOne('clutch_5_total', counters({ clutchKicks: 9 }), 4).progress).toBe(5)
  })

  it('volleys e bank shots', () => {
    expect(evaluateOne('volleys_2_run', counters({ volleys: 2 })).completed).toBe(true)
    expect(evaluateOne('volleys_2_run', counters({ volleys: 1 })).completed).toBe(false)

    expect(evaluateOne('bank_shots_3_total', counters({ bankShots: 1 }), 1)).toMatchObject({
      progress: 2,
      completed: false,
    })
    expect(evaluateOne('bank_shots_3_total', counters({ bankShots: 1 }), 2)).toMatchObject({
      progress: 3,
      completed: true,
    })
  })

  it('breakables e goals (Score 1 Goal é run; Score 3 Goals total)', () => {
    expect(evaluateOne('shatters_4_run', counters({ shatters: 3 })).completed).toBe(false)
    expect(evaluateOne('shatters_4_run', counters({ shatters: 4 })).completed).toBe(true)

    expect(evaluateOne('goals_1_total', counters({ goals: 1 }), 0)).toMatchObject({
      mode: 'run',
      progress: 1,
      completed: true,
    })
    // Missão `run` ignora progresso persistente do slot.
    expect(evaluateOne('goals_1_total', counters({ goals: 0 }), 5)).toMatchObject({
      progress: 0,
      baseProgress: 0,
      completed: false,
    })
    expect(evaluateOne('goals_1_total', counters({ goals: 1 }), 5)).toMatchObject({
      progress: 1,
      baseProgress: 0,
      completed: true,
    })
    expect(evaluateOne('goals_3_total', counters({ goals: 2 }), 0)).toMatchObject({
      progress: 2,
      target: 3,
      completed: false,
    })
    expect(evaluateOne('goals_3_total', counters({ goals: 2 }), 1).completed).toBe(true)
  })

  it('altitude mede o ganho na run e não completa ao nascer em checkpoint', () => {
    expect(metersGained(300 + 150, 300)).toBe(150)
    expect(metersGained(300, 300)).toBe(0)
    expect(metersGained(600, 600)).toBe(0)
    expect(metersGained(200, 600)).toBe(0)
    expect(metersGained(Number.NaN, 300)).toBe(0)
    expect(metersGained(400, Number.NaN)).toBe(400)
    expect(metersGained(400, -100)).toBe(500)

    // Início em C2/C3 (offset 800/1600): ganho 0 não conclui reach_400m.
    expect(evaluateOne('reach_400m', counters({ meters: metersGained(800, 800) }))).toMatchObject({
      progress: 0,
      completed: false,
    })
    expect(evaluateOne('reach_400m', counters({ meters: metersGained(1600, 1600) }))).toMatchObject({
      progress: 0,
      completed: false,
    })
    expect(evaluateOne('reach_1000m', counters({ meters: metersGained(1600, 1600) }))).toMatchObject({
      progress: 0,
      completed: false,
    })
    expect(evaluateOne('reach_2000m', counters({ meters: metersGained(1600, 1600) }))).toMatchObject({
      progress: 0,
      completed: false,
    })

    // Ganho parcial no meio da run e conclusão quando o ganho atinge o alvo.
    expect(evaluateOne('reach_400m', counters({ meters: metersGained(800 + 150, 800) }))).toMatchObject(
      { progress: 150, completed: false },
    )
    expect(evaluateOne('reach_400m', counters({ meters: metersGained(800 + 400, 800) }))).toMatchObject(
      { progress: 400, completed: true },
    )
    expect(evaluateOne('reach_2000m', counters({ meters: metersGained(1600 + 2000, 1600) }))).toMatchObject(
      { progress: 2000, completed: true },
    )

    // Com o contador relativo correto, evaluateMissions não completa no início.
    const atCheckpoint = evaluateMissions(
      [{ id: 'reach_1000m', progress: 0 }],
      counters({ meters: metersGained(1600, 1600) }),
    )
    expect(atCheckpoint[0]?.completed).toBe(false)
  })

  it('moedas', () => {
    expect(evaluateOne('coins_40_run', counters({ coins: 39 })).progress).toBe(39)
    expect(evaluateOne('coins_40_run', counters({ coins: 40 })).completed).toBe(true)
    expect(evaluateOne('coins_40_run', counters({ coins: 99 })).progress).toBe(40)
  })

  it('avaliação ao vivo não muta slots e tolera contador inválido', () => {
    const slot: MissionSlot = { id: 'clutch_5_total', progress: 2 }
    const [live] = evaluateMissions([slot], counters({ clutchKicks: 1 }))
    expect(live?.progress).toBe(3)
    expect(slot.progress).toBe(2)

    const [bad] = evaluateMissions(
      [{ id: 'reach_400m', progress: 0 }],
      counters({ meters: Number.NaN }),
    )
    expect(bad?.progress).toBe(0)
    expect(bad?.completed).toBe(false)
  })

  it('preserva a ordem dos slots e ignora id desconhecido', () => {
    const active: MissionSlot[] = [
      { id: 'goals_3_total', progress: 0 },
      { id: 'unknown', progress: 0 },
      { id: 'reach_400m', progress: 0 },
    ]
    const result = evaluateMissions(active, counters({ goals: 1, meters: 400 }))
    expect(result.map((mission) => mission.id)).toEqual(['goals_3_total', 'reach_400m'])
    expect(result[0]).toMatchObject({ progress: 1, completed: false })
    expect(result[1]).toMatchObject({ progress: 400, completed: true })
  })
})

describe('conclusão ao vivo sem pagar duas vezes', () => {
  const active: MissionSlot[] = [
    { id: 'reach_400m', progress: 0 },
    { id: 'coins_40_run', progress: 0 },
    { id: 'goals_1_total', progress: 0 },
  ]

  it('detecta apenas conclusões novas conforme os ids já processados', () => {
    const live = evaluateMissions(active, counters({ meters: 400 }))
    const first = newlyCompletedMissions(live, [])
    expect(first.map((mission) => mission.id)).toEqual(['reach_400m'])

    const cleared = first.map((mission) => mission.id)
    expect(newlyCompletedMissions(live, cleared)).toEqual([])

    const more = evaluateMissions(active, counters({ meters: 400, goals: 1 }))
    const second = newlyCompletedMissions(more, new Set(cleared))
    expect(second.map((mission) => mission.id)).toEqual(['goals_1_total'])
  })

  it('resolve desconta moedas e XP já pagos ao vivo e credita apenas o devido', () => {
    const save = saveWith(active)
    const runCounters = counters({ meters: 400 })
    const cleared = newlyCompletedMissions(evaluateMissions(save.active, runCounters), []).map(
      (mission) => mission.id,
    )

    const withPaidCoins = resolveMissions(save, runCounters, { alreadyPaidCoinIds: cleared })
    expect(withPaidCoins.completed.map((mission) => mission.id)).toEqual(['reach_400m'])
    expect(withPaidCoins.coinsEarned).toBe(30)
    expect(withPaidCoins.coinsDue).toBe(0)
    expect(withPaidCoins.xpEarned).toBe(30)
    expect(withPaidCoins.xpDue).toBe(30)
    expect(withPaidCoins.missions.rankXp).toBe(30)

    const paidBoth = resolveMissions(
      saveWith(active, { rankXp: 30 }),
      runCounters,
      { alreadyPaidCoinIds: cleared, alreadyPaidXpIds: cleared },
    )
    expect(paidBoth.coinsDue).toBe(0)
    expect(paidBoth.xpDue).toBe(0)
    expect(paidBoth.missions.rankXp).toBe(30)
  })

  it('sem opções de pagamento devolve moedas e XP integrais como devidos', () => {
    const resolution = resolveMissions(saveWith(active), counters({ meters: 400 }))
    expect(resolution.coinsEarned).toBe(30)
    expect(resolution.coinsDue).toBe(30)
    expect(resolution.xpEarned).toBe(30)
    expect(resolution.xpDue).toBe(30)
  })
})

describe('resolução de fim de run', () => {
  it('missões total acumulam entre runs e concluem uma única vez', () => {
    const base = saveWith(
      [
        { id: 'clutch_5_total', progress: 0 },
        { id: 'bank_shots_3_total', progress: 1 },
        { id: 'reach_1000m', progress: 0 },
      ],
      { nextSeed: 77 },
    )

    const run1 = resolveMissions(base, counters({ clutchKicks: 2, bankShots: 1, meters: 250 }))
    expect(run1.completed).toHaveLength(0)
    expect(run1.missions.active).toHaveLength(3)
    expect(run1.missions.active.find((slot) => slot.id === 'clutch_5_total')?.progress).toBe(2)
    expect(run1.missions.active.find((slot) => slot.id === 'bank_shots_3_total')?.progress).toBe(2)
    expect(run1.missions.active.find((slot) => slot.id === 'reach_1000m')?.progress).toBe(0)
    expect(run1.completedCountAfter).toBe(0)
    expect(run1.rankAfter).toBe(1)
    expect(run1.missions.nextSeed).toBe(base.nextSeed)

    // A run 2 soma em cima do acumulado persistido, sem contar a run 1 de novo.
    const live2 = evaluateMissions(
      run1.missions.active,
      counters({ clutchKicks: 3, bankShots: 1 }),
    )
    expect(live2.find((mission) => mission.id === 'clutch_5_total')).toMatchObject({
      progress: 5,
      completed: true,
    })
    expect(live2.find((mission) => mission.id === 'bank_shots_3_total')).toMatchObject({
      progress: 3,
      completed: true,
    })

    const oldIds = run1.missions.active.map((slot) => slot.id)
    const run2 = resolveMissions(run1.missions, counters({ clutchKicks: 3, bankShots: 1 }))
    expect(run2.completed.map((mission) => mission.id)).toEqual([
      'clutch_5_total',
      'bank_shots_3_total',
    ])
    expect(run2.completedCountAfter).toBe(2)
    expect(run2.completedCountBefore).toBe(0)
    expect(run2.rewards).toEqual([
      { id: 'clutch_5_total', title: 'Land 5 Clutch Kicks total', coins: 55, xp: 55 },
      { id: 'bank_shots_3_total', title: 'Land 3 Bank Shots total', coins: 35, xp: 35 },
    ])
    expect(run2.coinsEarned).toBe(90)
    expect(run2.xpEarned).toBe(90)
    expect(run2.missions.rankXp).toBe(90)
    expect(run2.missions.active).toHaveLength(3)
    expect(new Set(run2.missions.active.map((slot) => slot.id)).size).toBe(3)
    expect(run2.remaining.map((mission) => mission.id)).toEqual(['reach_1000m'])
    expect(run2.added).toHaveLength(2)
    expect(run2.missions.active.some((slot) => slot.id === 'reach_1000m')).toBe(true)
    for (const added of run2.added) {
      expect(oldIds).not.toContain(added.id)
      expect(added.progress).toBe(0)
    }
  })

  it('missões run não acumulam entre runs', () => {
    const base = saveWith([
      { id: 'reach_1000m', progress: 0 },
      { id: 'coins_40_run', progress: 0 },
      { id: 'perfects_8_run', progress: 0 },
    ])

    const run1 = resolveMissions(base, counters({ meters: 250, coins: 20, perfects: 4 }))
    expect(run1.completed).toHaveLength(0)
    expect(run1.missions.active.map((slot) => slot.progress)).toEqual([0, 0, 0])

    const live2 = evaluateMissions(run1.missions.active, counters({ meters: 150 }))
    expect(live2.find((mission) => mission.id === 'reach_1000m')?.progress).toBe(150)
    expect(live2.find((mission) => mission.id === 'reach_1000m')?.completed).toBe(false)

    const run2 = resolveMissions(run1.missions, counters({ meters: 150 }))
    expect(run2.completed).toHaveLength(0)
    expect(run2.missions.active.find((slot) => slot.id === 'reach_1000m')?.progress).toBe(0)
  })

  it('rotaciona apenas as concluídas mantendo as restantes sem duplicatas', () => {
    const base = saveWith(
      [
        { id: 'reach_400m', progress: 0 },
        { id: 'reach_1000m', progress: 0 },
        { id: 'goals_3_total', progress: 1 },
      ],
      { nextSeed: 9 },
    )
    const result = resolveMissions(base, counters({ meters: 1000, goals: 0 }))
    expect(result.completed.map((mission) => mission.id)).toEqual(['reach_400m', 'reach_1000m'])
    expect(result.remaining.map((mission) => mission.id)).toEqual(['goals_3_total'])
    expect(result.added).toHaveLength(2)
    expect(result.missions.active).toHaveLength(3)
    expect(new Set(result.missions.active.map((slot) => slot.id)).size).toBe(3)
    expect(result.missions.active.map((slot) => slot.id)).toContain('goals_3_total')
    expect(result.missions.active.find((slot) => slot.id === 'goals_3_total')?.progress).toBe(1)
    for (const added of result.added) {
      expect(['reach_400m', 'reach_1000m', 'goals_3_total']).not.toContain(added.id)
    }
    expect(result.missions.nextSeed).not.toBe(base.nextSeed)
    expect(result.missions.completedCount).toBe(2)
    expect(result.missions.rankXp).toBe(80)
  })

  it('preserva snapshot avaliado e progresso final das restantes', () => {
    const base = saveWith([
      { id: 'clutch_5_total', progress: 2 },
      { id: 'reach_400m', progress: 0 },
      { id: 'perfects_8_run', progress: 0 },
    ])
    const result = resolveMissions(base, counters({ clutchKicks: 1, perfects: 5 }))
    expect(result.evaluated.map((mission) => mission.id)).toEqual([
      'clutch_5_total',
      'reach_400m',
      'perfects_8_run',
    ])
    expect(result.completed).toHaveLength(0)
    expect(result.remaining[0]).toMatchObject({ id: 'clutch_5_total', progress: 3 })
    expect(result.missions.active.find((slot) => slot.id === 'clutch_5_total')?.progress).toBe(3)
    expect(result.evaluated[0]?.progress).toBe(3)
    expect(result.evaluated[2]?.progress).toBe(5)
    expect(result.added).toEqual([])
  })

  it('é determinística para o mesmo estado/seed e não muta o save de entrada', () => {
    const base = saveWith(
      [
        { id: 'reach_400m', progress: 0 },
        { id: 'goals_3_total', progress: 0 },
        { id: 'coins_40_run', progress: 0 },
      ],
      { nextSeed: 314 },
    )
    const snapshot = structuredClone(base)
    const runCounters = counters({ meters: 400, coins: 40 })
    const first = resolveMissions(base, runCounters)
    const second = resolveMissions(base, runCounters)
    expect(first).toEqual(second)
    expect(base).toEqual(snapshot)
    expect(first.completed.map((mission) => mission.id)).toEqual(['reach_400m', 'coins_40_run'])
  })

  it('rotações repetidas nunca duplicam ids e trocam as três concluídas', () => {
    let save = createMissionsSave(555)
    let previousIds: string[] = []
    for (let run = 0; run < 12; run += 1) {
      const oldIds = save.active.map((slot) => slot.id)
      const resolution = resolveMissions(save, allCompleteCounters())
      expect(resolution.completed).toHaveLength(3)
      expect(resolution.added).toHaveLength(3)
      expect(resolution.missions.active).toHaveLength(3)
      expect(new Set(resolution.missions.active.map((slot) => slot.id)).size).toBe(3)
      for (const slot of resolution.missions.active) {
        expect(oldIds).not.toContain(slot.id)
      }
      if (previousIds.length > 0) {
        expect(resolution.missions.active.map((slot) => slot.id)).not.toEqual(previousIds)
      }
      expect(resolution.missions.completedCount).toBe((run + 1) * 3)
      previousIds = oldIds
      save = resolution.missions
    }
  })
})

describe('rank e recompensas', () => {
  it('rank = 1 + floor(rankXp / 100) e sobe a cada 100 XP', () => {
    expect(rankForXp(0)).toBe(1)
    expect(rankForXp(99)).toBe(1)
    expect(rankForXp(100)).toBe(2)
    expect(rankForXp(199)).toBe(2)
    expect(rankForXp(200)).toBe(3)
    expect(rankForXp(230)).toBe(3)
    expect(rankForXp(-50)).toBe(1)
    expect(rankForXp(Number.NaN)).toBe(1)
    expect(rankProgressForXp(230)).toEqual({
      rank: 3,
      xpInRank: 30,
      xpPerRank: 100,
      progress: 0.3,
    })
  })

  it('paga moedas iguais ao reward e XP igual ao reward, somando múltiplas missões', () => {
    const base = saveWith([
      { id: 'goals_1_total', progress: 0 },
      { id: 'goals_3_total', progress: 2 },
      { id: 'coins_40_run', progress: 0 },
    ])
    const result = resolveMissions(base, counters({ goals: 1, coins: 40 }))
    expect(result.completed.map((mission) => mission.id)).toEqual([
      'goals_1_total',
      'goals_3_total',
      'coins_40_run',
    ])
    expect(result.coinsEarned).toBe(45 + 80 + 45)
    expect(result.xpEarned).toBe(45 + 80 + 45)
    expect(result.missions.rankXp).toBe(170)
    expect(result.rankBefore).toBe(1)
    expect(result.rankAfter).toBe(2)
    expect(result.completedCountBefore).toBe(0)
    expect(result.completedCountAfter).toBe(3)
  })

  it('calcula rank antes/depois atravessando múltiplos ranks', () => {
    const base = saveWith(
      [
        { id: 'goals_1_total', progress: 0 },
        { id: 'reach_400m', progress: 0 },
        { id: 'perfects_3_run', progress: 0 },
      ],
      { rankXp: 190, completedCount: 5 },
    )
    const result = resolveMissions(
      base,
      counters({ goals: 1, meters: 400, perfects: 3 }),
    )
    expect(result.xpEarned).toBe(45 + 30 + 30)
    expect(result.missions.rankXp).toBe(295)
    expect(result.rankBefore).toBe(2)
    expect(result.rankAfter).toBe(3)
    expect(result.completedCountAfter).toBe(8)
  })
})

describe('sanitização de estado de missões', () => {
  it('descarta inválidos/duplicatas, completa slots e clampa números e seed', () => {
    const cleaned = sanitizeMissionsSave({
      active: [
        { id: 'clutch_5_total', progress: 99 },
        { id: 'clutch_5_total', progress: 1 },
        { id: 'reach_400m', progress: 77 },
        { id: 'bogus', progress: 3 },
        { id: 'goals_3_total', progress: -2 },
        'bad',
        null,
      ],
      completedCount: -4.8,
      rankXp: 250.9,
      nextSeed: -10,
    })
    expect(cleaned.active).toEqual([
      { id: 'clutch_5_total', progress: 4 },
      { id: 'reach_400m', progress: 0 },
      { id: 'goals_3_total', progress: 0 },
    ])
    expect(cleaned.completedCount).toBe(0)
    expect(cleaned.rankXp).toBe(250)
    expect(cleaned.nextSeed).toBe(0)
  })

  it('preenche slots faltantes com novas missões sem duplicar e avança o seed', () => {
    const cleaned = sanitizeMissionsSave({
      active: [
        { id: 'reach_1000m', progress: 0 },
        { id: 'reach_1000m', progress: 0 },
        { id: 'nope', progress: 0 },
      ],
      nextSeed: 50,
    })
    expect(cleaned.active).toHaveLength(3)
    expect(new Set(cleaned.active.map((slot) => slot.id)).size).toBe(3)
    expect(cleaned.active.filter((slot) => slot.id === 'reach_1000m')).toHaveLength(1)
    expect(cleaned.nextSeed).not.toBe(50)
  })

  it('limita completedCount, rankXp e seed aos tetos', () => {
    const cleaned = sanitizeMissionsSave({
      active: [
        { id: 'reach_400m', progress: 0 },
        { id: 'perfects_3_run', progress: 0 },
        { id: 'coins_40_run', progress: 0 },
      ],
      completedCount: 1e15,
      rankXp: 1e15,
      nextSeed: 1e15,
    })
    expect(cleaned.active).toHaveLength(3)
    expect(cleaned.completedCount).toBe(1_000_000_000)
    expect(cleaned.rankXp).toBe(1_000_000_000)
    expect(cleaned.nextSeed).toBe(0xffff_ffff)
  })

  it('lixo/ausente vira save default determinístico e sem compartilhar arrays', () => {
    const fromNull = sanitizeMissionsSave(null)
    expect(fromNull).toEqual(createMissionsSave())
    expect(sanitizeMissionsSave('x')).toEqual(createMissionsSave())
    expect(sanitizeMissionsSave([])).toEqual(createMissionsSave())
    // Array vazio não tem slots: é como ausente e usa o seed padrão.
    expect(sanitizeMissionsSave({ active: [] })).toEqual(createMissionsSave())

    const first = sanitizeMissionsSave(null)
    const second = sanitizeMissionsSave(null)
    first.active[0]!.progress = 9
    first.active.pop()
    expect(second.active).toHaveLength(3)
    expect(second.active[0]!.progress).toBe(0)
  })

  it('arredonda progresso total fracionário para baixo e aceita seed 0', () => {
    const cleaned = sanitizeMissionsSave({
      active: [
        { id: 'clutch_5_total', progress: 3.9 },
        { id: 'bank_shots_3_total', progress: 2.1 },
        { id: 'goals_3_total', progress: 0 },
      ],
      nextSeed: 0,
    })
    expect(cleaned.active[0]?.progress).toBe(3)
    expect(cleaned.active[1]?.progress).toBe(2)
    expect(cleaned.nextSeed).toBe(0)
  })
})
