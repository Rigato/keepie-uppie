import Phaser from 'phaser'
import type { ChapterDef, ChapterProgress, Medal } from '../core/chapters'
import { clamp } from '../core/math'
import { CHAPTER_THEMES } from '../game/chapter-themes'
import { FONT_MONO, FONT_SANS } from '../game/config'
import { CSS_PALETTE, PALETTE } from '../game/palette'
import { TUNING } from '../game/tuning'

const MEDAL_LABEL: Record<Medal, string> = {
  bronze: 'BRONZE',
  silver: 'SILVER',
  gold: 'GOLD',
}

const BAR = { width: 180, height: 3, y: 38 } as const
const PLATE = { width: 300, height: 76, radius: 10 } as const

/** Cor de destaque do capítulo; a barra e o sublinhado do banner acompanham o tema. */
function accentFor(chapter: ChapterDef): number {
  return CHAPTER_THEMES[chapter.id]?.accent ?? PALETTE.accent
}

/**
 * HUD de capítulo: rótulo e barra de meta no topo (scrim claro do PlayScene)
 * e banners curtos de entrada/conclusão. Nada aqui pausa input nem cobre a tela.
 */
export class ChapterHud {
  private readonly scene: Phaser.Scene
  private readonly label: Phaser.GameObjects.Text
  private readonly bar: Phaser.GameObjects.Graphics
  private readonly banner: Phaser.GameObjects.Container
  private readonly bannerAccent: Phaser.GameObjects.Graphics
  private readonly kicker: Phaser.GameObjects.Text
  private readonly title: Phaser.GameObjects.Text
  private readonly detail: Phaser.GameObjects.Text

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

    const plate = scene.add.graphics()
    plate.fillStyle(PALETTE.bgSoft, 0.82)
    plate.fillRoundedRect(
      -PLATE.width / 2,
      -PLATE.height / 2,
      PLATE.width,
      PLATE.height,
      PLATE.radius,
    )
    plate.lineStyle(1, PALETTE.accent, 0.5)
    plate.strokeRoundedRect(
      -PLATE.width / 2,
      -PLATE.height / 2,
      PLATE.width,
      PLATE.height,
      PLATE.radius,
    )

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
      .container(center, 200, [plate, this.bannerAccent, this.kicker, this.title, this.detail])
      .setScrollFactor(0)
      .setDepth(100)
      .setVisible(false)
  }

  setChapter(chapter: ChapterDef, progress: ChapterProgress): void {
    const legend = !progress.next || !Number.isFinite(chapter.goal)
    this.label.setText(legend ? 'LENDA' : `CHAPTER ${chapter.id} · ${chapter.name}`)
    this.label.setVisible(true)
    this.update(progress)
  }

  update(progress: ChapterProgress): void {
    const legend = !progress.next || !Number.isFinite(progress.chapter.goal)
    if (legend) {
      // O último capítulo não tem meta: rótulo curto, sem barra competindo.
      this.label.setText('LENDA')
    }
    this.drawBar(progress.progress, legend, progress.chapter)
  }

  flashChapter(chapter: ChapterDef): void {
    this.showBanner(`CHAPTER ${chapter.id}`, chapter.name, '', chapter)
  }

  flashComplete(chapter: ChapterDef, medal: Medal | null): void {
    this.showBanner(
      'CHAPTER COMPLETE',
      chapter.name,
      medal ? `MEDAL ${MEDAL_LABEL[medal]}` : 'GOAL REACHED',
      chapter,
    )
  }

  hide(): void {
    this.scene.tweens.killTweensOf(this.banner)
    this.banner.setVisible(false)
    this.label.setVisible(false)
    this.bar.setVisible(false)
  }

  private drawBar(progress: number, legend: boolean, chapter: ChapterDef): void {
    const g = this.bar
    g.clear()
    if (legend) {
      g.setVisible(false)
      return
    }
    g.setVisible(true)
    const x = TUNING.world.width / 2 - BAR.width / 2
    g.fillStyle(PALETTE.ink, 0.14)
    g.fillRect(x, BAR.y, BAR.width, BAR.height)
    g.fillStyle(accentFor(chapter), 0.95)
    g.fillRect(x, BAR.y, BAR.width * clamp(progress, 0, 1), BAR.height)
  }

  private showBanner(
    kicker: string,
    title: string,
    detail: string,
    chapter: ChapterDef,
  ): void {
    this.kicker.setText(kicker)
    this.title.setText(title)
    this.detail.setText(detail)
    this.detail.setVisible(detail.length > 0)

    const accent = accentFor(chapter)
    this.bannerAccent.clear()
    this.bannerAccent.lineStyle(2, accent, 0.9)
    this.bannerAccent.lineBetween(-56, 30, 56, 30)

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
