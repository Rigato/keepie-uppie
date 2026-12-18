import Phaser from 'phaser'
import { clamp } from '../core/math'
import {
  CLOUD_LOBE_LAYOUT,
  NEBULA_BLOBS,
  PARALLAX_FAR_SPAN,
  PARALLAX_NEAR_SPAN,
  PARALLAX_PROPS,
  SIDE_SILHOUETTES,
  propPoseAt,
  wrapSpan,
  type DecorChapter,
  type NebulaTone,
  type ParallaxPropId,
  type ParallaxPropSpec,
  type SilhouetteShape,
} from '../core/parallax-decor'
import { propTextureKey } from '../core/props'
import { CHAPTER_THEMES, type ChapterTheme } from '../game/chapter-themes'
import { PALETTE } from '../game/palette'
import { TUNING } from '../game/tuning'

/**
 * Duas camadas de paralaxe + cenário lateral por capítulo (Onda 5 / B5.1):
 * - silhuetas/props nas bordas laterais (`C1 STREET`, `C2 ROOFS`);
 * - camada distante: astro, nuvens em camadas, estrelas/nebulosa e satélite
 *   atravessando devagar (12% / 6% da câmera);
 * - camada próxima: riscos de vento, mais rápidos (30% da câmera).
 *
 * O tema controla tintas, alphas e `chapterId` (silhuetas/props). Tudo com
 * alpha baixo e centro livre para não competir com bola/obstáculos/moedas.
 * Os props PNG usam `./assets/props/<id>.png`; sem textura caem no desenho
 * procedural equivalente.
 */
interface Cloud {
  x: number
  y: number
  r: number
  /** Peso relativo: multiplicado por theme.cloudAlpha. */
  weight: number
}

interface Streak {
  x: number
  y: number
  length: number
  /** Peso relativo: multiplicado por theme.streakAlpha. */
  weight: number
}

interface Star {
  x: number
  y: number
  r: number
  weight: number
  phase: number
}

interface PropView {
  spec: ParallaxPropSpec
  image: Phaser.GameObjects.Image | null
  copy: Phaser.GameObjects.Image | null
}

const CLOUDS: readonly Cloud[] = [
  { x: 112, y: 36, r: 62, weight: 1 },
  { x: 338, y: 132, r: 48, weight: 0.86 },
  { x: 206, y: 262, r: 68, weight: 0.81 },
  { x: 430, y: 366, r: 54, weight: 0.95 },
  { x: 126, y: 498, r: 44, weight: 0.86 },
  { x: 304, y: 618, r: 64, weight: 0.76 },
  { x: 448, y: 704, r: 40, weight: 0.9 },
]

/** Camada de nuvens mais lenta e apagada, atrás das nuvens principais. */
const CLOUDS_BACK: readonly Cloud[] = [
  { x: 60, y: 120, r: 78, weight: 0.75 },
  { x: 470, y: 300, r: 66, weight: 0.7 },
  { x: 150, y: 520, r: 88, weight: 0.65 },
  { x: 420, y: 670, r: 58, weight: 0.7 },
]

const STREAKS: readonly Streak[] = [
  { x: 82, y: 42, length: 14, weight: 1 },
  { x: 196, y: 118, length: 10, weight: 0.8 },
  { x: 344, y: 76, length: 16, weight: 1.2 },
  { x: 462, y: 190, length: 12, weight: 0.9 },
  { x: 118, y: 258, length: 18, weight: 1.1 },
  { x: 288, y: 330, length: 10, weight: 0.7 },
  { x: 414, y: 292, length: 14, weight: 1 },
  { x: 168, y: 408, length: 12, weight: 0.8 },
  { x: 476, y: 454, length: 16, weight: 1.1 },
  { x: 62, y: 496, length: 10, weight: 0.9 },
  { x: 352, y: 536, length: 14, weight: 0.8 },
]

/** Estrelas fixas (LCG determinístico): mesma cena em todo retry. */
function makeStars(count: number): readonly Star[] {
  let seed = 0x9e3779b9
  const next = (): number => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 0x100000000
  }
  const stars: Star[] = []
  for (let i = 0; i < count; i += 1) {
    stars.push({
      x: 8 + next() * (TUNING.world.width - 16),
      y: next() * PARALLAX_FAR_SPAN,
      r: 0.8 + next() * 1.1,
      weight: 0.55 + next() * 0.45,
      phase: next() * Math.PI * 2,
    })
  }
  return stars
}

