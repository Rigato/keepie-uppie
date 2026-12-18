import { clamp } from './math'

/**
 * Layout puro da paralaxe temática (Onda 5 / B5.1).
 *
 * Tudo aqui é determinístico e sem Phaser/DOM: silhuetas laterais dos
 * capítulos clareados (`C1 STREET`, `C2 ROOFS`), posições/escala dos props PNG
 * (`kite`, `water_tank`, `satellite`), lobos das nuvens em camadas e manchas
 * de nebulosa do cosmos. A regra de ouro é manter a faixa central livre: as
 * silhuetas e props flutuantes vivem nas bordas laterais; só o satélite de
 * fundo atravessa devagar e com alpha bem baixo.
 */

export type DecorChapter = 1 | 2 | 3 | 4 | 5 | 6

export const PARALLAX_FAR_SPAN = 760
export const PARALLAX_NEAR_SPAN = 560
/** Largura máxima da faixa lateral onde silhuetas/props flutuantes podem viver. */
export const SIDE_BAND_WIDTH = 104
/** Margem além da tela por onde o satélite entra/sai na travessia. */
export const CROSS_MARGIN = 90

/** `wrap` resiliente a valores negativos e inválidos (span deve ser > 0). */
export function wrapSpan(value: number, span: number): number {
  if (!Number.isFinite(value) || !Number.isFinite(span) || span <= 0) return 0
  return ((value % span) + span) % span
}

export type SilhouetteTone = 'ink' | 'terracotta'

interface SilhouetteBase {
  /** Altura-âncora (0..PARALLAX_FAR_SPAN) usada no wrap vertical. */
  y: number
  alpha: number
  tone?: SilhouetteTone
}

export interface SilhouetteRect extends SilhouetteBase {
  kind: 'rect'
  x: number
  /** y é o topo do retângulo; h desce a partir dele. */
  w: number
  h: number
}

export interface SilhouettePoly extends SilhouetteBase {
  kind: 'poly'
  /** Pontos com x absoluto e dy relativo à âncora `y`. */
  points: readonly { x: number; dy: number }[]
}

export interface SilhouetteLine extends SilhouetteBase {
  kind: 'line'
  x1: number
  dy1: number
  x2: number
  dy2: number
  width: number
}

export type SilhouetteShape = SilhouetteRect | SilhouettePoly | SilhouetteLine

/** Espelha uma silhueta em torno do centro do mundo (x → largura - x). */
export function mirrorShape(shape: SilhouetteShape, worldWidth: number): SilhouetteShape {
  if (shape.kind === 'rect') {
    return { ...shape, x: worldWidth - shape.x - shape.w }
  }
  if (shape.kind === 'poly') {
    return {
      ...shape,
      points: shape.points.map((point) => ({ x: worldWidth - point.x, dy: point.dy })),
    }
  }
  return { ...shape, x1: worldWidth - shape.x1, x2: worldWidth - shape.x2 }
}

function bothSides(left: readonly SilhouetteShape[], worldWidth: number): SilhouetteShape[] {
  return [...left, ...left.map((shape) => mirrorShape(shape, worldWidth))]
}

