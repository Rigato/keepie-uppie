import { describe, expect, it } from 'vitest'
import {
  CLOUD_LOBE_LAYOUT,
  CROSS_MARGIN,
  KITE_LINE_ALPHA,
  KITE_LINE_SEGMENTS,
  NEBULA_BLOBS,
  PARALLAX_FAR_SPAN,
  PARALLAX_PROPS,
  SIDE_BAND_WIDTH,
  SIDE_SILHOUETTES,
  SKYLINE_ALPHA,
  SKYLINE_LEFT_HEIGHT,
  SKYLINE_RIGHT_HEIGHT,
  SKYLINE_SCROLL_RATE,
  SKYLINE_WIDTH,
  kiteLineCurve,
  kiteLinePoints,
  mirrorShape,
  propPoseAt,
  skylineVerticalOffset,
  skylineVisibility,
  wrapSpan,
  type FloatingPropSpec,
  type SilhouetteShape,
} from '../src/core/parallax-decor'
import { CHAPTER_THEMES, blendThemes, themeAt } from '../src/game/chapter-themes'
import { TUNING } from '../src/game/tuning'

const WORLD_WIDTH = 540
const camAtMeters = (meters: number): number => -meters * TUNING.physics.pxPerMeter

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
  it('foram aposentadas: C1–C6 usam faixas PNG, sem formas procedurais soltas', () => {
    for (const chapter of [1, 2, 3, 4, 5, 6] as const) {
      expect(SIDE_SILHOUETTES[chapter]).toHaveLength(0)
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

describe('skyline integrado', () => {
  it('preserva o aspect nativo e mantém o corredor central livre (> 300 u)', () => {
    expect(SKYLINE_WIDTH).toBeGreaterThanOrEqual(112)
    expect(SKYLINE_WIDTH).toBeLessThanOrEqual(120)
    expect(SKYLINE_LEFT_HEIGHT).toBeCloseTo((844 / 180) * SKYLINE_WIDTH, 6)
    expect(SKYLINE_RIGHT_HEIGHT).toBeCloseTo((801 / 180) * SKYLINE_WIDTH, 6)
    expect(SKYLINE_LEFT_HEIGHT).toBeGreaterThan(SKYLINE_RIGHT_HEIGHT)
    const corridor = WORLD_WIDTH - SKYLINE_WIDTH * 2
    expect(corridor).toBeGreaterThan(300)
    expect(SKYLINE_ALPHA).toBeGreaterThanOrEqual(0.68)
    expect(SKYLINE_ALPHA).toBeLessThanOrEqual(0.78)
  })

  it('desce naturalmente conforme a câmera sobe, sem descer abaixo de 0 m', () => {
    expect(skylineVerticalOffset(0)).toBe(0)
    expect(skylineVerticalOffset(320)).toBe(0)
    expect(skylineVerticalOffset(-500)).toBeCloseTo(500 * SKYLINE_SCROLL_RATE, 10)
    expect(skylineVerticalOffset(Number.NaN)).toBe(0)
    expect(skylineVerticalOffset(Number.NEGATIVE_INFINITY)).toBe(0)
  })

  it('calibração: 1 em 0/300/350 m, fade em ~415–535 m e 0 em ~550 m', () => {
    expect(skylineVisibility(0)).toBe(1)
    expect(skylineVisibility(120)).toBe(1)

    // 300 m: offset 300 u → ~235 u superiores visíveis, alpha cheio.
    expect(skylineVerticalOffset(camAtMeters(300))).toBeCloseTo(300, 8)
    expect(skylineVisibility(camAtMeters(300))).toBe(1)
    // 350 m: offset 350 u → ~185 u superiores (telhados/caixas de C2), alpha cheio.
    expect(skylineVerticalOffset(camAtMeters(350))).toBeCloseTo(350, 8)
    expect(skylineVisibility(camAtMeters(350))).toBe(1)

    // Fade nos últimos 120 u de offset (~415–535 m).
    const at470 = skylineVisibility(camAtMeters(470))
    expect(at470).toBeGreaterThan(0)
    expect(at470).toBeLessThan(1)
    expect(skylineVisibility(camAtMeters(550))).toBe(0)
    expect(skylineVisibility(Number.NaN)).toBe(1)

    // Monotônica: quanto mais alto (cameraY menor), menor a visibilidade.
    let previous = 1
    for (let meters = 0; meters <= 600; meters += 25) {
      const visibility = skylineVisibility(camAtMeters(meters))
      expect(visibility).toBeLessThanOrEqual(previous + 1e-12)
      expect(visibility).toBeGreaterThanOrEqual(0)
      expect(visibility).toBeLessThanOrEqual(1)
      previous = visibility
    }
  })
})

describe('props da paralaxe', () => {
  it('distribui kite e satellite pelos capítulos certos (sem water_tank flutuante)', () => {
    const byChapter = (chapter: number) =>
      PARALLAX_PROPS.filter((spec) => spec.chapter === chapter).map((spec) => spec.id)
    expect(byChapter(1)).toEqual(['kite', 'kite'])
    expect(byChapter(2)).toEqual(['kite', 'kite'])
    expect(byChapter(3)).toEqual([])
    expect(byChapter(4)).toEqual(['satellite'])
    expect(byChapter(5)).toEqual(['satellite'])
    expect(byChapter(6)).toEqual(['satellite'])
    expect(PARALLAX_PROPS.some((spec) => (spec.id as string) === 'water_tank')).toBe(false)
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
    const floats = PARALLAX_PROPS.filter(
      (item): item is FloatingPropSpec => item.mode === 'float',
    )
    for (const spec of floats) {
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

  it('acompanha o skyline em C1/C2 e some suavemente até ~550 m', () => {
    const floats = PARALLAX_PROPS.filter(
      (item): item is FloatingPropSpec => item.mode === 'float',
    )
    for (const spec of floats) {
      const atStart = propPoseAt(spec, 0, 800)
      const at300 = propPoseAt(spec, camAtMeters(300), 800)
      const at350 = propPoseAt(spec, camAtMeters(350), 800)
      const at470 = propPoseAt(spec, camAtMeters(470), 800)
      const at550 = propPoseAt(spec, camAtMeters(550), 800)

      expect(at300.y - atStart.y).toBeCloseTo(skylineVerticalOffset(camAtMeters(300)), 8)
      expect(at350.y - atStart.y).toBeCloseTo(skylineVerticalOffset(camAtMeters(350)), 8)
      // 300 m e 350 m ainda com alpha cheio (C2 ROOFS visível).
      expect(at300.alpha).toBeCloseTo(atStart.alpha, 8)
      expect(at350.alpha).toBeCloseTo(atStart.alpha, 8)
      // Fade nos últimos 120 u (~415–535 m).
      expect(at470.alpha).toBeGreaterThan(0)
      expect(at470.alpha).toBeLessThan(atStart.alpha)
      expect(at550.alpha).toBe(0)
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
      const pose = propPoseAt(spec, Number.NaN, Number.NaN, Number.NaN)
      expect(Number.isFinite(pose.x)).toBe(true)
      expect(Number.isFinite(pose.y)).toBe(true)
      expect(Number.isFinite(pose.rotation)).toBe(true)
      expect(pose.alpha).toBeGreaterThanOrEqual(0)
      expect(pose.alpha).toBeLessThanOrEqual(1)
    }
  })
})

describe('linha curva das pipas', () => {
  const kites = PARALLAX_PROPS.filter(
    (item): item is FloatingPropSpec => item.mode === 'float' && item.id === 'kite',
  )

  it('sai da base da pipa e ancora na faixa lateral sem invadir o centro', () => {
    expect(kites.length).toBeGreaterThan(0)
    for (const spec of kites) {
      const pose = propPoseAt(spec, 0, 0)
      const curve = kiteLineCurve(spec, pose, 0)
      expect(curve).not.toBeNull()
      if (!curve) continue

      const sideIsLeft = spec.x < WORLD_WIDTH / 2
      expect(curve.side).toBe(sideIsLeft ? -1 : 1)
      expect(curve.alpha).toBeCloseTo(KITE_LINE_ALPHA, 8)
      expect(curve.alpha).toBeGreaterThanOrEqual(0.28)
      expect(curve.alpha).toBeLessThanOrEqual(0.4)
      expect(curve.endY).toBeGreaterThan(curve.startY)

      const points = [curve.startX, curve.controlX, curve.endX]
      for (const x of points) {
        if (sideIsLeft) {
          expect(x).toBeGreaterThanOrEqual(0)
          expect(x).toBeLessThanOrEqual(SIDE_BAND_WIDTH)
        } else {
          expect(x).toBeGreaterThanOrEqual(WORLD_WIDTH - SIDE_BAND_WIDTH)
          expect(x).toBeLessThanOrEqual(WORLD_WIDTH)
        }
      }

      const samples = kiteLinePoints(curve)
      expect(samples).toHaveLength(KITE_LINE_SEGMENTS + 1)
      expect(samples[0]?.x).toBeCloseTo(curve.startX, 8)
      expect(samples[0]?.y).toBeCloseTo(curve.startY, 8)
      expect(samples[samples.length - 1]?.x).toBeCloseTo(curve.endX, 8)
      expect(samples[samples.length - 1]?.y).toBeCloseTo(curve.endY, 8)
    }
  })

  it('acompanha o fade do skyline: cheia em 300/350 m, suave em ~470 m e some em ~550 m', () => {
    for (const spec of kites) {
      const pose350 = propPoseAt(spec, camAtMeters(350), 0)
      const curve350 = kiteLineCurve(spec, pose350, camAtMeters(350))
      expect(curve350).not.toBeNull()
      if (curve350) expect(curve350.alpha).toBeCloseTo(KITE_LINE_ALPHA, 8)

      const pose470 = propPoseAt(spec, camAtMeters(470), 0)
      const curve470 = kiteLineCurve(spec, pose470, camAtMeters(470))
      expect(curve470).not.toBeNull()
      if (curve470) {
        expect(curve470.alpha).toBeLessThan(KITE_LINE_ALPHA)
        expect(curve470.alpha).toBeGreaterThan(0)
      }

      const at550 = propPoseAt(spec, camAtMeters(550), 0)
      expect(kiteLineCurve(spec, at550, camAtMeters(550))).toBeNull()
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
