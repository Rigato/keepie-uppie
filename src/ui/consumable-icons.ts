import type Phaser from 'phaser'
import {
  CONSUMABLE_IDS,
  consumableIconAssetPath,
  consumableIconTextureKey,
  type ConsumableId,
} from '../core/consumables'
import { PALETTE } from '../game/palette'

/** Cor de identidade de cada consumível (ícone, card e slot do loadout). */
export const CONSUMABLE_COLORS: Record<ConsumableId, number> = {
  net: PALETTE.accent,
  magnet: PALETTE.magnet,
  chutao: PALETTE.aimed,
  streak: PALETTE.fever,
  fever: PALETTE.coral,
  slow_fall: PALETTE.shield,
  coin_doubler: PALETTE.gold,
}

/**
 * Pré-carrega os PNGs dos ícones de consumível (`./assets/icons/<id>.png`,
 * caminhos estritamente relativos). Chamado no `preload` do BootScene; uma
 * falha de imagem não interrompe o boot — os ícones caem no fallback vetorial.
 */
export function preloadConsumableIcons(scene: Phaser.Scene): void {
  for (const id of CONSUMABLE_IDS) {
    const key = consumableIconTextureKey(id)
    if (scene.textures.exists(key)) continue
    scene.load.image(key, consumableIconAssetPath(id))
  }
}

/**
 * Cria a imagem do ícone PNG do consumível centrada em (x, y), com tamanho
 * `size × size`. Retorna `null` quando a textura não foi carregada — o
 * chamador decide desenhar o fallback procedural (`drawConsumableIcon`).
 */
export function addConsumableIcon(
  scene: Phaser.Scene,
  id: ConsumableId,
  x: number,
  y: number,
  size: number,
): Phaser.GameObjects.Image | null {
  const key = consumableIconTextureKey(id)
  if (!scene.textures.exists(key)) return null
  return scene.add.image(x, y, key).setOrigin(0.5).setDisplaySize(size, size)
}

/**
 * Ícones vetoriais dos consumíveis, compartilhados pela loja e pela barra da
 * run. Desenhados em um espaço de 64×64 centrado em (cx, cy); `size` escala o
 * conjunto para o card (64) ou para o slot da barra (72).
 */
