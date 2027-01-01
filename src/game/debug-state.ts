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
  /** W9.2: tempo restante (ms) dos 4 novos buffs e raio/escala da bola. */
  coinTrailRemaining: number
  wreckingBallRemaining: number
  adrenalineRemaining: number
  giantBallRemaining: number
  ballRadius: number
  ballScale: number
  /** W9.3: combo principal ativo (nome in-game), restante (ms) e míssil guiado. */
  combo: string
  comboRemaining: number
  guidedMissile: boolean
  dailyCoinMultiplier: number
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
  coinTrailRemaining: 0,
  wreckingBallRemaining: 0,
  adrenalineRemaining: 0,
  giantBallRemaining: 0,
  ballRadius: 30,
  ballScale: 1,
  combo: '—',
  comboRemaining: 0,
  guidedMissile: false,
  dailyCoinMultiplier: 1,
  extra: '',
}