/** Lado esquerdo do C1 STREET: lajes, beirais, postes e fios curtos. */
const STREET_LEFT: readonly SilhouetteShape[] = [
  { kind: 'rect', y: 40, x: -12, w: 78, h: 142, alpha: 0.075 },
  { kind: 'rect', y: 382, x: -12, w: 66, h: 156, alpha: 0.06 },
  { kind: 'rect', y: 636, x: -12, w: 90, h: 118, alpha: 0.07 },
  { kind: 'rect', y: 174, x: 0, w: 86, h: 7, alpha: 0.11 },
  { kind: 'rect', y: 530, x: 0, w: 74, h: 6, alpha: 0.09 },
  { kind: 'rect', y: 746, x: 0, w: 96, h: 7, alpha: 0.1 },
  { kind: 'rect', y: 226, x: 28, w: 5, h: 176, alpha: 0.1 },
  { kind: 'rect', y: 256, x: 18, w: 26, h: 4, alpha: 0.1 },
  { kind: 'rect', y: 592, x: 42, w: 5, h: 150, alpha: 0.09 },
  { kind: 'rect', y: 620, x: 32, w: 24, h: 4, alpha: 0.09 },
  { kind: 'line', y: 258, x1: 30, dy1: 0, x2: 96, dy2: 24, width: 1.4, alpha: 0.09 },
  { kind: 'line', y: 266, x1: 30, dy1: 0, x2: 88, dy2: 20, width: 1.2, alpha: 0.07 },
  { kind: 'line', y: 622, x1: 44, dy1: 0, x2: 98, dy2: 18, width: 1.3, alpha: 0.08 },
  { kind: 'line', y: 630, x1: 44, dy1: 0, x2: 92, dy2: 16, width: 1.1, alpha: 0.06 },
  { kind: 'line', y: 606, x1: 44, dy1: 0, x2: 6, dy2: 16, width: 1.2, alpha: 0.07 },
]

/** Lado esquerdo do C2 ROOFS: telhados terracota, platibandas e antenas. */
const ROOFS_LEFT: readonly SilhouetteShape[] = [
  { kind: 'rect', y: 76, x: -12, w: 82, h: 132, alpha: 0.06 },
  { kind: 'rect', y: 404, x: -12, w: 70, h: 128, alpha: 0.055 },
  { kind: 'rect', y: 700, x: -12, w: 94, h: 96, alpha: 0.065 },
  {
    kind: 'poly',
    y: 76,
    points: [
      { x: -12, dy: 0 },
      { x: 90, dy: 0 },
      { x: 40, dy: -58 },
    ],
    alpha: 0.2,
    tone: 'terracotta',
  },
  {
    kind: 'poly',
    y: 404,
    points: [
      { x: -12, dy: 0 },
      { x: 74, dy: 0 },
      { x: 30, dy: -48 },
    ],
    alpha: 0.17,
    tone: 'terracotta',
  },
  {
    kind: 'poly',
    y: 700,
    points: [
      { x: -12, dy: 0 },
      { x: 104, dy: 0 },
      { x: 48, dy: -68 },
    ],
    alpha: 0.19,
    tone: 'terracotta',
  },
  { kind: 'rect', y: 74, x: 0, w: 88, h: 6, alpha: 0.16, tone: 'terracotta' },
  { kind: 'rect', y: 402, x: 0, w: 72, h: 5, alpha: 0.14, tone: 'terracotta' },
  { kind: 'rect', y: 698, x: 0, w: 100, h: 6, alpha: 0.15, tone: 'terracotta' },
  { kind: 'line', y: 18, x1: 58, dy1: 0, x2: 58, dy2: 42, width: 1.8, alpha: 0.11 },
  { kind: 'line', y: 30, x1: 48, dy1: 0, x2: 68, dy2: 0, width: 1.4, alpha: 0.1 },
  { kind: 'line', y: 38, x1: 51, dy1: 0, x2: 65, dy2: 0, width: 1.2, alpha: 0.09 },
  { kind: 'line', y: 346, x1: 44, dy1: 0, x2: 44, dy2: 38, width: 1.6, alpha: 0.1 },
  { kind: 'line', y: 356, x1: 35, dy1: 0, x2: 53, dy2: 0, width: 1.2, alpha: 0.09 },
  { kind: 'line', y: 320, x1: 20, dy1: 0, x2: 96, dy2: 16, width: 1.2, alpha: 0.07 },
  { kind: 'line', y: 580, x1: 26, dy1: 0, x2: 92, dy2: 12, width: 1.1, alpha: 0.06 },
]

