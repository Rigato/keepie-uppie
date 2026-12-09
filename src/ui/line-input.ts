import Phaser from 'phaser'
import { clamp, smoothstep01 } from '../core/math'
import { lineLength, type LineSegment } from '../core/line-kick'
import { LineInputState } from '../core/line-input-state'
import type { Vec2 } from '../game/contracts'
import { PALETTE } from '../game/palette'
import { TUNING } from '../game/tuning'

/**
 * Acima do `contentBack` (6.9) e dos obstáculos (5–6), abaixo do `contentFront`
 * (9): a bola e as auras são filhas dele, então ficam na frente da linha. O
 * depth 10 da bola é interno ao container e não ordena contra a cena.
 * Também abaixo do overlay de pausa (50) e do HUD (100).
 */
const DEPTH = 8.5
/** Contorno escuro: espessura extra de cada lado do núcleo. */
const OUTLINE_PAD = 3
const OUTLINE_ALPHA = 0.62
/** Ghost enquanto o arrasto é curto demais para colidir. */
const GHOST_ALPHA = 0.42
const ARMED_ALPHA = 0.9
/** Marco do limite: anel em volta da ponta quando o comprimento satura. */
const LIMIT_MARK_GAP = 5
const LIMIT_EPS = 0.5
/** Diamante central discreto (medalha/precisão). */
const DIAMOND_SIZE = 5
/** Pulso curto ao cruzar o comprimento mínimo. */
const PULSE_MS = 180

/** Interpolação de canais RGB sem depender de `Phaser.Display.Color`. */
function mixColor(from: number, to: number, t: number): number {
  const k = clamp(t, 0, 1)
  const channel = (shift: number): number => {
    const a = (from >> shift) & 0xff
    const b = (to >> shift) & 0xff
    return Math.round(a + (b - a) * k)
  }
  return (channel(16) << 16) | (channel(8) << 8) | channel(0)
}

/**
 * Estado + desenho da linha de input. Não faz colisão nem chute: expõe o
 * segmento em coordenadas de tela para a cena (plano §5.3/§5.5).
 *
 * Tudo em `scrollFactor 0`, fora do `contentFront`, entre o conteúdo e o HUD.
 * Sem assets: contorno escuro, núcleo claro com tinta pela altura do centro,
 * ponta, marcador de limite, diamante central e pulso ao ficar ativa. A arte
 * final continua `[A DEFINIR]` (plano §9.10).
 */
export class LineInput {
  private readonly state: LineInputState
  private readonly gfx: Phaser.GameObjects.Graphics
  private readonly pulseValue = { value: 0 }
  private pulse?: Phaser.Tweens.Tween
  private wasActive = false
  private destroyed = false

  constructor(scene: Phaser.Scene) {
    this.state = new LineInputState()
    this.gfx = scene.add.graphics().setScrollFactor(0).setDepth(DEPTH).setVisible(false)
  }

  // ---- API consumida pela cena ---------------------------------------------

  begin(pointerId: number, screenPoint: Vec2): void {
    this.state.begin(pointerId, screenPoint)
    this.afterChange()
  }

  move(pointerId: number, screenPoint: Vec2): void {
    this.state.move(pointerId, screenPoint)
    this.afterChange()
  }

  end(pointerId: number): void {
    this.state.end(pointerId)
    this.afterChange()
  }

  clear(): void {
    this.state.clear()
    this.stopPulse()
    this.wasActive = false
    this.gfx.setVisible(false)
    this.redraw()
  }

  getSegment(): LineSegment | null {
    return this.state.getSegment()
  }

  hasLine(): boolean {
    return this.state.hasLine()
  }

  isActive(): boolean {
    return this.state.isActive()
  }

  /** Ainda há um ponteiro arrastando: o L4 usa para ignorar um segundo dedo. */
  isDrawing(): boolean {
    return this.state.isDrawing()
  }

  isOwner(pointerId: number): boolean {
    return this.state.isOwner(pointerId)
  }

  setEnabled(enabled: boolean): void {
    this.state.setEnabled(enabled)
    if (!enabled) {
      this.stopPulse()
      this.wasActive = false
    }
    this.wasActive = this.state.isActive()
    this.syncVisibility()
    this.redraw()
  }

  setExhausted(exhausted: boolean): void {
    this.state.setExhausted(exhausted)
    if (exhausted) this.stopPulse()
    this.redraw()
  }

  destroy(): void {
    if (this.destroyed) return
    this.stopPulse()
    this.gfx.destroy()
    this.destroyed = true
  }

