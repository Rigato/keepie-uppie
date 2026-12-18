import type Phaser from 'phaser'
import { deathLineIntensity } from '../core/death-line'
import { PALETTE } from '../game/palette'
import { TUNING } from '../game/tuning'

/**
 * Linha de morte com presença e urgência (Onda 5 / B5.2).
 *
 * Screen-space (`scrollFactor 0`): glow quente `amber` → `coral` subindo da
 * borda inferior + linha fina coral. Em repouso fica sutil; quando a bola cai
 * abaixo de `TUNING.deathLine.warnRatio` a intensidade sobe e pulsa junto com
 * o CLUTCH! (`clutchPulse`). Depth 9.4: acima do conteúdo (9) e abaixo da
 * faixa CLUTCH! (9.5), HUD (100) e barra de consumíveis (102), então nunca
 * cobre os botões da barra.
 */
export const DEATH_LINE_DEPTH = 9.4

export class DeathLineView {
  private readonly glow: Phaser.GameObjects.Graphics
  private readonly line: Phaser.GameObjects.Graphics
  private readonly height: number
  private enabled = true
  private destroyed = false

  constructor(
    scene: Phaser.Scene,
    width: number = TUNING.world.width,
    height: number = TUNING.world.height,
  ) {
    this.height = height
    const peakHeight = TUNING.deathLine.peakGlowHeight

    // Gradiente: topo transparente (âmbar) descendo para coral opaco.
    this.glow = scene.add
      .graphics()
      .setScrollFactor(0)
      .setDepth(DEATH_LINE_DEPTH)
      .setVisible(false)
    this.glow.fillGradientStyle(
      PALETTE.amber,
      PALETTE.amber,
      PALETTE.coral,
      PALETTE.coral,
      0,
      0,
      1,
      1,
    )
    this.glow.fillRect(0, 0, width, peakHeight)

    this.line = scene.add
      .graphics()
      .setScrollFactor(0)
      .setDepth(DEATH_LINE_DEPTH + 0.01)
      .setVisible(false)
    const thickness = TUNING.deathLine.lineThickness
    this.line.fillStyle(PALETTE.coral, 1)
    this.line.fillRect(0, height - thickness, width, thickness)
  }

  /** Recebe a fração Y da bola na tela (0 topo..1 base), `vy` e o relógio. */
  update(screenYRatio: number, vy: number, nowMs: number): void {
    if (this.destroyed || !this.enabled) return
    const intensity = deathLineIntensity(screenYRatio, vy, nowMs)
    const peakHeight = TUNING.deathLine.peakGlowHeight
    const glowHeight = Math.max(1, intensity.glowHeight)
    this.glow
      .setPosition(0, this.height - glowHeight)
      .setScale(1, glowHeight / peakHeight)
      .setAlpha(intensity.glowAlpha)
      .setVisible(intensity.glowAlpha > 0.001)
    this.line.setAlpha(intensity.lineAlpha).setVisible(true)
  }

  setVisible(visible: boolean): void {
    this.enabled = visible
    if (!visible) {
      this.glow.setVisible(false)
      this.line.setVisible(false)
    }
  }

  destroy(): void {
    if (this.destroyed) return
    this.destroyed = true
    this.glow.destroy()
    this.line.destroy()
  }
}