/** Silhuetas laterais por capítulo (C3–C6 não usam silhuetas laterais). */
export const SIDE_SILHOUETTES: Readonly<Record<DecorChapter, readonly SilhouetteShape[]>> = {
  1: bothSides(STREET_LEFT, 540),
  2: bothSides(ROOFS_LEFT, 540),
  3: [],
  4: [],
  5: [],
  6: [],
}

export type ParallaxPropId = 'kite' | 'water_tank' | 'satellite'

export interface FloatingPropSpec {
  mode: 'float'
  chapter: DecorChapter
  id: ParallaxPropId
  x: number
  y: number
  scale: number
  alpha: number
  /** Oscilação lateral (u). */
  swayX: number
  /** Oscilação vertical de flutuação (u). */
  bobY: number
  /** Frequência da flutuação (rad/ms). */
  speedRadPerMs: number
  /** Inclinação máxima (rad). */
  swayRotation: number
  phase: number
}

export interface CrossingPropSpec {
  mode: 'cross'
  chapter: DecorChapter
  id: 'satellite'
  y: number
  scale: number
  alpha: number
  /** Tempo de uma travessia completa da tela (ms). */
  cycleMs: number
  /** Fase inicial 0..1. */
  phase: number
  bobY: number
  tilt: number
}

export type ParallaxPropSpec = FloatingPropSpec | CrossingPropSpec

function rightX(x: number): number {
  return 540 - x
}

/**
 * Props PNG por capítulo. `C1`: pipas nas laterais; `C2`: caixas d'água nas
 * lajes + pipas; `C4–C6`: satélite atravessando devagar no fundo, bem sutil.
 * `C3` fica só com nuvens em camadas.
 */
export const PARALLAX_PROPS: readonly ParallaxPropSpec[] = Object.freeze([
  {
    mode: 'float',
    chapter: 1,
    id: 'kite',
    x: 74,
    y: 150,
    scale: 0.3,
    alpha: 0.92,
    swayX: 8,
    bobY: 6,
    speedRadPerMs: 0.0011,
    swayRotation: 0.14,
    phase: 0.4,
  },
  {
    mode: 'float',
    chapter: 1,
    id: 'kite',
    x: rightX(74),
    y: 430,
    scale: 0.26,
    alpha: 0.86,
    swayX: 7,
    bobY: 5,
    speedRadPerMs: 0.0009,
    swayRotation: 0.12,
    phase: 2.4,
  },
  {
    mode: 'float',
    chapter: 2,
    id: 'water_tank',
    x: 70,
    y: 230,
    scale: 0.36,
    alpha: 0.9,
    swayX: 0,
    bobY: 1.4,
    speedRadPerMs: 0.0006,
    swayRotation: 0.012,
    phase: 1.1,
  },
  {
    mode: 'float',
    chapter: 2,
    id: 'water_tank',
    x: rightX(70),
    y: 560,
    scale: 0.32,
    alpha: 0.86,
    swayX: 0,
    bobY: 1.2,
    speedRadPerMs: 0.0007,
    swayRotation: 0.01,
    phase: 3.0,
  },
  {
    mode: 'float',
    chapter: 2,
    id: 'kite',
    x: 66,
    y: 420,
    scale: 0.26,
    alpha: 0.85,
    swayX: 7,
    bobY: 5,
    speedRadPerMs: 0.001,
    swayRotation: 0.13,
    phase: 0.7,
  },
  {
    mode: 'float',
    chapter: 2,
    id: 'kite',
    x: rightX(66),
    y: 140,
    scale: 0.28,
    alpha: 0.88,
    swayX: 7,
    bobY: 5,
    speedRadPerMs: 0.0012,
    swayRotation: 0.14,
    phase: 4.1,
  },
  {
    mode: 'cross',
    chapter: 4,
    id: 'satellite',
    y: 270,
    scale: 0.38,
    alpha: 0.32,
    cycleMs: 52_000,
    phase: 0.15,
    bobY: 5,
    tilt: -0.06,
  },
  {
    mode: 'cross',
    chapter: 5,
    id: 'satellite',
    y: 300,
    scale: 0.3,
    alpha: 0.24,
    cycleMs: 78_000,
    phase: 0.6,
    bobY: 5,
    tilt: 0.08,
  },
  {
    mode: 'cross',
    chapter: 6,
    id: 'satellite',
    y: 240,
    scale: 0.28,
    alpha: 0.22,
    cycleMs: 90_000,
    phase: 0.35,
    bobY: 4,
    tilt: -0.05,
  },
])