const STARS = makeStars(52)

const NEBULA_COLORS: Record<NebulaTone, number> = {
  violet: 0x6a55c8,
  amber: PALETTE.amber,
  teal: PALETTE.teal,
}

/** Dimensões nativas aproximadas usadas só no fallback procedural dos props. */
const FALLBACK_PROP_SIZE: Record<ParallaxPropId, { w: number; h: number }> = {
  kite: { w: 120, h: 140 },
  water_tank: { w: 160, h: 157 },
  satellite: { w: 160, h: 128 },
}

function fillPolygon(
  g: Phaser.GameObjects.Graphics,
  points: readonly { x: number; y: number }[],
  color: number,
  alpha: number,
): void {
  if (points.length === 0) return
  g.fillStyle(color, clamp(alpha, 0, 1))
  g.beginPath()
  const first = points[0]
  if (!first) return
  g.moveTo(first.x, first.y)
  for (let i = 1; i < points.length; i += 1) {
    const point = points[i]
    if (point) g.lineTo(point.x, point.y)
  }
  g.closePath()
  g.fillPath()
}

/** Fallback procedural de um prop quando o PNG não foi carregado. */
function drawFallbackProp(
  g: Phaser.GameObjects.Graphics,
  id: ParallaxPropId,
  x: number,
  y: number,
  scale: number,
  rotation: number,
  alpha: number,
): void {
  const s = Number.isFinite(scale) && scale > 0 ? scale : 0
  const a = clamp(alpha, 0, 1)
  if (s <= 0 || a <= 0) return
  const base = FALLBACK_PROP_SIZE[id]
  const w = base.w * s
  const h = base.h * s
  const hw = w / 2
  const hh = h / 2

  g.save()
  g.translateCanvas(x, y)
  g.rotateCanvas(rotation)

  if (id === 'kite') {
    g.lineStyle(Math.max(1, 1.6 * s), PALETTE.ink, a * 0.55)
    g.lineBetween(0, hh * 0.35, -hw * 0.16, hh)
    g.lineBetween(-hw * 0.16, hh, hw * 0.1, hh * 1.28)
    fillPolygon(
      g,
      [
        { x: 0, y: -hh },
        { x: hw, y: 0 },
        { x: 0, y: hh * 0.45 },
        { x: -hw, y: 0 },
      ],
      PALETTE.coral,
      a,
    )
    fillPolygon(
      g,
      [
        { x: 0, y: -hh * 0.72 },
        { x: hw * 0.52, y: 0 },
        { x: 0, y: hh * 0.28 },
      ],
      PALETTE.gold,
      a * 0.92,
    )
    g.lineStyle(Math.max(1, 1.2 * s), PALETTE.ink, a * 0.6)
    g.lineBetween(0, -hh, 0, hh * 0.45)
    g.lineBetween(-hw, 0, hw, 0)
  } else if (id === 'water_tank') {
    g.fillStyle(PALETTE.ink, a * 0.85)
    g.fillRect(-hw * 0.72, hh * 0.22, Math.max(1, w * 0.1), hh * 0.68)
    g.fillRect(hw * 0.62, hh * 0.22, Math.max(1, w * 0.1), hh * 0.68)
    g.fillStyle(PALETTE.teal, a)
    g.fillRoundedRect(-hw * 0.85, -hh * 0.6, w * 0.85, hh * 1.05, w * 0.12)
    g.fillStyle(PALETTE.ink, a * 0.9)
    g.fillRoundedRect(-hw * 0.95, -hh * 0.74, w * 0.95, hh * 0.2, hh * 0.08)
    g.lineStyle(Math.max(1, 1.2 * s), PALETTE.cream, a * 0.45)
    g.lineBetween(-hw * 0.76, -hh * 0.16, hw * 0.72, -hh * 0.16)
    g.lineBetween(-hw * 0.76, hh * 0.2, hw * 0.72, hh * 0.2)
  } else {
    g.fillStyle(PALETTE.ramp, a * 0.9)
    g.fillRect(-hw, -hh * 0.25, hw * 0.62, hh * 0.5)
    g.fillRect(hw * 0.38, -hh * 0.25, hw * 0.62, hh * 0.5)
    g.lineStyle(Math.max(1, 1.2 * s), PALETTE.ink, a * 0.7)
    g.strokeRect(-hw, -hh * 0.25, hw * 0.62, hh * 0.5)
    g.strokeRect(hw * 0.38, -hh * 0.25, hw * 0.62, hh * 0.5)
    g.fillStyle(PALETTE.cream, a)
    g.fillRoundedRect(-hw * 0.28, -hh * 0.42, hw * 0.56, hh * 0.84, hh * 0.15)
    g.lineStyle(Math.max(1, 1.2 * s), PALETTE.ink, a * 0.8)
    g.strokeRoundedRect(-hw * 0.28, -hh * 0.42, hw * 0.56, hh * 0.84, hh * 0.15)
    g.lineStyle(Math.max(1, 1.5 * s), PALETTE.ink, a * 0.8)
    g.lineBetween(0, -hh * 0.42, 0, -hh * 0.86)
    g.fillStyle(PALETTE.gold, a)
    g.fillCircle(0, -hh * 0.94, Math.max(1.2, hw * 0.14))
    g.fillStyle(PALETTE.coral, a)
    g.fillCircle(0, hh * 0.18, Math.max(1, hw * 0.08))
  }

  g.restore()
}

