import { describe, expect, it } from 'vitest'
import {
  CLOUD_LOBE_LAYOUT,
  CROSS_MARGIN,
  NEBULA_BLOBS,
  PARALLAX_FAR_SPAN,
  PARALLAX_PROPS,
  SIDE_BAND_WIDTH,
  SIDE_SILHOUETTES,
  mirrorShape,
  propPoseAt,
  wrapSpan,
  type SilhouetteShape,
} from '../src/core/parallax-decor'
import { CHAPTER_THEMES, blendThemes, themeAt } from '../src/game/chapter-themes'

const WORLD_WIDTH = 540

function shapeBounds(shape: SilhouetteShape): { minX: number; maxX: number } {
  if (shape.kind === 'rect') {
    return { minX: shape.x, maxX: shape.x + shape.w }
  }
  if (shape.kind === 'poly') {
    const xs = shape.points.map((p) => p.x)
    return { minX: Math.min(...xs), maxX: Math.max(...xs) }
  }
  return { minX: Math.min(shape.x1, shape.x2), maxX: Math.max(shape.x1, shape.x2) }
}

describe('wrapSpan', () => {
  it('normaliza positivos, negativos e valores fora do span', () => {
    expect(wrapSpan(0, 100)).toBe(0)
    expect(wrapSpan(100, 100)).toBe(0)
    expect(wrapSpan(130, 100)).toBe(30)
    expect(wrapSpan(-30, 100)).toBe(70)
    expect(wrapSpan(-230, 100)).toBe(70)
  })

  it('é seguro com entradas inválidas', () => {
    expect(wrapSpan(Number.NaN, 100)).toBe(0)
    expect(wrapSpan(10, 0)).toBe(0)
    expect(wrapSpan(10, -5)).toBe(0)
    expect(wrapSpan(Number.POSITIVE_INFINITY, 100)).toBe(0)
  })
})

describe('silhuetas laterais', () => {
  it('C1 e C2 têm silhuetas; C3–C6 ficam limpos', () => {
    expect(SIDE_SILHOUETTES[1].length).toBeGreaterThan(4)
    expect(SIDE_SILHOUETTES[2].length).toBeGreaterThan(4)
    for (const chapter of [3, 4, 5, 6] as const) {
      expect(SIDE_SILHOUETTES[chapter]).toHaveLength(0)
    }
  })

  it('nunca invadem a faixa central do campo', () => {
    for (const chapter of [1, 2] as const) {
      for (const shape of SIDE_SILHOUETTES[chapter]) {
        const { minX, maxX } = shapeBounds(shape)
        const left = maxX <= SIDE_BAND_WIDTH + 1e-9
        const right = minX >= WORLD_WIDTH - SIDE_BAND_WIDTH - 1e-9
        expect(left || right).toBe(true)
        expect(shape.alpha).toBeGreaterThan(0)
        expect(shape.alpha).toBeLessThanOrEqual(0.25)
        expect(shape.y).toBeGreaterThanOrEqual(0)
        expect(shape.y).toBeLessThan(PARALLAX_FAR_SPAN)
      }
    }
  })

  it('espelha em torno do centro preservando a faixa lateral', () => {
    const left: SilhouetteShape = { kind: 'rect', y: 10, x: 4, w: 30, h: 50, alpha: 0.1 }
    const mirrored = mirrorShape(left, WORLD_WIDTH)
    expect(mirrored.kind).toBe('rect')
    if (mirrored.kind === 'rect') {
      expect(mirrored.x).toBe(WORLD_WIDTH - 4 - 30)
      expect(shapeBounds(mirrored).minX).toBeGreaterThanOrEqual(WORLD_WIDTH - SIDE_BAND_WIDTH)
    }
    const line: SilhouetteShape = {
      kind: 'line',
      y: 10,
      x1: 20,
      dy1: 0,
      x2: 90,
      dy2: 8,
      width: 1,
      alpha: 0.1,
    }
    const mirroredLine = mirrorShape(line, WORLD_WIDTH)
    if (mirroredLine.kind === 'line') {
      expect(mirroredLine.x1).toBe(WORLD_WIDTH - 20)
      expect(mirroredLine.x2).toBe(WORLD_WIDTH - 90)
    }
  })
})