export interface PropPose {
  x: number
  y: number
  rotation: number
  alpha: number
}

/**
 * Pose determinística de um prop no instante `timeMs`. Flutuantes oscilam na
 * borda e dão a volta no span da paralaxe; o satélite atravessa a tela de
 * `-CROSS_MARGIN` a `largura + CROSS_MARGIN` ao longo de `cycleMs`.
 */
export function propPoseAt(
  spec: ParallaxPropSpec,
  cameraY: number,
  timeMs: number,
  worldWidth: number = 540,
): PropPose {
  const t = Number.isFinite(timeMs) ? timeMs : 0
  const cam = Number.isFinite(cameraY) ? cameraY : 0
  const width = Number.isFinite(worldWidth) && worldWidth > 0 ? worldWidth : 540
  const alpha = clamp(spec.alpha, 0, 1)

  if (spec.mode === 'cross') {
    const cycle = Number.isFinite(spec.cycleMs) && spec.cycleMs > 0 ? spec.cycleMs : 1
    const progress = wrapSpan(t / cycle + spec.phase, 1)
    return {
      x: -CROSS_MARGIN + progress * (width + CROSS_MARGIN * 2),
      y: spec.y + Math.sin(t * 0.0008 + spec.phase * Math.PI * 2) * spec.bobY,
      rotation: spec.tilt + Math.sin(t * 0.0006 + spec.phase * 4.2) * 0.03,
      alpha,
    }
  }

  const speed = Number.isFinite(spec.speedRadPerMs) ? spec.speedRadPerMs : 0
  const bob = Math.sin(t * speed + spec.phase * Math.PI * 2)
  const sway = Math.sin(t * speed * 0.8 + spec.phase * 5.1)
  return {
    x: spec.x + sway * spec.swayX,
    y: wrapSpan(
      spec.y - cam * 0.12 + t * 0.004 + bob * spec.bobY,
      PARALLAX_FAR_SPAN,
    ),
    rotation: Math.sin(t * speed * 1.1 + spec.phase * 6.3) * spec.swayRotation,
    alpha,
  }
}

/** Lobo de nuvem como círculo relativo ao raio-base do aglomerado. */
export interface CloudLobe {
  dx: number
  dy: number
  r: number
}

/** Aglomerado de lobos que dá volume às nuvens (substitui elipses chapadas). */
export const CLOUD_LOBE_LAYOUT: readonly CloudLobe[] = Object.freeze([
  { dx: -0.5, dy: 0.12, r: 0.36 },
  { dx: -0.18, dy: -0.08, r: 0.5 },
  { dx: 0.16, dy: -0.14, r: 0.56 },
  { dx: 0.5, dy: 0.08, r: 0.42 },
  { dx: 0.02, dy: 0.16, r: 0.44 },
])

export type NebulaTone = 'violet' | 'amber' | 'teal'

export interface NebulaBlob {
  x: number
  y: number
  r: number
  tone: NebulaTone
  alpha: number
}

/** Manchas suaves de nebulosa para C5/C6 (alpha bem baixo, fundo apenas). */
export const NEBULA_BLOBS: readonly NebulaBlob[] = Object.freeze([
  { x: 110, y: 150, r: 150, tone: 'violet', alpha: 0.05 },
  { x: 430, y: 420, r: 180, tone: 'teal', alpha: 0.035 },
  { x: 250, y: 650, r: 120, tone: 'amber', alpha: 0.04 },
  { x: 80, y: 540, r: 100, tone: 'violet', alpha: 0.035 },
])
