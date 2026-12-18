import Phaser from 'phaser'
import { smoothstep } from '../core/math'
import { FONT_SANS } from '../game/config'
import { CSS_PALETTE, PALETTE } from '../game/palette'
import { TUNING } from '../game/tuning'

/**
 * Linha física do recorde `BEST` no mundo (B2.6).
 *
 * Desenha em coordenadas de MUNDO uma linha horizontal dourada tracejada em
 * `startY - bestMeters * pxPerMeter` (mesma fórmula de `metersFromTop`), de
 * parede a parede (`wallWidth`..`width - wallWidth`), com tag compacta
 * `BEST <N> m` em uma placa azul-marinho (texto creme, bandeirinha dourada).
 *
 * Container/coordenadas: passe `contentBack` no construtor para a linha ser
 * adicionada ao container de gameplay e acompanhar o recuo de zoom
 * (`applyContentZoom`) exatamente como bola/obstáculos; o depth local fica 0
 * (atrás dos obstáculos, que usam 4–6). Sem container, os objetos vão para a
 * raiz da cena em depth 6.8 (abaixo do scrim 8/contentBack 6.9) — funciona,
 * mas não acompanha o zoom do conteúdo.
 *
 * API:
 * - `setBest(meters, pxPerMeter?, startY?)` recalcula a altitude e o texto;
 *   metros <= 0 escondem a linha.
 * - `setY(worldY)` posiciona a linha diretamente em uma altitude de mundo.
 * - `setVisible(v)` liga/desliga (mantém o estado de metros > 0).
 * - `destroy()` libera Graphics e Text (sem listeners/tweens).
 */

const LINE_THICKNESS = 2.5
const TAG_FONT_SIZE = 18
const TAG_GAP = 10
const TAG_PAD_Y = 4
const TAG_PAD_RIGHT = 9
const FLAG_SPACE = 16
const PLATE_RADIUS = 6

/** Depth quando a linha é adicionada direto na cena (sem container). */
export const BEST_LINE_DEPTH = 6.8

export class BestLine {
  private readonly gfx: Phaser.GameObjects.Graphics
  private readonly label: Phaser.GameObjects.Text
  private enabled = true
  private hasBest = false
  private pxPerMeter: number = TUNING.physics.pxPerMeter
  private startY: number = TUNING.run.spawnY
  private lineY = 0
  /** Centro local (no container) da placa/label, usado para o fade no topo. */
  private tagCenterY = 0
  /** Alpha atual calculado pela posição de tela da placa (1 = fora do scrim). */
  private fadeAlpha = 1
  private destroyed = false

  constructor(scene: Phaser.Scene, container?: Phaser.GameObjects.Container) {
    this.gfx = scene.add.graphics()
    this.label = scene.add
      .text(0, 0, '', {
        fontFamily: FONT_SANS,
        fontSize: `${TAG_FONT_SIZE}px`,
        color: CSS_PALETTE.cream,
        fontStyle: 'bold',
      })
      .setOrigin(0, 0.5)
      .setLetterSpacing(1)

    if (container) {
      this.gfx.setDepth(0)
      this.label.setDepth(0)
      container.add([this.gfx, this.label])
    } else {
      this.gfx.setDepth(BEST_LINE_DEPTH)
      this.label.setDepth(BEST_LINE_DEPTH)
    }

    this.applyVisibility(false)
  }

  /**
   * Altitude recorde em metros. `startY` é a altitude de mundo do zero de
   * metros (em `PlayScene`, `this.startY` após `markStarted`) e `pxPerMeter`
   * é `TUNING.physics.pxPerMeter`.
   */
  setBest(
    meters: number,
    pxPerMeter: number = TUNING.physics.pxPerMeter,
    startY: number = TUNING.run.spawnY,
  ): void {
    if (this.destroyed) return
    const safeMeters = Number.isFinite(meters) ? Math.max(0, meters) : 0
    if (Number.isFinite(pxPerMeter) && pxPerMeter > 0) this.pxPerMeter = pxPerMeter
    if (Number.isFinite(startY)) this.startY = startY
    this.hasBest = safeMeters > 0
    this.lineY = this.startY - safeMeters * this.pxPerMeter
    this.label.setText(`BEST ${Math.floor(safeMeters)} m`)
    this.redraw()
  }