describe('props da paralaxe', () => {
  it('distribui kite, water_tank e satellite pelos capítulos certos', () => {
    const byChapter = (chapter: number) =>
      PARALLAX_PROPS.filter((spec) => spec.chapter === chapter).map((spec) => spec.id)
    expect(byChapter(1)).toEqual(['kite', 'kite'])
    expect(byChapter(2)).toEqual(['water_tank', 'water_tank', 'kite', 'kite'])
    expect(byChapter(3)).toEqual([])
    expect(byChapter(4)).toEqual(['satellite'])
    expect(byChapter(5)).toEqual(['satellite'])
    expect(byChapter(6)).toEqual(['satellite'])
  })

  it('flutuantes ficam nas bordas; satélites de fundo são bem sutis', () => {
    for (const spec of PARALLAX_PROPS) {
      if (spec.mode === 'float') {
        expect(spec.alpha).toBeGreaterThanOrEqual(0.8)
        const left = spec.x <= SIDE_BAND_WIDTH
        const right = spec.x >= WORLD_WIDTH - SIDE_BAND_WIDTH
        expect(left || right).toBe(true)
        expect(spec.scale).toBeGreaterThan(0.2)
        expect(spec.scale).toBeLessThanOrEqual(0.5)
      } else {
        expect(spec.alpha).toBeLessThanOrEqual(0.35)
        expect(spec.alpha).toBeGreaterThan(0.1)
        expect(spec.cycleMs).toBeGreaterThanOrEqual(30_000)
        expect(spec.scale).toBeLessThanOrEqual(0.5)
      }
    }
  })

  it('propPoseAt é determinístico e mantém flutuantes nas laterais', () => {
    for (const spec of PARALLAX_PROPS.filter((item) => item.mode === 'float')) {
      const a = propPoseAt(spec, 500, 1234)
      const b = propPoseAt(spec, 500, 1234)
      expect(b).toEqual(a)
      expect(a.y).toBeGreaterThanOrEqual(0)
      expect(a.y).toBeLessThan(PARALLAX_FAR_SPAN)
      expect(a.alpha).toBeCloseTo(spec.alpha, 10)
      const left = a.x <= SIDE_BAND_WIDTH
      const right = a.x >= WORLD_WIDTH - SIDE_BAND_WIDTH
      expect(left || right).toBe(true)
      expect(Number.isFinite(a.rotation)).toBe(true)
    }
  })

  it('satélite atravessa devagar e repete a cada ciclo', () => {
    for (const spec of PARALLAX_PROPS.filter((item) => item.mode === 'cross')) {
      const start = propPoseAt(spec, 0, 0, WORLD_WIDTH)
      const end = propPoseAt(spec, 0, spec.cycleMs, WORLD_WIDTH)
      expect(end.x).toBeCloseTo(start.x, 8)
      expect(end.y).toBeGreaterThan(spec.y - spec.bobY - 1e-9)
      expect(end.y).toBeLessThan(spec.y + spec.bobY + 1e-9)
      expect(Number.isFinite(end.rotation)).toBe(true)

      // A travessia cobre a tela com margem dos dois lados ao longo do ciclo.
      const xs: number[] = []
      for (let i = 0; i <= 8; i += 1) {
        xs.push(propPoseAt(spec, 0, (spec.cycleMs * i) / 8, WORLD_WIDTH).x)
      }
      const minX = Math.min(...xs)
      const maxX = Math.max(...xs)
      expect(minX).toBeLessThan(0)
      expect(maxX).toBeGreaterThan(WORLD_WIDTH)
      expect(minX).toBeGreaterThanOrEqual(-CROSS_MARGIN - 1e-6)
      expect(maxX).toBeLessThanOrEqual(WORLD_WIDTH + CROSS_MARGIN + 1e-6)
    }
  })

  it('propPoseAt tolera entradas inválidas', () => {
    for (const spec of PARALLAX_PROPS) {
      const pose = propPoseAt(
        spec,
        Number.NaN,
        Number.NaN,
        Number.NaN,
      )
      expect(Number.isFinite(pose.x)).toBe(true)
      expect(Number.isFinite(pose.y)).toBe(true)
      expect(Number.isFinite(pose.rotation)).toBe(true)
      expect(pose.alpha).toBeGreaterThanOrEqual(0)
      expect(pose.alpha).toBeLessThanOrEqual(1)
    }
  })
})

describe('nuvens e nebulosa', () => {
  it('os lobos de nuvem são positivos e finitos', () => {
    expect(CLOUD_LOBE_LAYOUT.length).toBeGreaterThanOrEqual(4)
    for (const lobe of CLOUD_LOBE_LAYOUT) {
      expect(lobe.r).toBeGreaterThan(0)
      expect(Number.isFinite(lobe.dx)).toBe(true)
      expect(Number.isFinite(lobe.dy)).toBe(true)
    }
  })

  it('as manchas de nebulosa são bem sutis e ficam no céu', () => {
    expect(NEBULA_BLOBS.length).toBeGreaterThan(0)
    for (const blob of NEBULA_BLOBS) {
      expect(blob.alpha).toBeGreaterThan(0)
      expect(blob.alpha).toBeLessThanOrEqual(0.06)
      expect(blob.x).toBeGreaterThanOrEqual(0)
      expect(blob.x).toBeLessThanOrEqual(WORLD_WIDTH)
      expect(blob.y).toBeGreaterThanOrEqual(0)
      expect(blob.y).toBeLessThan(PARALLAX_FAR_SPAN)
      expect(blob.r).toBeGreaterThan(0)
    }
  })
})

describe('tema do capítulo para a paralaxe', () => {
  it('cada capítulo declara seu chapterId', () => {
    for (const id of [1, 2, 3, 4, 5, 6] as const) {
      expect(CHAPTER_THEMES[id].chapterId).toBe(id)
    }
  })

  it('blend troca o cenário no meio da transição, como o anel do planeta', () => {
    const street = CHAPTER_THEMES[1]
    const roofs = CHAPTER_THEMES[2]
    expect(blendThemes(street, roofs, 0).chapterId).toBe(1)
    expect(blendThemes(street, roofs, 0.49).chapterId).toBe(1)
    expect(blendThemes(street, roofs, 0.5).chapterId).toBe(2)
    expect(blendThemes(street, roofs, 1).chapterId).toBe(2)
    expect(themeAt(140).chapterId).toBe(1)
    expect(themeAt(750).chapterId).toBe(3)
    expect(themeAt(2200).chapterId).toBe(6)
  })
})