export function drawConsumableIcon(
  g: Phaser.GameObjects.Graphics,
  id: ConsumableId,
  cx: number,
  cy: number,
  color: number,
  size = 64,
): void {
  const s = size / 64
  const ink = PALETTE.ink
  const line = (width: number) => Math.max(1, width * s)

  if (id === 'net') {
    // Escudo: contorno escuro, preenchimento translúcido e uma rede simples.
    const w = 30 * s
    const h = 34 * s
    g.fillStyle(color, 0.18)
    g.lineStyle(line(3), ink, 1)
    traceShield(g, cx, cy, w, h)
    g.fillPath()
    g.strokePath()
    g.lineStyle(line(1.4), color, 0.95)
    g.lineBetween(cx - w * 0.32, cy - h * 0.02, cx + w * 0.32, cy + h * 0.28)
    g.lineBetween(cx + w * 0.32, cy - h * 0.02, cx - w * 0.32, cy + h * 0.28)
    return
  }

  if (id === 'magnet') {
    // Ímã em U: corpo colorido com contorno escuro e polos claros.
    const legX = 12 * s
    const topY = cy - 14 * s
    const bendY = cy + 4 * s
    g.lineStyle(line(11), ink, 1)
    traceMagnet(g, cx, legX, topY, bendY)
    g.strokePath()
    g.lineStyle(line(7), color, 1)
    traceMagnet(g, cx, legX, topY, bendY)
    g.strokePath()
    g.fillStyle(PALETTE.ballBase, 1)
    g.fillRect(cx - legX - 4 * s, topY - 3 * s, 8 * s, 7 * s)
    g.fillRect(cx + legX - 4 * s, topY - 3 * s, 8 * s, 7 * s)
    return
  }

  if (id === 'chutao') {
    // Bola + linhas de velocidade: o chute forte, não um segundo esporte.
    const r = 15 * s
    g.lineStyle(line(3), ink, 1)
    g.fillStyle(PALETTE.ballBase, 1)
    g.fillCircle(cx + 5 * s, cy + 1 * s, r)
    g.strokeCircle(cx + 5 * s, cy + 1 * s, r)
    g.fillStyle(ink, 1)
    g.fillCircle(cx + 5 * s, cy + 1 * s, 3.4 * s)
    g.lineStyle(line(3), color, 1)
    g.lineBetween(cx - 26 * s, cy - 9 * s, cx - 12 * s, cy - 9 * s)
    g.lineBetween(cx - 29 * s, cy + 1 * s, cx - 15 * s, cy + 1 * s)
    g.lineBetween(cx - 26 * s, cy + 11 * s, cx - 12 * s, cy + 11 * s)
    return
  }

  if (id === 'fever') {
    // Chama estilizada: contorno escuro, corpo colorido e núcleo claro.
    const outer = flamePoints(cx, cy, s, 1, 0)
    g.fillStyle(color, 0.96)
    g.lineStyle(line(3), ink, 1)
    g.fillPoints(outer, true)
    g.strokePoints(outer, true)
    const inner = flamePoints(cx, cy, s, 0.5, 6)
    g.fillStyle(PALETTE.ballBase, 0.95)
    g.fillPoints(inner, true)
    return
  }

  if (id === 'slow_fall') {
    // Paraquedas: cúpula colorida, cordas e uma bolinha pendurada.
    const r = 17 * s
    const domeY = cy - 5 * s
    const payloadY = cy + 14 * s
    g.lineStyle(line(3), ink, 1)
    g.fillStyle(color, 0.95)
    g.beginPath()
    g.arc(cx, domeY, r, Math.PI, 0, false)
    g.closePath()
    g.fillPath()
    g.strokePath()
    g.lineStyle(line(2), ink, 0.85)
    g.lineBetween(cx - r * 0.9, domeY, cx, payloadY - 5 * s)
    g.lineBetween(cx + r * 0.9, domeY, cx, payloadY - 5 * s)
    g.lineBetween(cx, domeY, cx, payloadY - 5 * s)
    g.fillStyle(PALETTE.ballBase, 1)
    g.lineStyle(line(2.5), ink, 1)
    g.fillCircle(cx, payloadY, 5 * s)
    g.strokeCircle(cx, payloadY, 5 * s)
    g.fillStyle(ink, 1)
    g.fillCircle(cx, payloadY, 1.6 * s)
    return
  }

  if (id === 'coin_doubler') {
    // Duas moedas sobrepostas: o dobro de moedas.
    const r = 13 * s
    const backX = cx + 7 * s
    const backY = cy - 7 * s
    const frontX = cx - 4 * s
    const frontY = cy + 4 * s
    g.lineStyle(line(3), ink, 1)
    g.fillStyle(color, 0.55)
    g.fillCircle(backX, backY, r)
    g.strokeCircle(backX, backY, r)
    g.fillStyle(color, 1)
    g.fillCircle(frontX, frontY, r)
    g.strokeCircle(frontX, frontY, r)
    g.lineStyle(line(2), PALETTE.ballShade, 0.9)
    g.strokeCircle(frontX, frontY, r * 0.6)
    return
  }

  // Streak Saver: escudo colorido com um check de "salvo".
  const w = 30 * s
  const h = 34 * s
  g.fillStyle(color, 0.2)
  g.lineStyle(line(3), ink, 1)
  traceShield(g, cx, cy, w, h)
  g.fillPath()
  g.strokePath()
  g.lineStyle(line(4), color, 1)
  g.beginPath()
  g.moveTo(cx - 9 * s, cy + 1 * s)
  g.lineTo(cx - 2 * s, cy + 8 * s)
  g.lineTo(cx + 11 * s, cy - 8 * s)
  g.strokePath()
}

/** Polígono de chama em espaço 64×64 escalado por `k` e deslocado em Y. */
function flamePoints(
  cx: number,
  cy: number,
  s: number,
  k: number,
  dy: number,
): { x: number; y: number }[] {
  const base: [number, number][] = [
    [0, -22],
    [8, -11],
    [14, 0],
    [11, 12],
    [4, 19],
    [-4, 19],
    [-11, 12],
    [-14, 0],
    [-8, -11],
    [-4, -16],
  ]
  return base.map(([px, py]) => ({ x: cx + px * s * k, y: cy + (py * k + dy) * s }))
}

/** Caminho de escudo (ponta para baixo), centrado em (cx, cy). */
function traceShield(
  g: Phaser.GameObjects.Graphics,
  cx: number,
  cy: number,
  width: number,
  height: number,
): void {
  const half = width / 2
  const top = cy - height / 2
  const bottom = cy + height / 2
  g.beginPath()
  g.moveTo(cx, top)
  g.lineTo(cx + half, top + height * 0.16)
  g.lineTo(cx + half * 0.82, bottom - height * 0.16)
  g.lineTo(cx, bottom)
  g.lineTo(cx - half * 0.82, bottom - height * 0.16)
  g.lineTo(cx - half, top + height * 0.16)
  g.closePath()
}

/** Caminho do ímã em U (sem preencher; o caller decide o traço). */
function traceMagnet(
  g: Phaser.GameObjects.Graphics,
  cx: number,
  legX: number,
  topY: number,
  bendY: number,
): void {
  g.beginPath()
  g.moveTo(cx - legX, topY)
  g.lineTo(cx - legX, bendY)
  g.arc(cx, bendY, legX, Math.PI, 0, true)
  g.lineTo(cx + legX, topY)
}
