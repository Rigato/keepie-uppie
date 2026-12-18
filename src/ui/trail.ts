import type Phaser from 'phaser'
import type { TrailId } from '../core/cosmetics'
import { trailPreviewNeedsLightOutline } from '../core/trail-preview'
import { PALETTE } from '../game/palette'
import { TUNING } from '../game/tuning'

/**
 * Rastros cosméticos (Onda 4 / B4.2). O estilo de cada rastro define as cores
 * em ciclo e reaproveita escalas/alpha/duração de `TUNING.trail`. A PlayScene
 * consome `getTrailStyle` para os fantasmas do rastro e a ShopScene desenha a
 * mesma linguagem visual na prévia dos cards.
 */
export interface TrailStyle {
  /** Cores em ciclo pelos fantasmas (índice do fantasma). */
  colors: readonly number[]
  radiusFactor: number
  alpha: number
  startScale: number
  endScale: number
  durationMs: number
}

function styleFor(id: TrailId, colors: readonly number[]): TrailStyle {
  const base = TUNING.trail[id]
  return {
    colors,
    radiusFactor: base.radiusFactor,
    alpha: base.alpha,
    startScale: base.startScale,
    endScale: base.endScale,
    durationMs: base.durationMs,
  }
}

export const TRAIL_STYLES: Record<TrailId, TrailStyle> = {
  classic: styleFor('classic', [PALETTE.ballPatch]),
  chalk: styleFor('chalk', [PALETTE.cream, 0xdfe8ef, 0xffffff]),
  sparks: styleFor('sparks', [PALETTE.gold, PALETTE.amber, 0xffe08a]),
  sunset: styleFor('sunset', [PALETTE.coral, PALETTE.amber, PALETTE.gold, PALETTE.spring]),
  stardust: styleFor('stardust', [0xd9c8ff, PALETTE.cream, 0x9ad7ff, 0xffe08a]),
}

/** Estilo do rastro equipado; id desconhecido/ausente cai para `classic`. */
export function getTrailStyle(id: string | null | undefined): TrailStyle {
  if (typeof id === 'string' && Object.prototype.hasOwnProperty.call(TRAIL_STYLES, id)) {
    return TRAIL_STYLES[id as TrailId]
  }
  return TRAIL_STYLES.classic
}

/** Cor do fantasma `index` no ciclo de cores do estilo. */
export function trailColorFor(style: TrailStyle, index: number): number {
  const count = style.colors.length
  if (count === 0) return PALETTE.ballPatch
  const wrapped = ((Math.trunc(index) % count) + count) % count
  return style.colors[wrapped] ?? style.colors[0] ?? PALETTE.ballPatch
}

/**
 * Amostra visual estática do rastro para o preview da loja: seis fantasmas ao
 * longo de uma diagonal ascendente (cauda embaixo à esquerda → cabeça em cima
 * à direita), com as mesmas cores/escala relativa do rastro em jogo.
 *
 * `darkBackdrop` (B5.0): a loja usa um tile azul-marinho; quando alguma cor do
 * rastro tem contraste baixo contra ele (caso do `classic`), os fantasmas
 * ganham um contorno creme sutil para não sumirem.
 */
export function drawTrailPreview(
  g: Phaser.GameObjects.Graphics,
  trailId: string,
  cx: number,
  cy: number,
  size: number,
  opts?: { darkBackdrop?: boolean },
): void {
  const style = getTrailStyle(trailId)
  const count = 6
  const baseRadius = size * 0.11
  const outline =
    opts?.darkBackdrop === true && trailPreviewNeedsLightOutline(style.colors)

  for (let i = 0; i < count; i += 1) {
    const t = i / (count - 1)
    const x = cx - size * 0.32 + size * 0.64 * t
    const y = cy + size * 0.32 - size * 0.64 * t
    const radius = Math.max(1.2, baseRadius * style.radiusFactor * (0.6 + 0.4 * t))
    const alpha = Math.min(1, style.alpha * (0.45 + 0.55 * t) * (trailId === 'classic' ? 2.2 : 1))
    g.fillStyle(trailColorFor(style, i), alpha)
    g.fillCircle(x, y, radius)
    if (outline) {
      g.lineStyle(Math.max(1, size * 0.018), PALETTE.cream, Math.min(0.6, alpha + 0.2))
      g.strokeCircle(x, y, radius + size * 0.012)
    }
  }

  // Partículas extras para destacar sparks (faíscas curtas) e stardust (poeira).
  if (trailId === 'sparks') {
    g.lineStyle(Math.max(1, size * 0.025), trailColorFor(style, 1), 0.85)
    for (let i = 0; i < 3; i += 1) {
      const t = 0.35 + i * 0.2
      const x = cx - size * 0.3 + size * 0.6 * t
      const y = cy + size * 0.3 - size * 0.6 * t
      g.lineBetween(x - size * 0.08, y + size * 0.08, x + size * 0.08, y - size * 0.08)
    }
  } else if (trailId === 'stardust') {
    const stars = [
      [-0.28, -0.12, 0],
      [0.18, 0.26, 1],
      [0.3, -0.02, 2],
      [-0.06, 0.08, 3],
      [0.02, -0.3, 2],
    ] as const
    for (const [dx, dy, colorIndex] of stars) {
      g.fillStyle(trailColorFor(style, colorIndex), 0.9)
      g.fillCircle(cx + size * dx, cy + size * dy, Math.max(1, size * 0.032))
    }
  }
}