function drawSilhouetteShape(
  g: Phaser.GameObjects.Graphics,
  shape: SilhouetteShape,
  baseY: number,
): void {
  const color = shape.tone === 'terracotta' ? PALETTE.terracotta : PALETTE.inkNavy
  const alpha = clamp(shape.alpha, 0, 1)
  if (shape.kind === 'rect') {
    g.fillStyle(color, alpha)
    g.fillRect(shape.x, baseY, shape.w, shape.h)
    return
  }
  if (shape.kind === 'poly') {
    fillPolygon(
      g,
      shape.points.map((point) => ({ x: point.x, y: baseY + point.dy })),
      color,
      alpha,
    )
    return
  }
  g.lineStyle(shape.width, color, alpha)
  g.lineBetween(shape.x1, baseY + shape.dy1, shape.x2, baseY + shape.dy2)
}

function drawCloudCluster(
  g: Phaser.GameObjects.Graphics,
  x: number,
  y: number,
  r: number,
  tint: number,
  alpha: number,
  warm: boolean,
): void {
  const a = clamp(alpha, 0, 1)
  if (a <= 0.002) return

  if (warm) {
    const shadowAlpha = clamp(a * 0.34, 0, 1)
    for (const lobe of CLOUD_LOBE_LAYOUT) {
      g.fillStyle(PALETTE.amber, shadowAlpha)
      g.fillCircle(x + lobe.dx * r, y + lobe.dy * r + r * 0.1, lobe.r * r)
    }
    g.fillStyle(PALETTE.amber, shadowAlpha)
    g.fillRoundedRect(x - r * 0.78, y + r * 0.06, r * 1.56, r * 0.44, r * 0.2)
  }

  for (const lobe of CLOUD_LOBE_LAYOUT) {
    g.fillStyle(tint, a)
    g.fillCircle(x + lobe.dx * r, y + lobe.dy * r, lobe.r * r)
  }
  g.fillStyle(tint, a)
  g.fillRoundedRect(x - r * 0.78, y, r * 1.56, r * 0.46, r * 0.22)

  const highlightAlpha = clamp(a * 0.42, 0, 1)
  g.fillStyle(PALETTE.cream, highlightAlpha)
  g.fillCircle(x - r * 0.12, y - r * 0.16, r * 0.32)
  g.fillCircle(x + r * 0.18, y - r * 0.1, r * 0.26)
}

function repeatedWraps(y: number): readonly number[] {
  return [y, y + PARALLAX_FAR_SPAN]
}

export class Parallax {
  private readonly silhouette: Phaser.GameObjects.Graphics
  private readonly far: Phaser.GameObjects.Graphics
  private readonly near: Phaser.GameObjects.Graphics
  private readonly props: readonly PropView[]

  constructor(scene: Phaser.Scene, depth = 2) {
    this.silhouette = scene.add.graphics().setScrollFactor(0).setDepth(depth + 0.02)
    this.far = scene.add.graphics().setScrollFactor(0).setDepth(depth + 0.04)
    this.near = scene.add.graphics().setScrollFactor(0).setDepth(depth + 0.1)
    this.props = PARALLAX_PROPS.map((spec) => this.createPropView(scene, spec, depth + 0.03))
  }

