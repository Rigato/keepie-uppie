import { DEFAULT_CONTROL_SCHEME, type ControlScheme } from '../core/control-scheme'

/**
 * Estado mutável lido pelo overlay de debug. Atualizado em lugar (sem alocação por frame).
 * Só existe quando `?debug=1`; o gameplay pode escrever sem custo perceptível.
 */
export interface DebugState {
  enabled: boolean
  ballX: number
  ballY: number
  ballVx: number
  ballVy: number
  meters: number
  coins: number
  streak: number
  powerup: string
  lastKickArc: number
  lastKickPower: number
  /** Teto de queda do estágio atual (u/s) e estágio de ritmo da run. */
  fallSpeedLimit: number
  difficultyStage: number
  /** Estamina em 0..100, bloqueio e bônus de força do streak em % (0.6.0). */
  stamina: number
  staminaExhausted: boolean
  kickBoost: number
  /** Esquema vigente e estado da linha (experimento F9). */
  controlScheme: ControlScheme
  lineActive: boolean
  /** Comprimento da linha desenhada, em u de tela. */
  lineLength: number
  /** Ângulo da linha em graus (0 = horizontal, sentido de A para B). */
  lineAngle: number
  /** Força do último chute de linha, em % (0 quando ainda não houve). */
  linePower: number
  extra: string
}

export const DEBUG_STATE: DebugState = {
  enabled: false,
  ballX: 0,
  ballY: 0,
  ballVx: 0,
  ballVy: 0,
  meters: 0,
  coins: 0,
  streak: 0,
  powerup: '—',
  lastKickArc: 0,
  lastKickPower: 0,
  fallSpeedLimit: 0,
  difficultyStage: 0,
  stamina: 100,
  staminaExhausted: false,
  kickBoost: 0,
  controlScheme: DEFAULT_CONTROL_SCHEME,
  lineActive: false,
  lineLength: 0,
  lineAngle: 0,
  linePower: 0,
  extra: '',
}
