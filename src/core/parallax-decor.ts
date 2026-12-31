import { clamp } from './math'

/**
 * Layout puro da paralaxe temática (Onda 5 / B5.1 + hotfix W5.1).
 *
 * Tudo aqui é determinístico e sem Phaser/DOM: faixas de skyline laterais
 * (`skyline_left`/`skyline_right`) que descem naturalmente conforme a câmera
 * sobe, poses/escala dos props PNG (`kite`, `satellite`), linha curva das
 * pipas ancorada na laje lateral, lobos das nuvens em camadas e manchas de
 * nebulosa do cosmos. A regra de ouro continua: faixas laterais e props
 * flutuantes vivem nas bordas (corredor central > 300 u livre); só o satélite
 * de fundo atravessa devagar e com alpha bem baixo.
 */

export type DecorChapter = 1 | 2 | 3 | 4 | 5 | 6

export const PARALLAX_FAR_SPAN = 760
export const PARALLAX_NEAR_SPAN = 560
/** Largura máxima da faixa lateral onde silhuetas/props flutuantes podem viver. */
export const SIDE_BAND_WIDTH = 104
/** Margem além da tela por onde o satélite entra/sai na travessia. */
export const CROSS_MARGIN = 90

/** Largura renderizada de cada faixa de skyline (u). */
export const SKYLINE_WIDTH = 114
/** Linha de base (borda inferior da tela em 0 m) onde o skyline se assenta. */
export const SKYLINE_BASE_Y = 1080
/**
 * Scroll vertical natural do skyline por unidade de `cameraY` (px de mundo).
 * Em 0 m a base está em y=1080; subir (cameraY negativo) desce a faixa.
 * W7 / B7.1 [TESTE]: recalibrado de 0.05 para manter o skyline/pipas em
 * C1 STREET (0–800 m) e C2 ROOFS (800–1600 m) e fazê-lo sair suavemente rumo
 * a C3 SKY. Com `pxPerMeter = 20`, o offset é `meters × 0.334`; a faixa mais
 * alta (~534.5 u) sai da tela por volta de ~1600 m. Em 40 m desceu ~13 u;
 * em 1100 m (C2) ~367 u (~167 u superiores visíveis — telhados/caixas d'água).
 */
export const SKYLINE_SCROLL_RATE = 0.0167
/**
 * Últimos 60 u (~180 m na taxa nova, ≈ 1420–1600 m) antes da saída total em
 * que o skyline/pipas somem suave. Mantém alpha cheio durante quase todo o C2
 * e evita um fade exageradamente longo. [TESTE]
 */
export const SKYLINE_FADE_DISTANCE = 60
/** Alpha base das duas faixas em tela (legível sem competir com a bola). */
export const SKYLINE_ALPHA = 0.72

/** Altura renderizada das faixas preservando o aspect nativo dos PNGs. */
export const SKYLINE_LEFT_HEIGHT = (844 / 180) * SKYLINE_WIDTH
export const SKYLINE_RIGHT_HEIGHT = (801 / 180) * SKYLINE_WIDTH
/**
 * Deslocamento em que a faixa mais alta (esquerda) sai totalmente pela borda
 * inferior: `baseY + offset - altura >= 1080` ⇔ `offset >= altura`.
 */
export const SKYLINE_EXIT_OFFSET = SKYLINE_LEFT_HEIGHT

/**
 * Deslocamento vertical (u) da base do skyline conforme a câmera sobe.
 * `cameraY` é o scrollY do Phaser (negativo ao subir); entradas inválidas ou
 * câmera abaixo da origem não descem a faixa.
 */
export function skylineVerticalOffset(cameraY: number): number {
  if (!Number.isFinite(cameraY)) return 0
  return Math.max(0, -cameraY) * SKYLINE_SCROLL_RATE
}

/**
 * Visibilidade (0..1) do skyline e das pipas presas a ele.
 *
 * Calibração (W7 / B7.1): com `pxPerMeter = 20` e taxa 0.0167, a faixa mais
 * alta (~534.5 u) sai toda da tela quando `offset >= 534.5`, ou seja, por
 * volta de ~1600 m (fronteira C2 ROOFS → C3 SKY). O fade cobre os últimos
 * 60 u de saída (≈ offset 474.5..534.5, ~1420–1600 m). Marcos: em 0 m = 1;
 * em ~40 m = 1; em ~1100 m (C2) = 1; ~1500 m em fade; em ~1750 m (já em
 * C3 SKY) = 0.
 */
export function skylineVisibility(cameraY: number): number {
  const offset = skylineVerticalOffset(cameraY)
  const remaining = SKYLINE_EXIT_OFFSET - offset
  if (remaining <= 0) return 0
  if (remaining >= SKYLINE_FADE_DISTANCE) return 1
  return clamp(remaining / SKYLINE_FADE_DISTANCE, 0, 1)
}

