import { describe, expect, it } from 'vitest'
import { chapterBlendAt } from '../src/core/chapters'
import { blendThemes, CHAPTER_THEMES, themeAt } from '../src/game/chapter-themes'

/** Luminância relativa WCAG 2.x para um inteiro 0xRRGGBB. */
function relativeLuminance(color: number): number {
  const linear = (channel: number): number => {
    const c = channel / 255
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  }
  const r = linear((color >> 16) & 0xff)
  const g = linear((color >> 8) & 0xff)
  const b = linear(color & 0xff)
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

/** Razão de contraste WCAG entre duas cores. */
function contrastRatio(a: number, b: number): number {
  const la = relativeLuminance(a)
  const lb = relativeLuminance(b)
  const lighter = Math.max(la, lb)
  const darker = Math.min(la, lb)
  return (lighter + 0.05) / (darker + 0.05)
}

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
    expect(out.scrimColor).toBe(street.scrimColor)
    expect(out.hudInk).toBe(street.hudInk)
    expect(out.hudInkDim).toBe(street.hudInkDim)
    expect(out.hudAccent).toBe(street.hudAccent)
    expect(out.hudPlate).toBe(street.hudPlate)
    expect(out.hudPlateStroke).toBe(street.hudPlateStroke)
    expect(out.hudDanger).toBe(street.hudDanger)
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
    expect(out.scrimColor).toBe(roofs.scrimColor)
    expect(out.hudInk).toBe(roofs.hudInk)
    expect(out.hudInkDim).toBe(roofs.hudInkDim)
    expect(out.hudAccent).toBe(roofs.hudAccent)
    expect(out.hudPlate).toBe(roofs.hudPlate)
    expect(out.hudPlateStroke).toBe(roofs.hudPlateStroke)
    expect(out.hudDanger).toBe(roofs.hudDanger)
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

  it('t=0.5 interpola os campos de UI', () => {
    const out = blendThemes(street, roofs, 0.5)
    expect(out.scrimColor).toBe(0xe6e4dd)
    expect(out.hudInk).toBe(0x1f1f26)
    expect(out.hudInkDim).toBe(0x4f4d53)
    expect(out.hudAccent).toBe(0x545838)
    expect(out.hudPlate).toBe(0xf8f5ef)
    expect(out.hudPlateStroke).toBe(0x979288)
    expect(out.hudDanger).toBe(0xb1322e)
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
  function checkBlend(meters: number, fromId: number, toId: number, sameRegime = true): void {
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
    expect(actual.scrimColor).toBe(expected.scrimColor)
    if (sameRegime) {
      expect(actual.hudInk).toBe(expected.hudInk)
      expect(actual.hudInkDim).toBe(expected.hudInkDim)
      expect(actual.hudAccent).toBe(expected.hudAccent)
      expect(actual.hudPlate).toBe(expected.hudPlate)
      expect(actual.hudPlateStroke).toBe(expected.hudPlateStroke)
      expect(actual.hudDanger).toBe(expected.hudDanger)
    }
  }

  it('fora das faixas devolve o tema do capítulo, sem cópia', () => {
    expect(themeAt(0)).toBe(street)
    expect(themeAt(-10)).toBe(street)
    expect(themeAt(1e9)).toBe(legend)
  })

  it('pré-fronteira mistura o capítulo atual com o próximo', () => {
    expect(chapterBlendAt(795).t).toBeGreaterThan(0)
    expect(chapterBlendAt(795).t).toBeLessThan(0.5)
    checkBlend(795, 1, 2)
    expect(themeAt(795)).not.toBe(street)
    expect(themeAt(795)).not.toBe(roofs)

    expect(chapterBlendAt(1595).t).toBeGreaterThan(0)
    expect(chapterBlendAt(1595).t).toBeLessThan(0.5)
    checkBlend(1595, 2, 3)
  })

  it('na fronteira os dois lados da mistura coincidem em t=0.5', () => {
    expect(chapterBlendAt(800).t).toBe(0.5)
    expect(chapterBlendAt(1600).t).toBe(0.5)
    expect(chapterBlendAt(2400).t).toBe(0.5)
    expect(chapterBlendAt(3500).t).toBe(0.5)
    expect(chapterBlendAt(5000).t).toBe(0.5)
    checkBlend(800, 1, 2)
    checkBlend(1600, 2, 3)
    checkBlend(2400, 3, 4, false)
    checkBlend(3500, 4, 5)
    checkBlend(5000, 5, 6)
  })

  it('transição para o Lenda funciona e nunca lança', () => {
    expect(chapterBlendAt(4990).t).toBeGreaterThan(0)
    checkBlend(4990, 5, 6)
    for (const value of [0, 795, 800, 1595, 1600, 4990, 5000, 9000, NaN, Infinity, -Infinity]) {
      expect(() => themeAt(value)).not.toThrow()
    }
  })

  it('themeAt nos capítulos C1–C6 devolve o tema do capítulo', () => {
    const samples: Array<[number, number]> = [
      [140, 1],
      [1200, 2],
      [2000, 3],
      [3000, 4],
      [4200, 5],
      [5500, 6],
    ]
    for (const [meters, id] of samples) {
      expect(themeAt(meters)).toBe(CHAPTER_THEMES[id])
    }
  })

  it('fronteiras de C4–C6 interpolam os campos de UI em 60 m; C3↔C4 mantém só o scrim suave', () => {
    checkBlend(3500, 4, 5)
    checkBlend(5000, 5, 6)
    // No cruzamento claro↔escuro os campos não-UI e o scrim seguem interpolados.
    checkBlend(2400, 3, 4, false)
    const mid = themeAt(2400)
    const mixed = blendThemes(CHAPTER_THEMES[3], CHAPTER_THEMES[4], 0.5)
    expect(mid.scrimColor).toBe(mixed.scrimColor)
    expect(mid.scrimColor).not.toBe(CHAPTER_THEMES[3].scrimColor)
    expect(mid.scrimColor).not.toBe(CHAPTER_THEMES[4].scrimColor)
    // A UI não passa pelo cinza: placa/borda vêm inteiras de uma das paletas.
    expect([CHAPTER_THEMES[3].hudPlate, CHAPTER_THEMES[4].hudPlate]).toContain(mid.hudPlate)
    expect([
      CHAPTER_THEMES[3].hudPlateStroke,
      CHAPTER_THEMES[4].hudPlateStroke,
    ]).toContain(mid.hudPlateStroke)
    expect(mid.hudInk).not.toBe(mixed.hudInk)
  })
})

describe('contraste dos temas de UI', () => {
  const chapters = [1, 2, 3, 4, 5, 6] as const

  it.each(chapters)('C%i: hudInk tem contraste >= 4.5:1 sobre scrim e placa', (id) => {
    const theme = CHAPTER_THEMES[id]
    expect(contrastRatio(theme.hudInk, theme.scrimColor)).toBeGreaterThanOrEqual(4.5)
    expect(contrastRatio(theme.hudInk, theme.hudPlate)).toBeGreaterThanOrEqual(4.5)
  })

  it.each(chapters)('C%i: hudInkDim tem contraste >= 3:1 sobre scrim', (id) => {
    const theme = CHAPTER_THEMES[id]
    expect(contrastRatio(theme.hudInkDim, theme.scrimColor)).toBeGreaterThanOrEqual(3)
  })

  it.each(chapters)('C%i: hudAccent e hudDanger são legíveis sobre scrim', (id) => {
    const theme = CHAPTER_THEMES[id]
    expect(contrastRatio(theme.hudAccent, theme.scrimColor)).toBeGreaterThanOrEqual(3)
    expect(contrastRatio(theme.hudDanger, theme.scrimColor)).toBeGreaterThanOrEqual(3)
  })

  it('scrim é claro em C1–C3 e escuro/azulado em C4–C6', () => {
    for (const id of [1, 2, 3]) {
      expect(relativeLuminance(CHAPTER_THEMES[id].scrimColor)).toBeGreaterThan(0.5)
    }
    for (const id of [4, 5, 6]) {
      const scrim = CHAPTER_THEMES[id].scrimColor
      expect(relativeLuminance(scrim)).toBeLessThan(0.1)
      // Azulado: canal azul dominante sobre vermelho/verde.
      expect(scrim & 0xff).toBeGreaterThan((scrim >> 16) & 0xff)
    }
  })

  it('C3↔C4: a UI escolhe uma paleta legível (não o cinza interpolado) e o scrim segue suave', () => {
    const mid = themeAt(2400)
    const mixed = blendThemes(CHAPTER_THEMES[3], CHAPTER_THEMES[4], 0.5)
    expect(mid.scrimColor).toBe(mixed.scrimColor)
    // hudInk nunca é o cinza do meio (contraste ~1:1 no blend linear).
    expect(contrastRatio(mixed.hudInk, mixed.scrimColor)).toBeLessThan(1.5)
    expect(contrastRatio(mid.hudInk, mid.scrimColor)).toBeGreaterThanOrEqual(4.5)
    expect(contrastRatio(mid.hudInkDim, mid.scrimColor)).toBeGreaterThanOrEqual(3)
    expect(contrastRatio(mid.hudAccent, mid.scrimColor)).toBeGreaterThanOrEqual(3)
    expect(contrastRatio(mid.hudDanger, mid.scrimColor)).toBeGreaterThanOrEqual(3)
    expect(contrastRatio(mid.hudInk, mid.hudPlate)).toBeGreaterThanOrEqual(4.5)
  })

  const blends: ReadonlyArray<readonly [string, number, number]> = [
    ['C1↔C2', 740, 860],
    ['C2↔C3', 1540, 1660],
    ['C3↔C4', 2340, 2460],
    ['C4↔C5', 3440, 3560],
    ['C5↔C6', 4940, 5060],
  ]

  it.each(blends)(
    '%s: contraste mínimo em toda a faixa de blend (passo de 0,25 m)',
    (_name, start, end) => {
      const min = {
        inkScrim: Infinity,
        dimScrim: Infinity,
        accentScrim: Infinity,
        dangerScrim: Infinity,
        inkPlate: Infinity,
      }
      const steps = Math.round((end - start) / 0.25)
      let sawBlend = false
      for (let i = 0; i <= steps; i += 1) {
        const meters = start + i * 0.25
        const blend = chapterBlendAt(meters)
        if (blend.t > 0 && blend.t < 1) sawBlend = true
        const theme = themeAt(meters)
        min.inkScrim = Math.min(min.inkScrim, contrastRatio(theme.hudInk, theme.scrimColor))
        min.dimScrim = Math.min(min.dimScrim, contrastRatio(theme.hudInkDim, theme.scrimColor))
        min.accentScrim = Math.min(
          min.accentScrim,
          contrastRatio(theme.hudAccent, theme.scrimColor),
        )
        min.dangerScrim = Math.min(
          min.dangerScrim,
          contrastRatio(theme.hudDanger, theme.scrimColor),
        )
        min.inkPlate = Math.min(min.inkPlate, contrastRatio(theme.hudInk, theme.hudPlate))
      }
      expect(sawBlend).toBe(true)
      expect(min.inkScrim).toBeGreaterThanOrEqual(4.5)
      expect(min.dimScrim).toBeGreaterThanOrEqual(3)
      expect(min.accentScrim).toBeGreaterThanOrEqual(3)
      expect(min.dangerScrim).toBeGreaterThanOrEqual(3)
      expect(min.inkPlate).toBeGreaterThanOrEqual(4.5)
    },
  )
})
