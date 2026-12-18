import { describe, expect, it } from 'vitest'
import { TRAILS } from '../src/core/cosmetics'
import { contrastRatio } from '../src/core/pop-contrast'
import {
  TRAIL_PREVIEW_BACKDROP,
  TRAIL_PREVIEW_MIN_CONTRAST,
  trailPreviewNeedsLightOutline,
} from '../src/core/trail-preview'
import { PALETTE } from '../src/game/palette'
import { TRAIL_STYLES, trailColorFor } from '../src/ui/trail'

describe('contraste das prévias de rastro na loja', () => {
  it('usa o azul-marinho da paleta como fundo do tile', () => {
    expect(TRAIL_PREVIEW_BACKDROP).toBe(PALETTE.inkNavy)
  })

  it('cada rastro é legível sobre o tile navy (contorno para o classic)', () => {
    expect(TRAILS).toHaveLength(5)
    for (const trail of TRAILS) {
      const style = TRAIL_STYLES[trail.id]
      expect(style).toBeDefined()
      if (!style) continue
      const needsOutline = trailPreviewNeedsLightOutline(style.colors, TRAIL_PREVIEW_BACKDROP)
      expect(needsOutline).toBe(trail.id === 'classic')

      for (let i = 0; i < style.colors.length; i += 1) {
        const color = trailColorFor(style, i)
        const visible =
          contrastRatio(color, TRAIL_PREVIEW_BACKDROP) >= TRAIL_PREVIEW_MIN_CONTRAST ||
          needsOutline
        expect(visible).toBe(true)
      }
    }
  })

  it('rastros claros têm contraste alto direto no navy', () => {
    for (const id of ['chalk', 'sparks', 'sunset', 'stardust'] as const) {
      const style = TRAIL_STYLES[id]
      for (const color of style.colors) {
        expect(contrastRatio(color, TRAIL_PREVIEW_BACKDROP)).toBeGreaterThanOrEqual(
          TRAIL_PREVIEW_MIN_CONTRAST,
        )
      }
    }
  })

  it('entradas inválidas pedem contorno por segurança', () => {
    expect(trailPreviewNeedsLightOutline([])).toBe(true)
    expect(trailPreviewNeedsLightOutline([Number.NaN])).toBe(true)
  })
})