/** Constantes da linha curva fina das pipas (ancorada na borda lateral). */
export const KITE_LINE_ALPHA = 0.34
export const KITE_LINE_ANCHOR_INSET_X = 52
export const KITE_LINE_ANCHOR_INSET_Y = 26
export const KITE_LINE_BEND = 16
export const KITE_LINE_SEGMENTS = 12
/** Altura nativa do `kite.png` (para achar a base do losango). */
export const KITE_NATIVE_HEIGHT = 140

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

/** Silhuetas laterais procedurais: aposentadas na W5.1 (as faixas são PNG). */
export const SIDE_SILHOUETTES: Readonly<Record<DecorChapter, readonly SilhouetteShape[]>> = {
  1: [],
  2: [],
  3: [],
  4: [],
  5: [],
  6: [],
}

export type ParallaxPropId = 'kite' | 'satellite'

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
 * Props PNG por capítulo. `C1`/`C2`: pipas nas laterais (com linha curva
 * ancorada na faixa do skyline); `C4–C6`: satélite atravessando devagar no
 * fundo, bem sutil. `C3` fica só com nuvens em camadas. As caixas d'água
 * agora fazem parte da arte integrada do skyline (não flutuam mais).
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
 * Pose determinística de um prop no instante `timeMs`. As pipas descem junto
 * com a faixa do skyline (mesmo scroll natural, sem wrap) e somem no fade da
 * faixa; o satélite atravessa a tela de `-CROSS_MARGIN` a
 * `largura + CROSS_MARGIN` ao longo de `cycleMs`.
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
    y: spec.y + skylineVerticalOffset(cam) + bob * spec.bobY,
    rotation: Math.sin(t * speed * 1.1 + spec.phase * 6.3) * spec.swayRotation,
    alpha: clamp(alpha * skylineVisibility(cam), 0, 1),
  }
}

export interface KiteLineCurve {
  /** Lado da tela onde a pipa vive (-1 esquerda, +1 direita). */
  side: -1 | 1
  startX: number
  startY: number
  controlX: number
  controlY: number
  /** Ancoragem na laje/borda lateral do skyline. */
  endX: number
  endY: number
  alpha: number
}

/**
 * Curva quadrática (em coordenadas de tela) que sai da base da pipa e desce
 * até a faixa de skyline do mesmo lado. Some junto com a faixa (visibility 0)
 * e nunca cruza o corredor central.
 */
export function kiteLineCurve(
  spec: FloatingPropSpec,
  pose: PropPose,
  cameraY: number,
): KiteLineCurve | null {
  if (spec.id !== 'kite') return null
  const visibility = skylineVisibility(cameraY)
  if (visibility <= 0) return null
  const alpha = clamp(KITE_LINE_ALPHA * visibility, 0, 1)
  if (alpha <= 0.002) return null
  const scale = Number.isFinite(spec.scale) && spec.scale > 0 ? spec.scale : 0
  if (scale <= 0) return null

  const side: -1 | 1 = spec.x < 540 / 2 ? -1 : 1
  const halfH = (KITE_NATIVE_HEIGHT * scale) / 2
  const rotation = Number.isFinite(pose.rotation) ? pose.rotation : 0
  const startX = pose.x - Math.sin(rotation) * halfH
  const startY = pose.y + Math.cos(rotation) * halfH

  const offset = skylineVerticalOffset(cameraY)
  const edgeHeight = side < 0 ? SKYLINE_LEFT_HEIGHT : SKYLINE_RIGHT_HEIGHT
  const endX = side < 0 ? KITE_LINE_ANCHOR_INSET_X : 540 - KITE_LINE_ANCHOR_INSET_X
  const endY = SKYLINE_BASE_Y + offset - edgeHeight + KITE_LINE_ANCHOR_INSET_Y
  const controlX = (startX + endX) / 2 + side * KITE_LINE_BEND
  const controlY = (startY + endY) / 2

  return { side, startX, startY, controlX, controlY, endX, endY, alpha }
}

/** Amostra a curva quadrática em pontos prontos para `Graphics.strokePoints`. */
export function kiteLinePoints(
  curve: KiteLineCurve,
  segments: number = KITE_LINE_SEGMENTS,
): { x: number; y: number }[] {
  const steps = Number.isFinite(segments) && segments >= 1 ? Math.floor(segments) : KITE_LINE_SEGMENTS
  const points: { x: number; y: number }[] = []
  for (let i = 0; i <= steps; i += 1) {
    const t = i / steps
    const inv = 1 - t
    points.push({
      x: inv * inv * curve.startX + 2 * inv * t * curve.controlX + t * t * curve.endX,
      y: inv * inv * curve.startY + 2 * inv * t * curve.controlY + t * t * curve.endY,
    })
  }
  return points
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
