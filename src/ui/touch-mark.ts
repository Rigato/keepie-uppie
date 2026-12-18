import Phaser from 'phaser'
import { clamp } from '../core/math'
import { PALETTE } from '../game/palette'
import { TUNING } from '../game/tuning'

/**
 * Marca visual de "onde chutei" na bola (B2.5).
 *
 * Um único `Graphics` reutilizado desenha anel (`gold`) + núcleo (`cream`)
 * no ponto exato do toque, clampado ao raio visual da bola quando o dedo
 * tocou fora do corpo visual (a área de toque é maior que a bola). O fade-out
 * dura `TUNING.touchMark.durationMs` (180 ms), sem criar objetos por chute.
 *
 * Coordenadas: MUNDO, as mesmas de `ball.x/ball.y` e de
 * `pointer.worldX/pointer.worldY` em `PlayScene` (câmera em zoom 1; o
 * `contentFront` aplica o recuo de zoom aos filhos). Passe `contentFront` no
 * construtor para a marca acompanhar o zoom do conteúdo; se omitido, ela é
 * adicionada à cena em depth 12 (acima da bola). Depth local dentro do
 * container: 12 (a bola é 10 e a aura de escudo é 11).
 */

/** Depth local/global da marca (acima da bola 10 e do escudo 11). */
export const TOUCH_MARK_DEPTH = 12

/**
 * Clampa o ponto do toque `(x, y)` ao círculo de raio `radius` centrado em
 * `(ballX, ballY)`. Devolve o próprio ponto se já está dentro.
 */
export function clampTouchPoint(
  x: number,
  y: number,
  ballX: number,
  ballY: number,
  radius: number,
): { x: number; y: number } {
  if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(ballX) || !Number.isFinite(ballY)) {
    return { x: ballX, y: ballY }
  }
  const dx = x - ballX
  const dy = y - ballY
  const dist = Math.hypot(dx, dy)
  const maxRadius = Number.isFinite(radius) ? Math.max(0, radius) : 0
  if (dist <= maxRadius) return { x, y }
  if (dist === 0) return { x: ballX, y: ballY }
  const k = maxRadius / dist
  return { x: ballX + dx * k, y: ballY + dy * k }
}

export class TouchMarkView {
  private readonly scene: Phaser.Scene
  private readonly gfx: Phaser.GameObjects.Graphics
  private token = 0
  private destroyed = false

  constructor(scene: Phaser.Scene, container?: Phaser.GameObjects.Container) {
    this.scene = scene
    this.gfx = scene.add.graphics().setDepth(TOUCH_MARK_DEPTH).setVisible(false)
    if (container) container.add(this.gfx)
  }

  /**
   * Dispara a marca no chute válido. `ballX/ballY` e `tapX/tapY` em
   * coordenadas de mundo; `ballRadius` é o raio visual da bola (padrão 30).
   */
  show(
    ballX: number,
    ballY: number,
    tapX: number,
    tapY: number,
    ballRadius: number = TUNING.ball.radius,
  ): void {
    if (this.destroyed) return
    const safeRadius = Number.isFinite(ballRadius) && ballRadius > 0 ? ballRadius : TUNING.ball.radius
    const point = clampTouchPoint(tapX, tapY, ballX, ballY, safeRadius)
    this.draw(safeRadius)

    const gfx = this.gfx
    const token = ++this.token
    this.scene.tweens.killTweensOf(gfx)
    gfx.setPosition(point.x, point.y).setScale(0.7).setAlpha(1).setVisible(true)
    this.scene.tweens.add({
      targets: gfx,
      scale: 1.15,
      alpha: 0,
      duration: TUNING.touchMark.durationMs,
      ease: 'Quad.out',
      onComplete: () => {
        if (!this.destroyed && token === this.token) gfx.setVisible(false)
      },
    })
  }

  private draw(ballRadius: number): void {
    const g = this.gfx
    const ringRadius = clamp(ballRadius * 0.5, 10, 18)
    const coreRadius = Math.max(3, ballRadius * 0.22)
    g.clear()
    // Halo fino em creme para leitura no céu claro/escuro.
    g.lineStyle(1.5, PALETTE.cream, 0.55)
    g.strokeCircle(0, 0, ringRadius + 3)
    // Anel dourado principal.
    g.lineStyle(3, PALETTE.gold, 1)
    g.strokeCircle(0, 0, ringRadius)
    // Núcleo creme com miolo dourado.
    g.fillStyle(PALETTE.cream, 1)
    g.fillCircle(0, 0, coreRadius)
    g.fillStyle(PALETTE.gold, 1)
    g.fillCircle(0, 0, coreRadius * 0.45)
  }

  destroy(): void {
    if (this.destroyed) return
    this.destroyed = true
    this.token += 1
    this.scene.tweens.killTweensOf(this.gfx)
    this.gfx.destroy()
  }
}
