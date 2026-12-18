import Phaser from 'phaser'
import { CHAPTER_THEMES, type ChapterTheme } from '../game/chapter-themes'
import { FONT_MONO } from '../game/config'
import { TUNING } from '../game/tuning'

/** Geometria presa à tela: canto superior direito, abaixo do botão de pausa. */
const BAR = {
  width: 140,
  height: 6,
  top: 150,
  labelY: 142,
  /** Realce curto de toque bloqueado; o instante é marcado no primeiro `set`. */
  bumpMs: 180,
  fullAlpha: 0.55,
} as const

function toCss(color: number): string {
  return `#${(color & 0xffffff).toString(16).padStart(6, '0')}`
}

/**
 * Barra de estamina: presa à tela, abaixo do pause e longe dos chips de
 * powerup (que ficam na esquerda). Só desenha; a regra vive em `core/stamina.ts`.
 *
 * `set` recebe o relógio da cena para pulsar na exaustão sem tween por frame;
 * `bump` apenas sinaliza o realce, que é datado no próximo `set`.
 */
export class StaminaBar {
  private readonly gfx: Phaser.GameObjects.Graphics
  /** Texto exposto para o smoke e o debug (rótulo STAMINA / EXHAUSTED). */
  readonly label: Phaser.GameObjects.Text

  private theme: ChapterTheme = CHAPTER_THEMES[3]
  private bumpPending = false
  private bumpUntil = -1
  private lastLabel = 'STAMINA'
  private lastColor: string = toCss(CHAPTER_THEMES[3].hudInkDim)
  private lastBold = false
  private lastRatio = 1
  private lastExhausted = false
  private lastTimeMs = 0

  constructor(scene: Phaser.Scene) {
    const right = TUNING.world.width - TUNING.ui.hudMargin

    this.gfx = scene.add.graphics().setScrollFactor(0).setDepth(100)
    this.label = scene.add
      .text(right, BAR.labelY, 'STAMINA', {
        fontFamily: FONT_MONO,
        fontSize: '9px',
        color: this.lastColor,
      })
      .setOrigin(1, 1)
      .setLetterSpacing(2)
      .setScrollFactor(0)
      .setDepth(100)

    this.redraw()
  }

  /** Cores do rótulo, da barra e do perigo acompanham o tema do capítulo. */
  applyTheme(theme: ChapterTheme): void {
    this.theme = theme
    const bumped = this.lastTimeMs < this.bumpUntil
    const color = toCss(this.lastExhausted || bumped ? theme.hudDanger : theme.hudInkDim)
    if (color !== this.lastColor) {
      this.label.setColor(color)
      this.lastColor = color
    }
    // Redesenha já com o último estado para a barra não ficar um frame atrás
    // do tema (e não nascer com as cores do C3 até o primeiro `set`).
    this.redraw()
  }

  /** Realce curto no rótulo/borda quando um toque é bloqueado. */
  bump(): void {
    this.bumpPending = true
  }

  set(ratio: number, exhausted: boolean, timeMs: number): void {
    if (this.bumpPending) {
      this.bumpUntil = timeMs + BAR.bumpMs
      this.bumpPending = false
    }

    this.lastRatio = Number.isFinite(ratio) ? Math.min(1, Math.max(0, ratio)) : 0
    this.lastExhausted = exhausted
    this.lastTimeMs = timeMs
    const bumped = timeMs < this.bumpUntil

    const text = exhausted ? 'EXHAUSTED' : 'STAMINA'
    const dangerCss = toCss(this.theme.hudDanger)
    const inkDimCss = toCss(this.theme.hudInkDim)
    const color = exhausted || bumped ? dangerCss : inkDimCss
    if (text !== this.lastLabel) {
      this.label.setText(text)
      this.lastLabel = text
    }
    if (color !== this.lastColor) {
      this.label.setColor(color)
      this.lastColor = color
    }
    if (exhausted !== this.lastBold) {
      this.label.setFontStyle(exhausted ? 'bold' : 'normal')
      this.lastBold = exhausted
    }
    this.label.setAlpha(exhausted || bumped ? 1 : 0.85)

    this.redraw()
  }

  private redraw(): void {
    const r = this.lastRatio
    const exhausted = this.lastExhausted
    const timeMs = this.lastTimeMs
    const bumped = timeMs < this.bumpUntil
    const x = TUNING.world.width - TUNING.ui.hudMargin - BAR.width
    const fill = exhausted || r < 0.2 ? this.theme.hudDanger : this.theme.hudAccent
    // Cheia e em repouso fica discreta; drenando, acende; na exaustão pulsa
    // enquanto a barra enche (o preenchimento continua visível).
    const alpha = exhausted
      ? 0.6 + 0.4 * (0.5 + 0.5 * Math.sin(timeMs / 95))
      : r >= 0.999
        ? BAR.fullAlpha
        : 1
    const borderColor = exhausted || bumped ? this.theme.hudDanger : this.theme.hudInkDim
    const borderAlpha = bumped ? 1 : exhausted ? 0.7 : 0.35

    this.draw(x, r, exhausted, bumped, alpha, fill, borderColor, borderAlpha)
  }

  setVisible(visible: boolean): void {
    this.gfx.setVisible(visible)
    this.label.setVisible(visible)
  }

  private draw(
    x: number,
    ratio: number,
    exhausted: boolean,
    bumped: boolean,
    fillAlpha: number,
    fill: number,
    border: number,
    borderAlpha: number,
  ): void {
    const g = this.gfx
    g.clear()
    g.fillStyle(this.theme.hudInk, 0.14)
    g.fillRect(x, BAR.top, BAR.width, BAR.height)
    if (ratio > 0) {
      g.fillStyle(fill, fillAlpha)
      g.fillRect(x, BAR.top, BAR.width * ratio, BAR.height)
    }
    g.lineStyle(bumped ? 2 : 1, border, borderAlpha)
    g.strokeRect(x, BAR.top, BAR.width, BAR.height)
    // Na exaustão, um realce discreto na borda reforça a barra enchendo.
    if (exhausted) {
      g.fillStyle(this.theme.hudDanger, 0.08)
      g.fillRect(x - 2, BAR.top - 2, BAR.width + 4, BAR.height + 4)
    }
  }
}
