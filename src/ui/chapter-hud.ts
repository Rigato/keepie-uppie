import Phaser from 'phaser'
import type { ChapterDef, ChapterProgress, Medal } from '../core/chapters'
import { clamp } from '../core/math'
import { CHAPTER_THEMES, type ChapterTheme } from '../game/chapter-themes'
import { FONT_MONO, FONT_SANS } from '../game/config'
import { CSS_PALETTE } from '../game/palette'
import { TUNING } from '../game/tuning'

const MEDAL_LABEL: Record<Medal, string> = {
  bronze: 'BRONZE',
  silver: 'SILVER',
  gold: 'GOLD',
}

const LEGEND_LABEL = 'LEGEND'
const BAR = { width: 160, height: 3, y: 38 } as const
const PLATE = { width: 300, height: 76, radius: 10 } as const

function toCss(color: number): string {
  return `#${(color & 0xffffff).toString(16).padStart(6, '0')}`
}

/**
 * HUD de capítulo: rótulo e barra de meta no topo e banners curtos de
 * entrada/conclusão. Nada aqui pausa input nem cobre a tela.
 */
export class ChapterHud {
  private readonly scene: Phaser.Scene
  private readonly label: Phaser.GameObjects.Text
  private readonly bar: Phaser.GameObjects.Graphics
  private readonly plate: Phaser.GameObjects.Graphics
  private readonly banner: Phaser.GameObjects.Container
  private readonly bannerAccent: Phaser.GameObjects.Graphics
  private readonly kicker: Phaser.GameObjects.Text
  private readonly title: Phaser.GameObjects.Text
  private readonly detail: Phaser.GameObjects.Text
  private theme: ChapterTheme = CHAPTER_THEMES[3]
  private lastProgress: ChapterProgress | null = null

  constructor(scene: Phaser.Scene) {
    this.scene = scene
    const center = TUNING.world.width / 2

    this.label = scene.add
      .text(center, 24, '', {
        fontFamily: FONT_SANS,
        fontSize: '13px',
        color: CSS_PALETTE.ink,
        fontStyle: 'bold',
      })
      .setOrigin(0.5)
      .setLetterSpacing(2)
      .setScrollFactor(0)
      .setDepth(100)
      .setVisible(false)

    this.bar = scene.add.graphics().setScrollFactor(0).setDepth(100).setVisible(false)

    this.plate = scene.add.graphics()

    this.bannerAccent = scene.add.graphics()
    this.kicker = scene.add
      .text(0, -20, '', {
        fontFamily: FONT_MONO,
        fontSize: '10px',
        color: CSS_PALETTE.inkDim,
      })
      .setOrigin(0.5)
      .setLetterSpacing(2)
    this.title = scene.add
      .text(0, 0, '', {
        fontFamily: FONT_SANS,
        fontSize: '23px',
        color: CSS_PALETTE.ink,
        fontStyle: 'bold',
      })
      .setOrigin(0.5)
      .setLetterSpacing(3)
    this.detail = scene.add
      .text(0, 19, '', {
        fontFamily: FONT_SANS,
        fontSize: '11px',
        color: CSS_PALETTE.ball,
        fontStyle: 'bold',
      })
      .setOrigin(0.5)
      .setLetterSpacing(2)

    this.banner = scene.add
      .container(center, 200, [
        this.plate,
        this.bannerAccent,
        this.kicker,
        this.title,
        this.detail,
      ])
      .setScrollFactor(0)
      .setDepth(100)
      .setVisible(false)

    this.applyTheme(this.theme)
  }

  /** Cores da placa, barra, textos e banner acompanham o tema do capítulo. */
  applyTheme(theme: ChapterTheme): void {
    this.theme = theme

    const plate = this.plate
    plate.clear()
    plate.fillStyle(theme.hudPlate, 0.86)
    plate.fillRoundedRect(
      -PLATE.width / 2,
      -PLATE.height / 2,
      PLATE.width,
      PLATE.height,
      PLATE.radius,
    )
    plate.lineStyle(1, theme.hudPlateStroke, 0.9)
    plate.strokeRoundedRect(
      -PLATE.width / 2,
      -PLATE.height / 2,
      PLATE.width,
      PLATE.height,
      PLATE.radius,
    )

    this.label.setColor(toCss(theme.hudInk))
    this.kicker.setColor(toCss(theme.hudInkDim))
    this.title.setColor(toCss(theme.hudInk))
    this.detail.setColor(toCss(theme.hudAccent))
    this.drawBannerAccent()

    if (this.lastProgress) {
      const legend =
        !this.lastProgress.next || !Number.isFinite(this.lastProgress.chapter.goal)
      this.drawBar(this.lastProgress.progress, legend)
    }
  }

  setChapter(chapter: ChapterDef, progress: ChapterProgress): void {
    const legend = !progress.next || !Number.isFinite(chapter.goal)
    this.label.setText(legend ? LEGEND_LABEL : `CHAPTER ${chapter.id} · ${chapter.name}`)
    this.label.setVisible(true)
    this.update(progress)
  }

  update(progress: ChapterProgress): void {
    this.lastProgress = progress
    const legend = !progress.next || !Number.isFinite(progress.chapter.goal)
    if (legend) {
      // O último capítulo não tem meta: rótulo curto, sem barra competindo.
      this.label.setText(LEGEND_LABEL)
    }
    this.drawBar(progress.progress, legend)
  }

  flashChapter(chapter: ChapterDef): void {
    this.showBanner(`CHAPTER ${chapter.id}`, chapter.name, '')
  }

  flashComplete(chapter: ChapterDef, medal: Medal | null): void {
    this.showBanner(
      'CHAPTER COMPLETE',
      chapter.name,
      medal ? `MEDAL ${MEDAL_LABEL[medal]}` : 'GOAL REACHED',
    )
  }

  hide(): void {
    this.scene.tweens.killTweensOf(this.banner)
    this.banner.setVisible(false).setAlpha(1)
    this.label.setVisible(false)
    this.bar.setVisible(false)
  }

  private drawBar(progress: number, legend: boolean): void {
    const g = this.bar
    g.clear()
    if (legend) {
      g.setVisible(false)
      return
    }
    g.setVisible(true)
    const x = TUNING.world.width / 2 - BAR.width / 2
    g.fillStyle(this.theme.hudInk, 0.14)
    g.fillRect(x, BAR.y, BAR.width, BAR.height)
    g.fillStyle(this.theme.hudAccent, 0.95)
    g.fillRect(x, BAR.y, BAR.width * clamp(progress, 0, 1), BAR.height)
  }

  private drawBannerAccent(): void {
    this.bannerAccent.clear()
    this.bannerAccent.lineStyle(2, this.theme.hudAccent, 0.9)
    this.bannerAccent.lineBetween(-56, 30, 56, 30)
  }

  private showBanner(kicker: string, title: string, detail: string): void {
    this.kicker.setText(kicker)
    this.title.setText(title)
    this.detail.setText(detail)
    this.detail.setVisible(detail.length > 0)
    this.drawBannerAccent()

    this.scene.tweens.killTweensOf(this.banner)
    this.banner.setVisible(true).setAlpha(0)
    // fade in (180) + hold (900) + fade out (480) ≈ 1,6 s, sem travar input.
    this.scene.tweens.add({
      targets: this.banner,
      alpha: 1,
      duration: 180,
      ease: 'Quad.out',
      onComplete: () => {
        this.scene.tweens.add({
          targets: this.banner,
          alpha: 0,
          delay: 900,
          duration: 480,
          ease: 'Quad.in',
          onComplete: () => this.banner.setVisible(false),
        })
      },
    })
  }
}
