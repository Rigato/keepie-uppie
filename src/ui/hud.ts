import Phaser from 'phaser'
import type { ChapterTheme } from '../game/chapter-themes'
import { FONT_MONO, FONT_SANS } from '../game/config'
import { CSS_PALETTE, PALETTE } from '../game/palette'
import { TUNING } from '../game/tuning'
import { formatMeters } from '../platform/storage'

function toCss(color: number): string {
  return `#${(color & 0xffffff).toString(16).padStart(6, '0')}`
}

/** HUD em unidades de mundo, preso à tela (scrollFactor 0). */
export class Hud {
  private readonly altitudeLabel: Phaser.GameObjects.Text
  private readonly altitudeValue: Phaser.GameObjects.Text
  private readonly bestLabel: Phaser.GameObjects.Text
  private readonly coinIcon: Phaser.GameObjects.Arc
  private readonly coinValue: Phaser.GameObjects.Text

  constructor(scene: Phaser.Scene, bestMeters = 0) {
    const m = TUNING.ui.hudMargin

    this.altitudeLabel = scene.add
      .text(m, m - 4, 'ALTITUDE', {
        fontFamily: FONT_SANS,
        fontSize: '12px',
        color: CSS_PALETTE.inkDim,
      })
      .setLetterSpacing(3)
      .setScrollFactor(0)
      .setDepth(100)

    // Fonte reduzida para 5 dígitos ("12450 m") não encostarem no bloco central.
    this.altitudeValue = scene.add
      .text(m - 2, m + 8, formatMeters(0), {
        fontFamily: FONT_MONO,
        fontSize: '32px',
        color: CSS_PALETTE.ink,
        fontStyle: 'bold',
      })
      .setOrigin(0, 0)
      .setScrollFactor(0)
      .setDepth(100)

    this.bestLabel = scene.add
      .text(m, m + 56, `BEST ${formatMeters(bestMeters)}`, {
        fontFamily: FONT_SANS,
        fontSize: '12px',
        color: CSS_PALETTE.inkDim,
      })
      .setLetterSpacing(2)
      .setScrollFactor(0)
      .setDepth(100)

    const right = TUNING.world.width - m

    this.coinIcon = scene.add
      .circle(right - 74, m + 8, 9, PALETTE.coin)
      .setStrokeStyle(2, PALETTE.ballShade, 0.85)
      .setScrollFactor(0)
      .setDepth(100)

    this.coinValue = scene.add
      .text(right, m - 12, '0', {
        fontFamily: FONT_MONO,
        fontSize: '30px',
        color: CSS_PALETTE.ink,
        fontStyle: 'bold',
      })
      .setOrigin(1, 0)
      .setScrollFactor(0)
      .setDepth(100)
  }

  /** Cores do HUD seguem o tema do capítulo (claro em C1–C3, escuro em C4–C6). */
  applyTheme(theme: ChapterTheme): void {
    this.altitudeLabel.setColor(toCss(theme.hudInkDim))
    this.altitudeValue.setColor(toCss(theme.hudInk))
    this.bestLabel.setColor(toCss(theme.hudInkDim))
    this.coinValue.setColor(toCss(theme.hudInk))
    this.coinIcon.setStrokeStyle(2, theme.hudPlateStroke, 0.9)
  }

  setVisible(visible: boolean): void {
    this.altitudeLabel.setVisible(visible)
    this.altitudeValue.setVisible(visible)
    this.bestLabel.setVisible(visible)
    this.coinIcon.setVisible(visible)
    this.coinValue.setVisible(visible)
  }

  setMeters(meters: number): void {
    this.altitudeValue.setText(formatMeters(meters))
  }

  setCoins(coins: number): void {
    this.coinValue.setText(String(coins))
  }

  setBest(meters: number): void {
    this.bestLabel.setText(`BEST ${formatMeters(meters)}`)
  }
}
