import Phaser from 'phaser'
import { clamp } from '../core/math'
import {
  CLOUD_LOBE_LAYOUT,
  NEBULA_BLOBS,
  PARALLAX_FAR_SPAN,
  PARALLAX_NEAR_SPAN,
  PARALLAX_PROPS,
  SKYLINE_ALPHA,
  SKYLINE_BASE_Y,
  SKYLINE_WIDTH,
  kiteLineCurve,
  kiteLinePoints,
  propPoseAt,
  skylineVerticalOffset,
  skylineVisibility,
  wrapSpan,
  type KiteLineCurve,
  type NebulaTone,
  type ParallaxPropId,
  type ParallaxPropSpec,
} from '../core/parallax-decor'
import { propTextureKey } from '../core/props'
import { CHAPTER_THEMES, type ChapterTheme } from '../game/chapter-themes'
import { PALETTE } from '../game/palette'
import { TUNING } from '../game/tuning'

/**
 * Duas camadas de paralaxe + cenário lateral por capítulo (Onda 5 / B5.1,
 * hotfix W5.1):
 * - faixas `skyline_left`/`skyline_right` nas bordas em `C1`/`C2`, que descem
 *   naturalmente conforme a câmera sobe e saem pela borda inferior;
 * - pipas PNG nas laterais com linha curva fina ancorada na laje do skyline;
 * - camada distante: astro, nuvens em textura única (lobos fundidos, sem
 *   "diagrama de Venn"), estrelas/nebulosa e satélite atravessando devagar;
 * - camada próxima: riscos de vento, mais rápidos (30% da câmera).
 *
 * Tudo com alpha baixo e centro livre para não competir com
 * bola/obstáculos/moedas. Os props PNG usam `./assets/props/<id>.png`; sem
 * textura caem no desenho procedural equivalente.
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
}

interface CloudView {
  cloud: Cloud
  back: boolean
  images: readonly [Phaser.GameObjects.Image, Phaser.GameObjects.Image]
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
  satellite: { w: 160, h: 128 },
}

/** Textura única da nuvem: raio-base em pixels do canvas e âncora central. */
const CLOUD_TEXTURE_KEY = 'keepie-cloud-cluster'
const CLOUD_TEXTURE_R = 64
const CLOUD_TEXTURE_W = 128
const CLOUD_TEXTURE_H = 100
const CLOUD_TEXTURE_ANCHOR_X = 64
const CLOUD_TEXTURE_ANCHOR_Y = 50
/** Sombra quente sutil na base da silhueta (baked uma vez na textura). */
const CLOUD_SHADOW_RIM = 3
const CLOUD_SHADOW_COLOR = 0xf2c49a
const CLOUD_WARM_BAND_COLOR = 0xffd7ad
const CLOUD_WARM_BAND_ALPHA = 0.38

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

/** Silhueta da nuvem com todos os lobos fundidos (opaca, sem costuras). */
function drawCloudSilhouette(
  g: Phaser.GameObjects.Graphics,
  offsetY: number,
  color: number,
  alpha: number,
): void {
  const R = CLOUD_TEXTURE_R
  const ox = CLOUD_TEXTURE_ANCHOR_X
  const oy = CLOUD_TEXTURE_ANCHOR_Y + offsetY
  g.fillStyle(color, alpha)
  for (const lobe of CLOUD_LOBE_LAYOUT) {
    g.fillCircle(ox + lobe.dx * R, oy + lobe.dy * R, lobe.r * R)
  }
  g.fillRoundedRect(ox - R * 0.78, oy, R * 1.56, R * 0.46, R * 0.22)
}

/**
 * Pré-renderiza a nuvem UMA única vez num CanvasTexture: sombra quente sutil
 * na base + silhueta branca opaca com lobos fundidos + faixa quente suave.
 * As nuvens em cena são `Image` tintadas pelo tema — zero sobreposição de
 * círculos semitransparentes ("diagrama de Venn").
 */
