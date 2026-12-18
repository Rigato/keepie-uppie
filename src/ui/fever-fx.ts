import Phaser from 'phaser'
import { clamp } from '../core/math'
import { PALETTE } from '../game/palette'
import { TUNING } from '../game/tuning'

/**
 * Efeitos visuais do Fever (`ON FIRE!`, B2.4) — parte reutilizável.
 *
 * Exporta:
 * - `FEVER_TRAIL_TONES`: tons quentes do rastro (creme → ouro → âmbar → coral);
 * - `feverTrailTone(indexOrProgress)`: escolhe um tom da paleta quente;
 * - `feverAuraPulse(nowMs)`: alphas/escala da aura dupla pulsante;
 * - `FeverVignette`: vinheta lateral âmbar em screen-space (`scrollFactor 0`),
 *   gradiente nas duas bordas, alpha ~0.12–0.18 com pulsação suave.
 *
 * A vinheta usa depth 9.6 (acima do conteúdo, abaixo do overlay de exaustão
 * 90 e do HUD 100), largura/altura lógicas 540×1080 por padrão e não registra
 * listeners; `destroy()` libera o Graphics.
 */

/** Tons do rastro no Fever: creme → ouro → âmbar → coral. */
export const FEVER_TRAIL_TONES = [
  PALETTE.cream,
  PALETTE.gold,
  PALETTE.amber,
  PALETTE.coral,
] as const

/** Depth da vinheta lateral (abaixo do HUD 100 e da exaustão 90). */
export const FEVER_VIGNETTE_DEPTH = 9.6
/** Largura (u) de cada faixa lateral do gradiente da vinheta. */
const VIGNETTE_BAND = 150
const VIGNETTE_ALPHA_MIN = 0.12
const VIGNETTE_ALPHA_MAX = 0.18

/**
 * Tom do rastro quente.
 * - Inteiro 0..N (cíclico): índice do fantasma/posição (0 = mais novo/creme;
 *   1 = ouro; 2 = âmbar; 3+ = coral).
 * - Fração entre 0 e 1: progresso normalizado ao longo do rastro
 *   (0 = creme … 1 = coral), quantizado nos mesmos 4 tons.
 */
export function feverTrailTone(indexOrProgress: number): number {
  const tones = FEVER_TRAIL_TONES
  if (!Number.isFinite(indexOrProgress)) return tones[0]
  if (indexOrProgress > 0 && indexOrProgress < 1) {
    const progress = clamp(indexOrProgress, 0, 1)
    const index = Math.min(tones.length - 1, Math.floor(progress * tones.length))
    return tones[index] ?? tones[0]
  }
  const index = Math.abs(Math.trunc(indexOrProgress)) % tones.length
  return tones[index] ?? tones[0]
}

export interface FeverAuraPulse {
  innerAlpha: number
  outerAlpha: number
  scale: number
}

/** Valores puros da aura dupla pulsante do Fever a partir do relógio da cena. */
export function feverAuraPulse(nowMs: number): FeverAuraPulse {
  const t = Number.isFinite(nowMs) ? nowMs : 0
  const fast = Math.sin(t / 150)
  const slow = Math.sin(t / 260)
  return {
    innerAlpha: 0.18 + 0.06 * fast,
    outerAlpha: 0.38 + 0.14 * slow,
    scale: 1.04 + 0.05 * slow,
  }
}

export class FeverVignette {
  private readonly gfx: Phaser.GameObjects.Graphics
  private active = false
  private destroyed = false

  constructor(
    scene: Phaser.Scene,
    width: number = TUNING.world.width,
    height: number = TUNING.world.height,
  ) {
    // Mistura normal: o âmbar/coral da vinheta aparece como tinta quente
    // sutil nos dois regimes; ADD clareava para creme/branco em C1–C3.
    this.gfx = scene.add
      .graphics()
      .setScrollFactor(0)
      .setDepth(FEVER_VIGNETTE_DEPTH)
      .setVisible(false)

    const g = this.gfx
    // Lateral esquerda: âmbar no topo, coral na base, opaco na borda externa.
    g.fillGradientStyle(
      PALETTE.amber,
      PALETTE.amber,
      PALETTE.coral,
      PALETTE.coral,
      1,
      0,
      1,
      0,
    )
    g.fillRect(0, 0, VIGNETTE_BAND, height)
    // Lateral direita espelhada.
    g.fillGradientStyle(
      PALETTE.amber,
      PALETTE.amber,
      PALETTE.coral,
      PALETTE.coral,
      0,
      1,
      0,
      1,
    )
    g.fillRect(width - VIGNETTE_BAND, 0, VIGNETTE_BAND, height)
  }

  /** Liga/desliga imediatamente (com alpha padrão quando liga). */
  setActive(active: boolean): void {
    if (this.destroyed) return
    this.active = active
    if (active) this.gfx.setAlpha(0.15).setVisible(true)
    else this.gfx.setVisible(false)
  }

  /** Atualização por frame: `active` + relógio da cena para a pulsação suave. */
  update(active: boolean, nowMs: number): void {
    if (this.destroyed) return
    this.active = active
    if (!active) {
      this.gfx.setVisible(false)
      return
    }
    const t = Number.isFinite(nowMs) ? nowMs : 0
    const pulse = 0.15 + 0.03 * Math.sin(t / 180)
    const alpha = clamp(pulse, VIGNETTE_ALPHA_MIN, VIGNETTE_ALPHA_MAX)
    this.gfx.setAlpha(alpha).setVisible(true)
  }

  /** Estado lógico atual (útil para debug/smoke). */
  isActive(): boolean {
    return this.active
  }

  destroy(): void {
    if (this.destroyed) return
    this.destroyed = true
    this.gfx.destroy()
  }
}
