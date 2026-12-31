import { describe, expect, it } from 'vitest'
import { FIRST_CHAPTER } from '../src/core/chapters'
import { resolveStartRun } from '../src/core/start-run'
import { createDefaultSave, sanitizeSave, type SaveV1 } from '../src/platform/storage'

describe('resolveStartRun (B6.3)', () => {
  it('save vazio começa em C1 STREET a 0 m', () => {
    const start = resolveStartRun(createDefaultSave())
    expect(start.chapterId).toBe(1)
    expect(start.chapter).toBe(FIRST_CHAPTER)
    expect(start.chapter.name).toBe('STREET')
    expect(start.startOffsetMeters).toBe(0)
  })

  it.each([2, 3, 6])(
    'ignora startChapter %i mesmo com capítulos/medalhas salvos',
    (startChapter) => {
      const save: SaveV1 = {
        ...createDefaultSave(),
        startChapter,
        chapters: {
          '1': { bestMeters: 300, medal: 'gold' },
          '2': { bestMeters: 600, medal: 'gold' },
        },
      }
      const start = resolveStartRun(save)
      expect(start.chapterId).toBe(1)
      expect(start.chapter).toBe(FIRST_CHAPTER)
      expect(start.startOffsetMeters).toBe(0)
    },
  )

  it('run diária também começa em C1 / 0 m', () => {
    const save: SaveV1 = { ...createDefaultSave(), startChapter: 3 }
    const start = resolveStartRun(save, { daily: true })
    expect(start.chapterId).toBe(1)
    expect(start.startOffsetMeters).toBe(0)
  })

  it('aceita save ausente ou antigo sem quebrar', () => {
    expect(resolveStartRun()).toMatchObject({ chapterId: 1, startOffsetMeters: 0 })
    expect(resolveStartRun(null)).toMatchObject({ chapterId: 1, startOffsetMeters: 0 })
    expect(resolveStartRun({ startChapter: 99 })).toMatchObject({
      chapterId: 1,
      startOffsetMeters: 0,
    })
  })
})

describe('compatibilidade do save antigo com startChapter', () => {
  it('sanitizeSave preserva moedas, bolas, missões e recordes', () => {
    const base = createDefaultSave()
    const legacy = {
      ...base,
      bestMeters: 1280,
      totalCoins: 4321,
      unlockedBalls: ['classic', 'street_beat'],
      equippedBall: 'street_beat',
      unlockedTrails: ['classic', 'chalk'],
      equippedTrail: 'chalk',
      startChapter: 4,
      chapters: { '1': { bestMeters: 260, medal: 'gold' } },
      missions: base.missions,
    }
    const save = sanitizeSave(legacy)
    expect(save.bestMeters).toBe(1280)
    expect(save.totalCoins).toBe(4321)
    expect(save.unlockedBalls).toEqual(['classic', 'street_beat'])
    expect(save.equippedBall).toBe('street_beat')
    expect(save.unlockedTrails).toEqual(['classic', 'chalk'])
    expect(save.equippedTrail).toBe('chalk')
    expect(save.missions).toEqual(base.missions)
    expect(save.chapters['1']).toEqual({ bestMeters: 260, medal: 'gold' })
    expect(save.startChapter).toBe(4)
    expect(resolveStartRun(save)).toMatchObject({ chapterId: 1, startOffsetMeters: 0 })
  })
})
