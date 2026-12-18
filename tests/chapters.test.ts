import { describe, expect, it } from 'vitest'
import { unlockedStartChapters, type Medal } from '../src/core/chapters'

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
