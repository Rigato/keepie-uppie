import type Phaser from 'phaser'
import { clamp } from '../../core/math'
import { PALETTE } from '../../game/palette'

/** Faixa clara no topo da barra: espessura e alfa. */
const TOP_FACE_HEIGHT_RATIO = 0.56
const TOP_FACE_LIGHTNESS = 1.35
const HIGHLIGHT_THICKNESS = 2.5
const HIGHLIGHT_ALPHA = 0.7
/** Vinco escuro na base, para a barra não ficar chapada. */
const UNDERSIDE_HEIGHT = 2.5
const UNDERSIDE_ALPHA = 0.8
/** Rebites discretos nas pontas: assinatura de peça de metal. */
const RIVET_RADIUS = 1.8
const RIVET_ALPHA = 0.32

/** Escurece ou clareia canais RGB por um fator (relevo local). */
export function shade(color: number, factor: number): number {
  const r = clamp(Math.round(((color >> 16) & 0xff) * factor), 0, 255)
  const g = clamp(Math.round(((color >> 8) & 0xff) * factor), 0, 255)
  const b = clamp(Math.round((color & 0xff) * factor), 0, 255)
  return (r << 16) | (g << 8) | b
}

/**
 * Desenho da barra de metal, centralizado em (cx, cy) e alinhado ao eixo local.
 * Compartilhado entre `ramp` e `rampDouble`: as duas peças leem como o mesmo
 * material, apenas com ângulos/posições diferentes.
 */
export function drawRampBar(
  graphics: Phaser.GameObjects.Graphics,
  width: number,
  height: number,
  variation: number,
  cx = 0,
  cy = 0,
): void {
  const halfW = width / 2
  const halfH = height / 2
  const radius = halfH
  const bodyHeight = Math.max(0, height - UNDERSIDE_HEIGHT)
  const bodyRadius = Math.min(radius, bodyHeight / 2)

  const x = cx - halfW
  const y = cy - halfH

  // Barra steel: face superior clara, corpo, base escura e contorno.
  graphics.fillStyle(shade(PALETTE.ramp, 0.72), 1)
  graphics.fillRoundedRect(x, y, width, height, radius)
  graphics.fillStyle(PALETTE.ramp, 1)
  graphics.fillRoundedRect(x, y, width, bodyHeight, bodyRadius)
  graphics.fillStyle(shade(PALETTE.ramp, TOP_FACE_LIGHTNESS), 1)
  graphics.fillRoundedRect(
    x + 1.5,
    y + 1,
    width - 3,
    height * TOP_FACE_HEIGHT_RATIO,
    height * TOP_FACE_HEIGHT_RATIO * 0.5,
  )

  // Linha clara ao longo do topo, mais curta que a barra (variação por seed).
  const highlightLength = width * (0.62 + 0.18 * clamp(variation, 0, 1))
  const highlightY = y + Math.max(2.5, height * 0.22)
  graphics.lineStyle(HIGHLIGHT_THICKNESS, 0xffffff, HIGHLIGHT_ALPHA)
  graphics.lineBetween(cx - highlightLength / 2, highlightY, cx + highlightLength / 2, highlightY)

  // Rebites nas duas pontas, dentro da faixa clara.
  graphics.fillStyle(0xffffff, RIVET_ALPHA)
  graphics.fillCircle(x + radius + 2, y + height * 0.3, RIVET_RADIUS)
  graphics.fillCircle(x + width - radius - 2, y + height * 0.3, RIVET_RADIUS)

  // Vinco escuro na base e contorno: separam a ramp de uma barra chapada.
  graphics.fillStyle(shade(PALETTE.ramp, 0.48), UNDERSIDE_ALPHA)
  graphics.fillRoundedRect(
    x + radius,
    y + height - UNDERSIDE_HEIGHT,
    width - radius * 2,
    UNDERSIDE_HEIGHT,
    UNDERSIDE_HEIGHT / 2,
  )
  graphics.lineStyle(2, PALETTE.ink, 0.62)
  graphics.strokeRoundedRect(x + 0.5, y + 0.5, width - 1, height - 1, radius)
}

/** Camada de flash usada no feedback de contato das barras. */
export function drawRampFlash(
  graphics: Phaser.GameObjects.Graphics,
  width: number,
  height: number,
): void {
  const radius = height / 2
  graphics.fillStyle(0xffffff, 1)
  graphics.fillRoundedRect(-width / 2, -height / 2, width, height, radius)
}
