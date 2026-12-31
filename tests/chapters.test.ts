import { describe, expect, it } from 'vitest'
import {
  CHAPTERS,
  chapterAt,
  chapterBlendAt,
  chapterIndexAt,
  chapterProgressAt,
  unlockedStartChapters,
  type Medal,
} from '../src/core/chapters'
import { TUNING } from '../src/game/tuning'

describe('capítulos: novos marcos W7 (800/1600/2400/3500/5000)', () => {
  it('declara os start/goal e metas recalibradas por capítulo', () => {
    expect(
      TUNING.chapters.map((c) => [c.id, c.name, c.start, c.goal]),
    ).toEqual([
      [1, 'STREET', 0, 800],
      [2, 'ROOFS', 800, 1600],
      [3, 'SKY', 1600, 2400],
      [4, 'STRATOSPHERE', 2400, 3500],
      [5, 'SPACE', 3500, 5000],
      [6, 'LEGEND', 5000, Number.POSITIVE_INFINITY],
    ])
    expect(TUNING.chapters.map((c) => c.coinGoal)).toEqual([35, 70, 100, 140, 200, 0])
    expect(TUNING.chapters.map((c) => c.perfectGoal)).toEqual([5, 10, 15, 22, 30, 0])
    // Passos de spawn preservados por capítulo.
    expect(TUNING.chapters.map((c) => c.obstacleStep)).toEqual([80, 72, 62, 48, 35, 35])
    expect(TUNING.chapters.map((c) => c.interactiveStep)).toEqual([70, 62, 54, 44, 36, 34])
    expect(CHAPTERS).toHaveLength(6)
  })

  it('chapterIndexAt/chapterAt trocam exatamente nas fronteiras', () => {
    expect(chapterIndexAt(0)).toBe(0)
    expect(chapterIndexAt(799.9)).toBe(0)
    expect(chapterIndexAt(800)).toBe(1)
    expect(chapterIndexAt(1599.9)).toBe(1)
    expect(chapterIndexAt(1600)).toBe(2)
    expect(chapterIndexAt(2399.9)).toBe(2)
    expect(chapterIndexAt(2400)).toBe(3)
    expect(chapterIndexAt(3499.9)).toBe(3)
    expect(chapterIndexAt(3500)).toBe(4)
    expect(chapterIndexAt(4999.9)).toBe(4)
    expect(chapterIndexAt(5000)).toBe(5)
    expect(chapterAt(5500).name).toBe('LEGEND')
    expect(chapterAt(-50).id).toBe(1)
    expect(chapterAt(Number.NaN).id).toBe(1)
  })

  it('progresso e remaining seguem os novos goals; Lenda fica vazio', () => {
    expect(chapterProgressAt(400)).toMatchObject({ progress: 0.5, remaining: 400 })
    expect(chapterProgressAt(1200)).toMatchObject({ progress: 0.5, remaining: 400 })
    expect(chapterProgressAt(1600)).toMatchObject({ progress: 0, remaining: 800 })
    expect(chapterProgressAt(2400)).toMatchObject({ remaining: 1100 })
    expect(chapterProgressAt(5000)).toMatchObject({ progress: 0, remaining: 0, next: null })
  })

  it('blend usa a fronteira nova com meia-largura de blendMeters', () => {
    const band = TUNING.chapter.blendMeters
    expect(band).toBe(60)
    expect(chapterBlendAt(800).t).toBe(0.5)
    expect(chapterBlendAt(1600).t).toBe(0.5)
    expect(chapterBlendAt(5000).t).toBe(0.5)
    expect(chapterBlendAt(800 - band).from.id).toBe(1)
    expect(chapterBlendAt(800 - band).to.id).toBe(1)
    expect(chapterBlendAt(800 + band).from.id).toBe(2)
    expect(chapterBlendAt(800 + band).to.id).toBe(2)
    expect(chapterBlendAt(400)).toMatchObject({ t: 1 })
    expect(chapterBlendAt(5500).from.id).toBe(6)
  })
})

describe('unlockedStartChapters', () => {
  it('C1 está sempre liberado, mesmo sem capítulos salvos', () => {
    expect(unlockedStartChapters({})).toEqual([1])
    expect(
      unlockedStartChapters({
        '1': undefined,
        '2': undefined,
      }),
    ).toEqual([1])
  })

  it.each<Medal>(['bronze', 'silver', 'gold'])(
    'C2 libera com medalha %s no C1',
    (medal) => {
      expect(unlockedStartChapters({ '1': { medal } })).toEqual([1, 2])
    },
  )

  it.each<Medal>(['bronze', 'silver', 'gold'])(
    'C3 libera com medalha %s no C2',
    (medal) => {
      expect(
        unlockedStartChapters({
          '1': { medal: 'bronze' },
          '2': { medal },
        }),
      ).toEqual([1, 2, 3])
    },
  )

  it('C1 sem medalha não libera C2; C2 com medalha libera C3 em ordem crescente', () => {
    expect(unlockedStartChapters({ '1': { medal: null } })).toEqual([1])
    expect(
      unlockedStartChapters({
        '1': { medal: null },
        '2': { medal: 'silver' },
      }),
    ).toEqual([1, 3])
  })

  it('ignora medalhas inválidas e entradas malformadas sem quebrar', () => {
    const invalid = unlockedStartChapters({
      '1': { medal: 'diamond' as unknown as Medal },
      '2': { medal: null },
      '3': { medal: 'gold' },
    })
    expect(invalid).toEqual([1])

    const junk = unlockedStartChapters({
      '1': {} as { medal: Medal | null },
      '2': null as unknown as { medal: Medal | null },
    })
    expect(junk).toEqual([1])

    expect(
      unlockedStartChapters(null as unknown as Record<string, { medal: Medal | null }>),
    ).toEqual([1])
  })

  it('mantém ids em ordem crescente em todos os cenários', () => {
    const result = unlockedStartChapters({
      '2': { medal: 'gold' },
      '1': { medal: 'bronze' },
    })
    expect(result).toEqual([1, 2, 3])
    expect([...result].sort((a, b) => a - b)).toEqual(result)
  })
})