  // ---- Desenho --------------------------------------------------------------

  /** Detecta a transição para ativo e atualiza visibilidade/desenho. */
  private afterChange(): void {
    const active = this.state.isActive()
    if (active && !this.wasActive && !this.state.isExhausted()) this.startPulse()
    if (!active) this.stopPulse()
    this.wasActive = active
    this.syncVisibility()
    this.redraw()
  }

  private syncVisibility(): void {
    this.gfx.setVisible(this.state.isEnabled() && this.state.hasLine())
  }

  private startPulse(): void {
    this.stopPulse()
    this.pulseValue.value = 1
    this.pulse = this.gfx.scene.tweens.add({
      targets: this.pulseValue,
      value: 0,
      duration: PULSE_MS,
      ease: 'Quad.out',
      onUpdate: () => this.redraw(),
      onComplete: () => {
        this.pulse = undefined
        this.redraw()
      },
    })
  }

  private stopPulse(): void {
    if (this.pulse) {
      this.gfx.scene.tweens.killTweensOf(this.pulseValue)
      this.pulse = undefined
    }
    this.pulseValue.value = 0
  }

  private redraw(): void {
    if (this.destroyed) return
    const g = this.gfx
    g.clear()
    const segment = this.state.getSegment()
    if (!segment || !this.state.isEnabled()) return

    const length = lineLength(segment)
    const active = this.state.isActive()
    const exhausted = this.state.isExhausted()
    const pulse = this.pulseValue.value
    const cx = (segment.ax + segment.bx) / 2
    const cy = (segment.ay + segment.by) / 2

    // Tinta: o centro da linha desce na tela → a cor esquenta suavemente.
    const strength = smoothstep01(cy / TUNING.world.height)
    const core = exhausted ? PALETTE.exhaust : mixColor(PALETTE.accent, PALETTE.fever, strength)
    const alpha = exhausted ? 0.5 : active ? ARMED_ALPHA : GHOST_ALPHA
    const thickness = TUNING.line.thickness * (active ? 1 : 0.6) * (1 + 0.3 * pulse)
    const coreAlpha = Math.min(1, alpha + 0.25 * pulse)

    // Contorno escuro e núcleo claro: dois traços sobrepostos, sem assets.
    g.lineStyle(thickness + OUTLINE_PAD * 2, PALETTE.ink, alpha * OUTLINE_ALPHA)
    g.lineBetween(segment.ax, segment.ay, segment.bx, segment.by)
    g.lineStyle(thickness, core, coreAlpha)
    g.lineBetween(segment.ax, segment.ay, segment.bx, segment.by)

    const endpointRadius = TUNING.line.thickness / 2 + 3
    g.fillStyle(PALETTE.ink, alpha * 0.7)
    g.fillCircle(segment.bx, segment.by, endpointRadius + 2)
    g.fillStyle(core, coreAlpha)
    g.fillCircle(segment.bx, segment.by, endpointRadius)
    g.fillStyle(core, alpha * 0.8)
    g.fillCircle(segment.ax, segment.ay, Math.max(2, TUNING.line.thickness / 2 - 2))

    // Diamante no centro, alinhado à linha: marca de precisão/medalha.
    if (length > 0) {
      const ux = (segment.bx - segment.ax) / length
      const uy = (segment.by - segment.ay) / length
      const nx = -uy
      const ny = ux
      g.fillStyle(PALETTE.bg, Math.min(1, alpha + 0.2 * pulse))
      g.beginPath()
      g.moveTo(cx + ux * DIAMOND_SIZE * 1.6, cy + uy * DIAMOND_SIZE * 1.6)
      g.lineTo(cx + nx * DIAMOND_SIZE, cy + ny * DIAMOND_SIZE)
      g.lineTo(cx - ux * DIAMOND_SIZE * 1.6, cy - uy * DIAMOND_SIZE * 1.6)
      g.lineTo(cx - nx * DIAMOND_SIZE, cy - ny * DIAMOND_SIZE)
      g.closePath()
      g.fillPath()

      if (pulse > 0 && !exhausted) {
        g.fillStyle(core, 0.14 * pulse)
        g.fillCircle(cx, cy, TUNING.line.thickness * 2.4)
      }
    }

    // Limite: o endpoint ganha um anel quando o arrasto satura o comprimento.
    if (length >= TUNING.line.maxLength - LIMIT_EPS) {
      g.lineStyle(2, PALETTE.danger, 0.85)
      g.strokeCircle(segment.bx, segment.by, endpointRadius + LIMIT_MARK_GAP)
    }
  }
}