function ensureCloudTexture(scene: Phaser.Scene): void {
  if (scene.textures.exists(CLOUD_TEXTURE_KEY)) return
  const g = scene.make.graphics({}, false)
  drawCloudSilhouette(g, CLOUD_SHADOW_RIM, CLOUD_SHADOW_COLOR, 1)
  drawCloudSilhouette(g, 0, 0xffffff, 1)
  g.fillStyle(CLOUD_WARM_BAND_COLOR, CLOUD_WARM_BAND_ALPHA)
  g.fillRoundedRect(
    CLOUD_TEXTURE_ANCHOR_X - CLOUD_TEXTURE_R * 0.72,
    CLOUD_TEXTURE_ANCHOR_Y + CLOUD_TEXTURE_R * 0.16,
    CLOUD_TEXTURE_R * 1.44,
    CLOUD_TEXTURE_R * 0.24,
    CLOUD_TEXTURE_R * 0.12,
  )
  g.generateTexture(CLOUD_TEXTURE_KEY, CLOUD_TEXTURE_W, CLOUD_TEXTURE_H)
  g.destroy()
}

function strokeKiteLine(g: Phaser.GameObjects.Graphics, curve: KiteLineCurve): void {
  const points = kiteLinePoints(curve)
  const first = points[0]
  if (!first) return
  g.lineStyle(1.2, PALETTE.ink, curve.alpha)
  g.beginPath()
  g.moveTo(first.x, first.y)
  for (let i = 1; i < points.length; i += 1) {
    const point = points[i]
    if (point) g.lineTo(point.x, point.y)
  }
  g.strokePath()
}

function repeatedWraps(y: number): readonly number[] {
  return [y, y + PARALLAX_FAR_SPAN]
}

export class Parallax {
  private readonly skylineLeft: Phaser.GameObjects.Image | null
  private readonly skylineRight: Phaser.GameObjects.Image | null
  private readonly cloudViews: readonly CloudView[]
  private readonly kiteLines: Phaser.GameObjects.Graphics
  private readonly far: Phaser.GameObjects.Graphics
  private readonly near: Phaser.GameObjects.Graphics
  private readonly props: readonly PropView[]

  constructor(scene: Phaser.Scene, depth = 2) {
    ensureCloudTexture(scene)
    this.skylineLeft = this.createSkylineImage(scene, 'skyline_left', 0, 0, depth + 0.02)
    this.skylineRight = this.createSkylineImage(
      scene,
      'skyline_right',
      1,
      TUNING.world.width,
      depth + 0.02,
    )
    this.cloudViews = this.createCloudViews(scene, depth + 0.04)
    this.kiteLines = scene.add.graphics().setScrollFactor(0).setDepth(depth + 0.028)
    this.props = PARALLAX_PROPS.map((spec) => this.createPropView(scene, spec, depth + 0.03))
    this.far = scene.add.graphics().setScrollFactor(0).setDepth(depth + 0.045)
    this.near = scene.add.graphics().setScrollFactor(0).setDepth(depth + 0.1)
  }

  private createSkylineImage(
    scene: Phaser.Scene,
    id: 'skyline_left' | 'skyline_right',
    originX: number,
    x: number,
    depth: number,
  ): Phaser.GameObjects.Image | null {
    const key = propTextureKey(id)
    if (!scene.textures.exists(key)) return null
    const image = scene.add
      .image(x, SKYLINE_BASE_Y, key)
      .setOrigin(originX, 1)
      .setScrollFactor(0)
      .setDepth(depth)
    const nativeWidth = image.width > 0 ? image.width : SKYLINE_WIDTH
    image.setScale(SKYLINE_WIDTH / nativeWidth)
    image.setAlpha(SKYLINE_ALPHA).setVisible(false)
    return image
  }

  private createCloudViews(scene: Phaser.Scene, depth: number): CloudView[] {
    const make = (cloud: Cloud, back: boolean): CloudView => {
      const makeImage = (): Phaser.GameObjects.Image =>
        scene.add
          .image(cloud.x, 0, CLOUD_TEXTURE_KEY)
          .setOrigin(0.5, 0.5)
          .setScrollFactor(0)
          .setDepth(depth)
          .setScale(cloud.r / CLOUD_TEXTURE_R)
          .setVisible(false)
      return { cloud, back, images: [makeImage(), makeImage()] as const }
    }
    return [
      ...CLOUDS_BACK.map((cloud) => make(cloud, true)),
      ...CLOUDS.map((cloud) => make(cloud, false)),
    ]
  }