  private createPropView(
    scene: Phaser.Scene,
    spec: ParallaxPropSpec,
    depth: number,
  ): PropView {
    const key = propTextureKey(spec.id)
    if (!scene.textures.exists(key)) {
      return { spec, image: null, copy: null }
    }
    const image = scene.add
      .image(0, 0, key)
      .setScrollFactor(0)
      .setDepth(depth)
      .setScale(spec.scale)
      .setAlpha(spec.alpha)
      .setVisible(false)
    const copy =
      spec.mode === 'float'
        ? scene.add
            .image(0, 0, key)
            .setScrollFactor(0)
            .setDepth(depth)
            .setScale(spec.scale)
            .setAlpha(spec.alpha)
            .setVisible(false)
        : null
    return { spec, image, copy }
  }

  update(cameraY: number, timeMs: number, theme: ChapterTheme = CHAPTER_THEMES[3]): void {
    this.drawSilhouettes(cameraY, timeMs, theme)
    this.drawFar(-cameraY * 0.12 + timeMs * 0.0012, -cameraY * 0.06 + timeMs * 0.0006, timeMs, theme)
    this.updateProps(cameraY, timeMs, theme)
    this.drawNear(-cameraY * 0.3 + timeMs * 0.004, theme)
  }

  private drawSilhouettes(cameraY: number, timeMs: number, theme: ChapterTheme): void {
    const g = this.silhouette
    g.clear()
    const chapter = clamp(Math.round(theme.chapterId), 1, 6) as DecorChapter
    const shapes = SIDE_SILHOUETTES[chapter]
    if (!shapes || shapes.length === 0) return

    const offset = -cameraY * 0.12 + timeMs * 0.0012
    for (const shape of shapes) {
      const y = wrapSpan(shape.y + offset, PARALLAX_FAR_SPAN)
      for (const wrappedY of repeatedWraps(y)) {
        drawSilhouetteShape(g, shape, wrappedY)
      }
    }
  }

  private updateProps(cameraY: number, timeMs: number, theme: ChapterTheme): void {
    const chapter = Math.round(theme.chapterId)
    const g = this.far
    for (const view of this.props) {
      const spec = view.spec
      const active = spec.chapter === chapter

      if (view.image) {
        if (!active) {
          view.image.setVisible(false)
          view.copy?.setVisible(false)
          continue
        }
        const pose = propPoseAt(spec, cameraY, timeMs)
        view.image
          .setVisible(true)
          .setPosition(pose.x, pose.y)
          .setRotation(pose.rotation)
          .setAlpha(pose.alpha)
        if (view.copy) {
          view.copy
            .setVisible(true)
            .setPosition(pose.x, pose.y + PARALLAX_FAR_SPAN)
            .setRotation(pose.rotation)
            .setAlpha(pose.alpha)
        }
        continue
      }

      if (!active) continue
      const pose = propPoseAt(spec, cameraY, timeMs)
      drawFallbackProp(g, spec.id, pose.x, pose.y, spec.scale, pose.rotation, pose.alpha)
      if (spec.mode === 'float') {
        drawFallbackProp(
          g,
          spec.id,
          pose.x,
          pose.y + PARALLAX_FAR_SPAN,
          spec.scale,
          pose.rotation,
          pose.alpha,
        )
      }
    }
  }

  private drawFar(
    cloudOffset: number,
    starOffset: number,
    timeMs: number,
    theme: ChapterTheme,
  ): void {
    const g = this.far
    g.clear()

    this.drawCosmicDust(g, starOffset, theme)
    this.drawOrb(g, timeMs, theme)
    if (theme.cloudAlpha > 0) this.drawClouds(g, cloudOffset, theme)
    if (theme.starAlpha > 0) this.drawStars(g, starOffset, timeMs, theme)
  }

  private drawCosmicDust(
    g: Phaser.GameObjects.Graphics,
    starOffset: number,
    theme: ChapterTheme,
  ): void {
    if (theme.chapterId < 5) return
    const strength = theme.chapterId === 6 ? 1.1 : 1
    for (const blob of NEBULA_BLOBS) {
      const color = NEBULA_COLORS[blob.tone]
      const y = wrapSpan(blob.y + starOffset * 0.35, PARALLAX_FAR_SPAN)
      g.fillStyle(color, clamp(blob.alpha * strength, 0, 1))
      for (const wrappedY of repeatedWraps(y)) {
        g.fillCircle(blob.x, wrappedY, blob.r)
      }
    }
  }

