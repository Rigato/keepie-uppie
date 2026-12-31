/**
 * Regras puras do ímã (Magnet): velocidade efetiva de puxão e transição de
 * latch por moeda. Sem Phaser, sem DOM, sem estado global.
 *
 * Latch (fisgada): com o Magnet ativo, uma moeda dentro de `magnetRadius`
 * passa a perseguir a bola na velocidade efetiva — mesmo que a bola dispare
 * além do raio — até ser capturada (`magnetCaptureRadius`) ou até o Magnet
 * expirar (quando o latch é limpo).
 */
import { TUNING } from '../game/tuning'

export interface MagnetTuning {
  magnetRadius: number
  magnetPullSpeed: number
  magnetCaptureRadius: number
  magnetSpeedMultiplier: number
}

export type MagnetSpeedTuning = Pick<MagnetTuning, 'magnetPullSpeed' | 'magnetSpeedMultiplier'>

export interface MagnetStepInput {
  /** Magnet ativo na cena agora. */
  active: boolean
  /** Estado de latch anterior desta moeda. */
  latched: boolean
  /** Distância bola↔moeda (centro a centro), em unidades de mundo. */
  distance: number
}

export interface MagnetState {
  /** Moeda fisgada pelo ímã (deve continuar sendo puxada enquanto ativo). */
  latched: boolean
  /** Moeda dentro do raio de captura com ímã ativo: coletar agora. */
  captured: boolean
}

/** Velocidade efetiva de atração: nunca abaixo de `magnetPullSpeed`, e ao menos
 * `ballSpeed × magnetSpeedMultiplier` para a bola rápida não deixar a moeda para trás. */
export function effectiveMagnetSpeed(
  ballSpeed: number,
  tuning: MagnetSpeedTuning = TUNING.powerup,
): number {
  const speed = Number.isFinite(ballSpeed) && ballSpeed > 0 ? ballSpeed : 0
  const pull = Number.isFinite(tuning.magnetPullSpeed)
    ? Math.max(0, tuning.magnetPullSpeed)
    : 0
  const multiplier = Number.isFinite(tuning.magnetSpeedMultiplier)
    ? Math.max(0, tuning.magnetSpeedMultiplier)
    : 0
  return Math.max(pull, speed * multiplier)
}

function withinRadius(distance: number, radius: number): boolean {
  if (!Number.isFinite(radius) || radius < 0) return false
  if (!Number.isFinite(distance) || distance < 0) return false
  return distance <= radius
}

/** Distância dentro do raio de puxão fisga a moeda. */
export function isWithinMagnetRadius(
  distance: number,
  radius: number = TUNING.powerup.magnetRadius,
): boolean {
  return withinRadius(distance, radius)
}

/** Distância dentro do raio de captura garante a coleta com ímã ativo. */
export function isWithinCaptureRadius(
  distance: number,
  captureRadius: number = TUNING.powerup.magnetCaptureRadius,
): boolean {
  return withinRadius(distance, captureRadius)
}

/**
 * Transição pura de latch/captura de uma moeda:
 * - Magnet inativo → latch limpo e sem captura (o contato comum segue valendo).
 * - Magnet ativo e distância <= `magnetRadius` → latched.
 * - Já latched continua latched enquanto ativo, mesmo além do raio.
 * - Distância <= `magnetCaptureRadius` → captured (para a cena coletar).
 */
export function nextMagnetState(
  input: MagnetStepInput,
  tuning: MagnetTuning = TUNING.powerup,
): MagnetState {
  if (!input.active) return { latched: false, captured: false }
  const latched = input.latched || isWithinMagnetRadius(input.distance, tuning.magnetRadius)
  const captured = isWithinCaptureRadius(input.distance, tuning.magnetCaptureRadius)
  return { latched, captured }
}
