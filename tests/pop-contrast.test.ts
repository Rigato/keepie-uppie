import { describe, expect, it } from 'vitest'
import {
  contrastRatio,
  MIN_POP_CONTRAST,
  parsePopColor,
  POP_DARK_BACKGROUND,
  POP_INK,
  POP_CREAM,
  POP_LIGHT_BACKGROUND,
  popColors,
  POPUP_BASE_COLORS,
  popupBaseColor,
  popupColorsFor,
  popupFillFor,
  relativeLuminance,
  type PopupKind,
} from '../src/core/pop-contrast'

const HEX = /^#[0-9a-f]{6}$/
const MEDALS: PopupKind[] = ['bronze', 'silver', 'gold']
const ALL_KINDS = Object.keys(POPUP_BASE_COLORS) as PopupKind[]

function bgFor(dark: boolean): string {
  return dark ? POP_DARK_BACKGROUND : POP_LIGHT_BACKGROUND
}

describe('helpers puros de cor', () => {
  it('normaliza #rrggbb, #rgb, 0xrrggbb e número 0xRRGGBB', () => {
    expect(parsePopColor('#F5C542')).toBe('#f5c542')
    expect(parsePopColor(' #f5c542 ')).toBe('#f5c542')
    expect(parsePopColor('#abc')).toBe('#aabbcc')
    expect(parsePopColor('0xf5c542')).toBe('#f5c542')
    expect(parsePopColor(0xf5c542)).toBe('#f5c542')
    expect(parsePopColor(0x000000)).toBe('#000000')
  })

  it('rejeita entradas inválidas', () => {
    expect(parsePopColor('not-a-color')).toBeNull()
    expect(parsePopColor('#12')).toBeNull()
    expect(parsePopColor(Number.NaN)).toBeNull()
    expect(parsePopColor(Number.POSITIVE_INFINITY)).toBeNull()
  })

  it('luminância e contraste WCAG seguem a definição (preto x branco = 21)', () => {
    expect(relativeLuminance('#000000')).toBe(0)
    expect(relativeLuminance('#ffffff')).toBeCloseTo(1, 6)
    expect(relativeLuminance(0xffffff)).toBeCloseTo(1, 6)
    expect(contrastRatio('#000000', '#ffffff')).toBeCloseTo(21, 5)
    expect(contrastRatio('#ffffff', '#000000')).toBeCloseTo(21, 5)
    expect(contrastRatio('#777777', '#777777')).toBeCloseTo(1, 6)
    expect(contrastRatio('inválida', '#ffffff')).toBe(1)
  })

  it('string e número produzem o mesmo resultado', () => {
    expect(popColors(0xf5c542, true)).toEqual(popColors('#f5c542', true))
    expect(popColors(0x13233a, false)).toEqual(popColors('#13233a', false))
  })
})

describe('medalhas em fundo claro e escuro', () => {
  for (const dark of [false, true]) {
    for (const medal of MEDALS) {
      it(`${medal} em fundo ${dark ? 'escuro' : 'claro'} tem contraste >= 4.5 e stroke oposto`, () => {
        const out = popupColorsFor(medal, dark)
        expect(out.fill).toMatch(HEX)
        expect(out.stroke).toMatch(HEX)
        expect(contrastRatio(out.fill, bgFor(dark))).toBeGreaterThanOrEqual(MIN_POP_CONTRAST)
        if (dark) {
          expect(relativeLuminance(out.fill)).toBeGreaterThan(relativeLuminance(out.stroke))
        } else {
          expect(relativeLuminance(out.fill)).toBeLessThan(relativeLuminance(out.stroke))
        }
        expect(contrastRatio(out.fill, out.stroke)).toBeGreaterThanOrEqual(MIN_POP_CONTRAST)
      })
    }
  }

  it('preserva a identidade quando a cor base já tem contraste suficiente', () => {
    // Ouro #f5c542 já contrasta bem no regime escuro.
    expect(popupFillFor('gold', true)).toBe(POPUP_BASE_COLORS.gold)
    expect(popColors(POPUP_BASE_COLORS.gold, true).fill).toBe(POPUP_BASE_COLORS.gold)
  })

  it('classe bounceFloor usa o azul-cobalto base e atinge contraste nos dois regimes', () => {
    expect(POPUP_BASE_COLORS.bounceFloor).toBe('#2e86de')
    for (const dark of [false, true]) {
      const out = popupColorsFor('bounceFloor', dark)
      expect(out.fill).toMatch(HEX)
      expect(contrastRatio(out.fill, bgFor(dark))).toBeGreaterThanOrEqual(MIN_POP_CONTRAST)
    }
  })
})

