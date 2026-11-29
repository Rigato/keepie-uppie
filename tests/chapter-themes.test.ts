import { describe, expect, it } from 'vitest'
import { chapterBlendAt } from '../src/core/chapters'
import { blendThemes, CHAPTER_THEMES, themeAt } from '../src/game/chapter-themes'

const street = CHAPTER_THEMES[1]
const roofs = CHAPTER_THEMES[2]
const sky = CHAPTER_THEMES[3]
const stratosphere = CHAPTER_THEMES[4]
const space = CHAPTER_THEMES[5]
const legend = CHAPTER_THEMES[6]

describe('blendThemes', () => {
  it('t=0 preserva todos os campos de a', () => {
    const out = blendThemes(street, roofs, 0)
    expect(out.skyTop).toBe(street.skyTop)
    expect(out.skyBottom).toBe(street.skyBottom)
    expect(out.cloudAlpha).toBe(street.cloudAlpha)
    expect(out.starAlpha).toBe(street.starAlpha)
    expect(out.streakAlpha).toBe(street.streakAlpha)
    expect(out.orb?.x).toBe(street.orb?.x)
    expect(out.orb?.color).toBe(street.orb?.color)
  })

  it('t=1 preserva todos os campos de b', () => {
    const out = blendThemes(street, roofs, 1)
    expect(out.skyTop).toBe(roofs.skyTop)
    expect(out.skyBottom).toBe(roofs.skyBottom)
    expect(out.cloudAlpha).toBe(roofs.cloudAlpha)
    expect(out.starAlpha).toBe(roofs.starAlpha)
    expect(out.streakAlpha).toBe(roofs.streakAlpha)
    expect(out.orb?.x).toBe(roofs.orb?.x)
    expect(out.orb?.radius).toBe(roofs.orb?.radius)
  })

  it('t=0.5 interpola cores, alphas e astro', () => {
    const out = blendThemes(street, roofs, 0.5)
    // 0xc7dcec → 0xe8a87c, canal a canal com arredondamento.
    expect(out.skyTop).toBe(0xd8c2b4)
    expect(out.accent).toBe(0x727045)
    expect(out.cloudTint).toBe(0xffead1)
    expect(out.cloudAlpha).toBeCloseTo(0.4, 6)
    expect(out.starAlpha).toBeCloseTo(0.02, 6)
    expect(out.streakAlpha).toBe(0.1)
    expect(out.orb?.color).toBe(0xffba77)
    expect(out.orb?.alpha).toBeCloseTo(0.18, 6)
    expect(out.orb?.x).toBe(345)
    expect(out.orb?.y).toBe(800)
    expect(out.orb?.radius).toBe(95)
  })

  it('astro de um lado só: esmaece alpha sem mover a geometria', () => {
    const fading = blendThemes(roofs, sky, 0.5)
    expect(fading.orb?.color).toBe(roofs.orb?.color)
    expect(fading.orb?.x).toBe(270)
    expect(fading.orb?.alpha).toBeCloseTo(0.1, 6)

    const appearing = blendThemes(sky, roofs, 0.5)
    expect(appearing.orb?.color).toBe(roofs.orb?.color)
    expect(appearing.orb?.y).toBe(820)
    expect(appearing.orb?.alpha).toBeCloseTo(0.1, 6)

    expect(blendThemes(sky, sky, 0.5).orb).toBeNull()
  })

  it('anel troca no meio da transição', () => {
    expect(blendThemes(stratosphere, space, 0.49).orb?.ring).toBeFalsy()
    expect(blendThemes(stratosphere, space, 0.51).orb?.ring).toBe(true)
  })

  it('não muta os temas de entrada e satura t fora de 0..1', () => {
    const before = street.skyTop
    blendThemes(street, roofs, 0.5)
    expect(street.skyTop).toBe(before)
    expect(blendThemes(street, roofs, -3).skyTop).toBe(street.skyTop)
    expect(blendThemes(street, roofs, 9).skyTop).toBe(roofs.skyTop)
  })
})

describe('themeAt', () => {
  function checkBlend(meters: number, fromId: number, toId: number): void {
    const blend = chapterBlendAt(meters)
    expect(blend.from.id).toBe(fromId)
    expect(blend.to.id).toBe(toId)
    const expected = blendThemes(
      CHAPTER_THEMES[fromId],
      CHAPTER_THEMES[toId],
      blend.t,
    )
    const actual = themeAt(meters)
    expect(actual.skyTop).toBe(expected.skyTop)
    expect(actual.cloudAlpha).toBeCloseTo(expected.cloudAlpha, 6)
    expect(actual.starAlpha).toBeCloseTo(expected.starAlpha, 6)
    expect(actual.accent).toBe(expected.accent)
    expect(actual.orb?.alpha).toBeCloseTo(expected.orb?.alpha ?? 0, 6)
  }

  it('fora das faixas devolve o tema do capítulo, sem cópia', () => {
    expect(themeAt(0)).toBe(street)
    expect(themeAt(-10)).toBe(street)
    expect(themeAt(1e9)).toBe(legend)
  })

  it('pré-fronteira mistura o capítulo atual com o próximo', () => {
    expect(chapterBlendAt(245).t).toBeGreaterThan(0)
    expect(chapterBlendAt(245).t).toBeLessThan(0.5)
    checkBlend(245, 1, 2)
    expect(themeAt(245)).not.toBe(street)
    expect(themeAt(245)).not.toBe(roofs)

    expect(chapterBlendAt(495).t).toBeGreaterThan(0)
    expect(chapterBlendAt(495).t).toBeLessThan(0.5)
    checkBlend(495, 2, 3)
  })

  it('na fronteira os dois lados da mistura coincidem em t=0.5', () => {
    expect(chapterBlendAt(250).t).toBe(0.5)
    expect(chapterBlendAt(500).t).toBe(0.5)
    expect(chapterBlendAt(2000).t).toBe(0.5)
    checkBlend(250, 1, 2)
    checkBlend(500, 2, 3)
    checkBlend(2000, 5, 6)
  })

  it('transição para o Lenda funciona e nunca lança', () => {
    expect(chapterBlendAt(1990).t).toBeGreaterThan(0)
    checkBlend(1990, 5, 6)
    for (const value of [0, 245, 250, 495, 500, 1990, 2000, 5000, NaN, Infinity, -Infinity]) {
      expect(() => themeAt(value)).not.toThrow()
    }
  })
})