  private createPropView(
    scene: Phaser.Scene,
    spec: ParallaxPropSpec,
    depth: number,
  ): PropView {
    const key = propTextureKey(spec.id)
    if (!scene.textures.exists(key)) {
      return { spec, image: null }
    }
    const image = scene.add
      .image(0, 0, key)
      .setScrollFactor(0)
      .setDepth(depth)
      .setScale(spec.scale)
      .setAlpha(spec.alpha)
      .setVisible(false)
    return { spec, image }
  }

  update(cameraY: number, timeMs: number, theme: ChapterTheme = CHAPTER_THEMES[3]): void {
    this.updateSkyline(cameraY, theme)
    this.drawFar(-cameraY * 0.12 + timeMs * 0.0012, -cameraY * 0.06 + timeMs * 0.0006, timeMs, theme)
    this.updateProps(cameraY, timeMs, theme)
    this.drawNear(-cameraY * 0.3 + timeMs * 0.004, theme)
  }

  private updateSkyline(cameraY: number, theme: ChapterTheme): void {
    const chapter = clamp(Math.round(theme.chapterId), 1, 6)
    const visibility = chapter <= 2 ? skylineVisibility(cameraY) : 0
    const alpha = clamp(SKYLINE_ALPHA * visibility, 0, 1)
    const visible = visibility > 0.002 && alpha > 0.002
    const baseY = SKYLINE_BASE_Y + skylineVerticalOffset(cameraY)
    for (const image of [this.skylineLeft, this.skylineRight]) {
      if (!image) continue
      image.setVisible(visible)
      if (visible) image.setY(baseY).setAlpha(alpha)
    }
  }

  private updateProps(cameraY: number, timeMs: number, theme: ChapterTheme): void {
    const chapter = Math.round(theme.chapterId)
    const g = this.far
    const lines = this.kiteLines
    lines.clear()
    for (const view of this.props) {
      const spec = view.spec
      const active = spec.chapter === chapter
      if (!active) {
        view.image?.setVisible(false)
        continue
      }
      const pose = propPoseAt(spec, cameraY, timeMs)
      const visible = pose.alpha > 0.002
      if (!visible) {
        view.image?.setVisible(false)
        continue
      }
      if (view.image) {
        view.image
          .setVisible(true)
          .setPosition(pose.x, pose.y)
          .setRotation(pose.rotation)
          .setAlpha(pose.alpha)
      } else {
        drawFallbackProp(g, spec.id, pose.x, pose.y, spec.scale, pose.rotation, pose.alpha)
      }
      if (spec.mode === 'float' && spec.id === 'kite') {
        const curve = kiteLineCurve(spec, pose, cameraY)
        if (curve) strokeKiteLine(lines, curve)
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

    this.updateClouds(cloudOffset, theme)
    this.drawCosmicDust(g, starOffset, theme)
    this.drawOrb(g, timeMs, theme)
    if (theme.starAlpha > 0) this.drawStars(g, starOffset, timeMs, theme)
  }

  private updateClouds(cloudOffset: number, theme: ChapterTheme): void {
    const baseAlpha = clamp(theme.cloudAlpha, 0, 1)
    const backOffset = cloudOffset * 0.58 + 130
    for (const view of this.cloudViews) {
      const offset = view.back ? backOffset : cloudOffset
      const factor = view.back ? 0.42 : 0.82
      const alpha = clamp(baseAlpha * view.cloud.weight * factor, 0, 1)
      if (alpha <= 0.002) {
        for (const image of view.images) image.setVisible(false)
        continue
      }
      const y = wrapSpan(view.cloud.y + offset, PARALLAX_FAR_SPAN)
      const ys = [y, y + PARALLAX_FAR_SPAN]
      for (let i = 0; i < view.images.length; i += 1) {
        view.images[i]
          .setVisible(true)
          .setPosition(view.cloud.x, ys[i])
          .setAlpha(alpha)
          .setTint(theme.cloudTint)
      }
    }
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
