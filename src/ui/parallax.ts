import Phaser from 'phaser'
import { clamp } from '../core/math'
import { CHAPTER_THEMES, type ChapterTheme } from '../game/chapter-themes'
import { TUNING } from '../game/tuning'

/**
 * Duas camadas de paralaxe, propositalmente simples:
 * - distante: astro do capítulo, nuvens e estrelas (12% / 6% da câmera);
 * - próxima: riscos de vento, mais rápidos (30% da câmera).
 *
 * O tema (padrão = C3, o céu clássico do título) controla tintas e alphas: as
 * nuvens esmaecem nos capítulos escuros enquanto as estrelas aparecem. Há um
 * drift de tempo mínimo para o céu não congelar quando a câmera está parada.
 * Tudo com alpha baixo para não competir com bola/obstáculos.
 */
const FAR_SPAN = 760
const NEAR_SPAN = 560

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

const CLOUDS: readonly Cloud[] = [
  { x: 112, y: 36, r: 62, weight: 1 },
  { x: 338, y: 132, r: 48, weight: 0.86 },
  { x: 206, y: 262, r: 68, weight: 0.81 },
  { x: 430, y: 366, r: 54, weight: 0.95 },
  { x: 126, y: 498, r: 44, weight: 0.86 },
  { x: 304, y: 618, r: 64, weight: 0.76 },
  { x: 448, y: 704, r: 40, weight: 0.9 },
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
      y: next() * FAR_SPAN,
      r: 0.8 + next() * 1.1,
      weight: 0.55 + next() * 0.45,
      phase: next() * Math.PI * 2,
    })
  }
  return stars
}

const STARS = makeStars(52)

function wrap(value: number, span: number): number {
  return ((value % span) + span) % span
}

export class Parallax {
  private readonly far: Phaser.GameObjects.Graphics
  private readonly near: Phaser.GameObjects.Graphics

  constructor(scene: Phaser.Scene, depth = 2) {
    this.far = scene.add.graphics().setScrollFactor(0).setDepth(depth)
    this.near = scene.add.graphics().setScrollFactor(0).setDepth(depth + 0.1)
  }

  update(cameraY: number, timeMs: number, theme: ChapterTheme = CHAPTER_THEMES[3]): void {
    this.drawFar(-cameraY * 0.12 + timeMs * 0.0012, -cameraY * 0.06 + timeMs * 0.0006, timeMs, theme)
    this.drawNear(-cameraY * 0.3 + timeMs * 0.004, theme)
  }

  private drawFar(cloudOffset: number, starOffset: number, timeMs: number, theme: ChapterTheme): void {
    const g = this.far
    g.clear()

    this.drawOrb(g, timeMs, theme)
    if (theme.cloudAlpha > 0) {
      for (const cloud of CLOUDS) {
        const y = wrap(cloud.y + cloudOffset, FAR_SPAN)
        g.fillStyle(theme.cloudTint, clamp(theme.cloudAlpha * cloud.weight, 0, 1))
        g.fillEllipse(cloud.x, y, cloud.r * 1.7, cloud.r * 0.75)
        g.fillEllipse(cloud.x, y + FAR_SPAN, cloud.r * 1.7, cloud.r * 0.75)
      }
    }
    if (theme.starAlpha > 0) {
      const base = clamp(theme.starAlpha, 0, 1)
      for (const star of STARS) {
        const twinkle = 0.78 + 0.22 * Math.sin(timeMs * 0.0022 + star.phase)
        const alpha = base * star.weight * twinkle
        const y = wrap(star.y + starOffset, FAR_SPAN)
        g.fillStyle(0xffffff, alpha)
        g.fillCircle(star.x, y, star.r)
        g.fillCircle(star.x, y + FAR_SPAN, star.r)
      }
    }
  }

  private drawOrb(g: Phaser.GameObjects.Graphics, timeMs: number, theme: ChapterTheme): void {
    const orb = theme.orb
    if (!orb || orb.alpha <= 0) return

    // Posição fixa na tela, com um balanço temporal bem lento (sem salto de
    // wrap quando a câmera sobe milhares de unidades).
    const y = orb.y + Math.sin(timeMs * 0.00035) * 5
    g.fillStyle(orb.color, Math.min(1, orb.alpha))
    g.fillCircle(orb.x, y, orb.radius)
    if (!orb.ring) return

    g.save()
    g.translateCanvas(orb.x, y)
    g.rotateCanvas(-0.32)
    g.lineStyle(3, orb.color, Math.min(1, orb.alpha * 0.9))
    g.strokeEllipse(0, 0, orb.radius * 2.7, orb.radius * 0.7)
    g.lineStyle(1, orb.color, Math.min(1, orb.alpha * 0.5))
    g.strokeEllipse(0, 0, orb.radius * 3.05, orb.radius * 0.9)
    g.restore()
  }

  private drawNear(offset: number, theme: ChapterTheme): void {
    const g = this.near
    g.clear()
    if (theme.streakAlpha <= 0) return

    for (const streak of STREAKS) {
      const y = wrap(streak.y + offset, NEAR_SPAN)
      g.lineStyle(2, theme.streakColor, clamp(theme.streakAlpha * streak.weight, 0, 1))
      g.lineBetween(streak.x, y, streak.x - 2, y + streak.length)
      g.lineBetween(streak.x, y + NEAR_SPAN, streak.x - 2, y + NEAR_SPAN + streak.length)
    }
  }
}
