/**
 * Lógica pura do Bounce Floor (Onda 8.2 / B8.2.3).
 *
 * Prioridade na borda inferior do campo (de cima para baixo):
 * `BOUNCE FLOOR > SAFETY NET > morte`. O Bounce Floor só dispara quando o
 * buff está ativo E a borda inferior da bola toca a linha (quique elástico);
 * ele não gasta a carga da rede. Sem o buff, a morte só ocorre quando a bola
 * sai inteira abaixo da linha, passando antes pela rede quando disponível.
 *
 * Sem Phaser e sem DOM: a cena traduz o resultado em posição/velocidade,
 * som, popup e HUD.
 */

export type FloorOutcome = 'none' | 'bounceFloor' | 'safetyNet' | 'death'

export interface FloorState {
  bounceFloorActive: boolean
  netReady: boolean
  started: boolean
  /** `b.y + b.r >= cameraY + world.height` (borda inferior toca a linha). */
  bottomTouch: boolean
  /** `b.y - b.r > cameraY + world.height` (bola saiu inteira). */
  pastDeathLine: boolean
}

/** Janela final do buff em que o piso/chip piscam para avisar a expiração. */
export const BOUNCE_FLOOR_BLINK_WINDOW_MS = 2000

/**
 * Resolve o destino da bola na borda inferior.
 *
 * - `bounceFloorActive && bottomTouch` → `'bounceFloor'` (tem prioridade até
 *   sobre a rede; a rede não é consumida).
 * - Senão, `pastDeathLine` → `'safetyNet'` se há rede e a run já começou;
 *   caso contrário `'death'`.
 * - Senão `'none'`: a bola ainda está no campo (tocar o piso sem o buff não
 *   mata; a morte só acontece quando ela sai inteira).
 */
export function resolveFloorOutcome(state: FloorState): FloorOutcome {
  if (state.bounceFloorActive && state.bottomTouch) return 'bounceFloor'
  if (state.pastDeathLine) {
    return state.netReady && state.started ? 'safetyNet' : 'death'
  }
  return 'none'
}

/**
 * Posição Y logo acima da linha após o quique: `bottomY - radius - 2`.
 * Entradas não finitas caem para zero; raio negativo/ inválido vira zero.
 */
export function bounceFloorResetY(bottomY: number, radius: number): number {
  const y = Number.isFinite(bottomY) ? bottomY : 0
  const r = Number.isFinite(radius) && radius > 0 ? radius : 0
  return y - r - 2
}

/**
 * Velocidade vertical do quique (negativa = para cima). O tuning guarda a
 * força positiva (`bounceFloorLaunchSpeed`); entradas não finitas viram 0.
 */
export function bounceFloorVelocity(speed: number): number {
  if (!Number.isFinite(speed)) return 0
  return -Math.abs(speed)
}

/** Tempo restante do buff em ms, nunca negativo; entradas inválidas → 0. */
export function bounceFloorRemainingMs(until: number, now: number): number {
  if (!Number.isFinite(until) || !Number.isFinite(now)) return 0
  return Math.max(0, until - now)
}

/**
 * Piscar de aviso nos últimos ms do buff (inclusive no limite e excluindo 0).
 * `remainingMs <= blinkWindowMs && remainingMs > 0`.
 */
export function isBounceFloorBlinking(
  remainingMs: number,
  blinkWindowMs: number = BOUNCE_FLOOR_BLINK_WINDOW_MS,
): boolean {
  if (!Number.isFinite(remainingMs) || remainingMs <= 0) return false
  const windowMs =
    Number.isFinite(blinkWindowMs) && blinkWindowMs >= 0
      ? blinkWindowMs
      : BOUNCE_FLOOR_BLINK_WINDOW_MS
  return remainingMs <= windowMs
}
