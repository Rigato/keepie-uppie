import Phaser from 'phaser'
import { clamp, smoothstep01 } from '../core/math'
import { PALETTE } from '../game/palette'
import { TUNING } from '../game/tuning'

/**
 * Faixa visual da zona `CLUTCH!` (B2.2).
 *
 * Screen-space (`scrollFactor 0`), largura/altura lógicas do jogo (540×1080
 * por padrão), ancorada na borda inferior: um gradiente quente `amber` →
 * `coral` sobe `TUNING.clutch.bandHeight` (140 u) e pulsa em alpha crescente
 * conforme a bola cai de `zoneRatio` (80%) até a linha de morte (100%).
 *
 * Depth 9.5: acima do scrim (8) e do conteúdo (contentFront 9), abaixo de
 * `exhaustOverlay` (90) e do HUD (100). Destruível e sem listeners.
 */

/** Depth da faixa (entre 9.5 e 12, abaixo do HUD 100 e do overlay 90). */
export const CLUTCH_ZONE_DEPTH = 9.5

/**
 * Alpha puro da faixa: 0 abaixo de `zoneRatio` ou com a bola subindo
 * (`vy <= 0`); cresce até `pulseMaxAlpha` perto da linha de morte, com
 * pulsação suave em `nowMs`.
 */
export function clutchZonePulseAlpha(screenYRatio: number, vy: number, nowMs: number): number {
  const { zoneRatio, pulseMaxAlpha } = TUNING.clutch
  if (!Number.isFinite(screenYRatio) || !Number.isFinite(vy)) return 0
  if (vy <= 0 || screenYRatio < zoneRatio) return 0
  if (zoneRatio >= 1) return 0

  const ratio = clamp((screenYRatio - zoneRatio) / (1 - zoneRatio), 0, 1)
  const ramp = smoothstep01(ratio)
  const safeNow = Number.isFinite(nowMs) ? nowMs : 0
  const pulse = 0.82 + 0.18 * Math.sin(safeNow / 110)
  return pulseMaxAlpha * ramp * pulse
}

export class ClutchZoneView {
  private readonly gfx: Phaser.GameObjects.Graphics
  private readonly width: number
  private readonly height: number
  private enabled = true
  private destroyed = false

  constructor(
    scene: Phaser.Scene,
    width: number = TUNING.world.width,
    height: number = TUNING.world.height,
  ) {
    this.width = width
    this.height = height
    // Mistura normal: o gradiente tinge de coral/âmbar tanto céu claro quanto
    // escuro; ADD estourava para branco em C1–C3 e sumia a leitura quente.
    this.gfx = scene.add
      .graphics()
      .setScrollFactor(0)
      .setDepth(CLUTCH_ZONE_DEPTH)
      .setVisible(false)
    this.draw()
  }

  private draw(): void {
    const g = this.gfx
    const bandHeight = TUNING.clutch.bandHeight
    const top = this.height - bandHeight
    g.clear()
    // Gradiente âmbar no topo (alpha 0) descendo para coral (alpha 1).
    g.fillGradientStyle(
      PALETTE.amber,
      PALETTE.amber,
      PALETTE.coral,
      PALETTE.coral,
      0,
      0,
      1,
      1,
    )
    g.fillRect(0, top, this.width, bandHeight)
  }

  /** Recebe a fração Y da bola na tela (0 topo..1 base), `vy` e o relógio da cena. */
  update(screenYRatio: number, vy: number, nowMs: number): void {
    if (this.destroyed) return
    const alpha = this.enabled ? clutchZonePulseAlpha(screenYRatio, vy, nowMs) : 0
    if (alpha <= 0.001) {
      this.gfx.setVisible(false)
      return
    }
    this.gfx.setAlpha(alpha).setVisible(true)
  }

  setVisible(visible: boolean): void {
    this.enabled = visible
    if (!visible) this.gfx.setVisible(false)
  }

  destroy(): void {
    if (this.destroyed) return
    this.destroyed = true
    this.gfx.destroy()
  }
}