  private drawClouds(
    g: Phaser.GameObjects.Graphics,
    cloudOffset: number,
    theme: ChapterTheme,
  ): void {
    const warm = theme.chapterId <= 3
    const backOffset = cloudOffset * 0.58 + 130

    for (const cloud of CLOUDS_BACK) {
      const y = wrapSpan(cloud.y + backOffset, PARALLAX_FAR_SPAN)
      const alpha = clamp(theme.cloudAlpha * cloud.weight * 0.42, 0, 1)
      for (const wrappedY of repeatedWraps(y)) {
        drawCloudCluster(g, cloud.x, wrappedY, cloud.r, theme.cloudTint, alpha, warm)
      }
    }

    for (const cloud of CLOUDS) {
      const y = wrapSpan(cloud.y + cloudOffset, PARALLAX_FAR_SPAN)
      const alpha = clamp(theme.cloudAlpha * cloud.weight * 0.82, 0, 1)
      for (const wrappedY of repeatedWraps(y)) {
        drawCloudCluster(g, cloud.x, wrappedY, cloud.r, theme.cloudTint, alpha, warm)
      }
    }
  }

  private drawStars(
    g: Phaser.GameObjects.Graphics,
    starOffset: number,
    timeMs: number,
    theme: ChapterTheme,
  ): void {
    const base = clamp(theme.starAlpha, 0, 1)
    const crisp = theme.chapterId >= 5
    for (const star of STARS) {
      const twinkle = 0.78 + 0.22 * Math.sin(timeMs * 0.0022 + star.phase)
      const alpha = clamp(base * star.weight * twinkle, 0, 1)
      const y = wrapSpan(star.y + starOffset, PARALLAX_FAR_SPAN)
      g.fillStyle(0xffffff, alpha)
      for (const wrappedY of repeatedWraps(y)) {
        g.fillCircle(star.x, wrappedY, star.r)
      }
      if (crisp && star.r > 1.55) {
        const len = star.r * 2.4
        g.lineStyle(1, 0xffffff, alpha * 0.65)
        for (const wrappedY of repeatedWraps(y)) {
          g.lineBetween(star.x - len, wrappedY, star.x + len, wrappedY)
          g.lineBetween(star.x, wrappedY - len, star.x, wrappedY + len)
        }
      }
    }
  }

  private drawOrb(g: Phaser.GameObjects.Graphics, timeMs: number, theme: ChapterTheme): void {
    const orb = theme.orb
    if (!orb || orb.alpha <= 0) return

    // Posição fixa na tela, com um balanço temporal bem lento (sem salto de
    // wrap quando a câmera sobe milhares de unidades).
    const y = orb.y + Math.sin(timeMs * 0.00035) * 5
    const alpha = Math.min(1, orb.alpha)
    // Halo atmosférico discreto para dar profundidade ao planeta/sol.
    g.fillStyle(orb.color, alpha * 0.22)
    g.fillCircle(orb.x, y, orb.radius * 1.5)
    g.fillStyle(orb.color, alpha)
    g.fillCircle(orb.x, y, orb.radius)
    g.fillStyle(PALETTE.cream, Math.min(0.22, alpha * 0.9))
    g.fillCircle(orb.x - orb.radius * 0.28, y - orb.radius * 0.3, orb.radius * 0.26)
    if (!orb.ring) return

    g.save()
    g.translateCanvas(orb.x, y)
    g.rotateCanvas(-0.32)
    g.lineStyle(4, orb.color, Math.min(1, alpha * 0.9))
    g.strokeEllipse(0, 0, orb.radius * 2.7, orb.radius * 0.7)
    g.lineStyle(1.8, orb.color, Math.min(1, alpha * 0.55))
    g.strokeEllipse(0, 0, orb.radius * 3.05, orb.radius * 0.9)
    g.restore()
  }

  private drawNear(offset: number, theme: ChapterTheme): void {
    const g = this.near
    g.clear()
    if (theme.streakAlpha <= 0) return

    for (const streak of STREAKS) {
      const y = wrapSpan(streak.y + offset, PARALLAX_NEAR_SPAN)
      g.lineStyle(2, theme.streakColor, clamp(theme.streakAlpha * streak.weight, 0, 1))
      for (const wrappedY of [y, y + PARALLAX_NEAR_SPAN]) {
        g.lineBetween(streak.x, wrappedY, streak.x - 2, wrappedY + streak.length)
      }
    }
  }
}
