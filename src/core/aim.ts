import type { Vec2 } from '../game/contracts'
import { TUNING } from '../game/tuning'

export interface AimResult {
  /** Direção normalizada do tiro (y negativo = para cima). */
  dir: Vec2
  /** Sempre 1: o tiro mirado dispara em força máxima. */
  ratio: number
  /** Velocidade final do tiro (sempre aimMaxSpeed). */
  speed: number
}

/** Não deixa mirar para baixo nem rasante: mínimo de subida. */
const MIN_UP = 0.12

/**
 * Converte o puxão (posição do ponteiro no mundo) em direção + força.
 * Esquema estilingue (Angry Birds): o dedo puxa para trás e a bola sai no
 * sentido OPOSTO ao puxão.
 * Qualquer puxão além de aimDeadZone (e também tap curto / timeout) dispara
 * SEMPRE em força máxima: o comprimento do arrasto controla só a direção
 * (W8.1.1 B2). `timedOut` permanece na assinatura por compatibilidade, mas
 * não altera mais a força.
 */
export function resolveAim(ball: Vec2, pointer: Vec2, _timedOut = false): AimResult {
  const p = TUNING.powerup
  const pullX = pointer.x - ball.x
  const pullY = pointer.y - ball.y
  const length = Math.hypot(pullX, pullY)

  let dir: Vec2
  if (length < p.aimDeadZone) {
    dir = { x: 0, y: -1 }
  } else {
    const dirX = -pullX / length
    const dirY = -pullY / length
    dir = { x: dirX === 0 ? 0 : dirX, y: dirY === 0 ? 0 : dirY }
  }

  if (dir.y > -MIN_UP) {
    const horizontal = Math.abs(dir.x) < 1e-4 ? 0 : Math.sign(dir.x)
    const vertical = -MIN_UP
    const horizontalLength = Math.sqrt(Math.max(0, 1 - vertical * vertical))
    dir = { x: horizontal * horizontalLength, y: vertical }
  }

  return { dir, ratio: 1, speed: p.aimMaxSpeed }
}