  /** Posiciona a linha diretamente em uma coordenada Y de mundo. */
  setY(worldY: number): void {
    if (this.destroyed || !Number.isFinite(worldY)) return
    this.lineY = worldY
    this.redraw()
  }

  setVisible(visible: boolean): void {
    if (this.destroyed) return
    this.enabled = visible
    this.redraw()
  }

  /** Posição local (no container) do centro da placa/label `BEST <N> m`. */
  getTagCenterY(): number {
    return this.tagCenterY
  }

  /**
   * Ajusta a opacidade da linha e da placa conforme a posição de TELA (u) da
   * placa: 1 a partir de `tagFadeScreenY` e 0 em `tagFadeScreenY - tagFadeRange`
   * (sob o scrim/HUD superior). Não mexe em `enabled`/`hasBest`.
   */
  updateScreenFade(screenY: number): void {
    if (this.destroyed || !Number.isFinite(screenY)) return
    const threshold = TUNING.bestLine.tagFadeScreenY
    const range = Math.max(1, TUNING.bestLine.tagFadeRange)
    const alpha = smoothstep(threshold - range, threshold, screenY)
    if (alpha === this.fadeAlpha) return
    this.fadeAlpha = alpha
    this.applyFade()
  }

  private applyFade(): void {
    this.gfx.setAlpha(this.fadeAlpha)
    this.label.setAlpha(this.fadeAlpha)
  }

  private applyVisibility(visible: boolean): void {
    this.gfx.setVisible(visible)
    this.label.setVisible(visible)
  }

  private redraw(): void {
    if (this.destroyed) return
    const show = this.enabled && this.hasBest
    this.applyVisibility(show)
    if (!show) {
      this.gfx.clear()
      return
    }

    const g = this.gfx
    const y = this.lineY
    const startX = TUNING.world.wallWidth
    const endX = TUNING.world.width - TUNING.world.wallWidth
    const dash = TUNING.bestLine.dashLength
    const gap = TUNING.bestLine.gapLength
    g.clear()

    // Sombra discreta sob o tracejado para o dourado não sumir no céu claro.
    g.lineStyle(LINE_THICKNESS + 1, PALETTE.inkNavy, 0.3)
    this.drawDashes(startX, endX, y + 1.5, dash, gap)
    g.lineStyle(LINE_THICKNESS, PALETTE.gold, 0.95)
    this.drawDashes(startX, endX, y, dash, gap)

    // Tag compacta "BEST <N> m" com bandeirinha dourada, acima da linha à esquerda.
    const textW = this.label.width
    const textH = this.label.height
    const plateX = startX + 8
    const plateH = textH + TAG_PAD_Y * 2
    const plateBottom = y - TAG_GAP
    const plateTop = plateBottom - plateH
    const plateW = FLAG_SPACE + textW + TAG_PAD_RIGHT
    const centerY = plateTop + plateH / 2

    g.fillStyle(PALETTE.inkNavy, 0.86)
    g.fillRoundedRect(plateX, plateTop, plateW, plateH, PLATE_RADIUS)
    g.lineStyle(1.5, PALETTE.gold, 0.9)
    g.strokeRoundedRect(plateX, plateTop, plateW, plateH, PLATE_RADIUS)
    g.fillStyle(PALETTE.gold, 1)
    g.fillTriangle(plateX + 7, centerY - 5, plateX + 7, centerY + 5, plateX + 13, centerY)
    this.label.setPosition(plateX + FLAG_SPACE, centerY)
    this.tagCenterY = centerY
    this.applyFade()
  }

  private drawDashes(
    startX: number,
    endX: number,
    y: number,
    dash: number,
    gap: number,
  ): void {
    const step = dash + gap
    if (step <= 0) return
    for (let x = startX; x < endX; x += step) {
      const x2 = Math.min(x + dash, endX)
      this.gfx.lineBetween(x, y, x2, y)
    }
  }

  destroy(): void {
    if (this.destroyed) return
    this.destroyed = true
    this.gfx.destroy()
    this.label.destroy()
  }
}