describe('popup escuro em fundo escuro', () => {
  it('corrige tinta escura que sumiria no céu escuro', () => {
    const original = POP_INK
    const out = popColors(original, true)
    expect(out.fill).not.toBe(original)
    expect(relativeLuminance(out.fill)).toBeGreaterThan(relativeLuminance(original))
    expect(contrastRatio(out.fill, POP_DARK_BACKGROUND)).toBeGreaterThanOrEqual(MIN_POP_CONTRAST)
    // Preenchimento claro ganha contorno escuro (luminância oposta).
    expect(relativeLuminance(out.stroke)).toBeLessThan(relativeLuminance(out.fill))
  })

  it('caso BRONZE! da transição de capítulo não some no escuro', () => {
    const lightBronze = popupFillFor('bronze', false)
    const onDark = popColors(lightBronze, true)
    expect(contrastRatio(onDark.fill, POP_DARK_BACKGROUND)).toBeGreaterThanOrEqual(MIN_POP_CONTRAST)
  })
})

describe('popup claro em fundo claro', () => {
  it('corrige creme que sumiria no céu claro', () => {
    const original = POP_CREAM
    const out = popColors(original, false)
    expect(out.fill).not.toBe(original)
    expect(relativeLuminance(out.fill)).toBeLessThan(relativeLuminance(original))
    expect(contrastRatio(out.fill, POP_LIGHT_BACKGROUND)).toBeGreaterThanOrEqual(MIN_POP_CONTRAST)
    // Preenchimento escuro ganha contorno creme (luminância oposta).
    expect(relativeLuminance(out.stroke)).toBeGreaterThan(relativeLuminance(out.fill))
  })

  it('entradas inválidas caem para tinta no claro e creme no escuro', () => {
    expect(popColors('???', false).fill).toBe(POP_INK)
    expect(popColors('???', true).fill).toBe(POP_CREAM)
  })
})

describe('todas as classes de popup', () => {
  for (const dark of [false, true]) {
    it(`todas atingem contraste mínimo no regime ${dark ? 'escuro' : 'claro'}`, () => {
      for (const kind of ALL_KINDS) {
        expect(popupBaseColor(kind)).toMatch(HEX)
        const out = popupColorsFor(kind, dark)
        expect(out.fill).toMatch(HEX)
        expect(out.stroke).toMatch(HEX)
        expect(contrastRatio(out.fill, bgFor(dark))).toBeGreaterThanOrEqual(MIN_POP_CONTRAST)
        const fillLum = relativeLuminance(out.fill)
        const strokeLum = relativeLuminance(out.stroke)
        if (dark) expect(fillLum).toBeGreaterThan(strokeLum)
        else expect(fillLum).toBeLessThan(strokeLum)
      }
    })
  }

  it('cores próprias do popLabel também são garantidas nos dois regimes', () => {
    const samples = ['#0b7a70', '#c23a3a', '#c25612', '#9a6a06', '#050a14', '#ffd66b', 0xff5a4e, 0xffffff]
    for (const color of samples) {
      for (const dark of [false, true]) {
        const out = popColors(color, dark)
        expect(out.fill).toMatch(HEX)
        expect(out.stroke).toMatch(HEX)
        expect(contrastRatio(out.fill, bgFor(dark))).toBeGreaterThanOrEqual(MIN_POP_CONTRAST)
      }
    }
  })
})
