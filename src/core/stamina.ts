import { TUNING } from '../game/tuning'

export interface StaminaSpend {
  /** true quando o chute foi bloqueado por exaustão. */
  blocked: boolean
  /** true no chute que zerou a barra e iniciou a exaustão. */
  justExhausted: boolean
  /** true quando o chute foi liberado pelo safeguard de emergência já exausto. */
  emergencySave: boolean
}

export interface StaminaConfig {
  max: number
  kickCost: number
  regenPerSecond: number
  recoverMs: number
}

/**
 * Safeguard de emergência (Opção B): a partir de `threshold` da altura da tela
 * para baixo (`screenYRatio >= threshold`), chutes nunca são bloqueados por
 * exaustão. Valores inválidos ou negativos não ativam o safeguard.
 */
export function isEmergencySave(
  screenYRatio: number,
  threshold: number = TUNING.stamina.emergencySaveRatio,
): boolean {
  if (!Number.isFinite(screenYRatio) || screenYRatio < 0) return false
  if (!Number.isFinite(threshold)) return false
  return screenYRatio >= threshold
}

/**
 * Estamina do jogador: cada chute válido custa uma fatia da barra; ao esgotar,
 * os chutes são bloqueados por um instante curto enquanto a barra recarrega.
 *
 * Tudo é puro (sem Phaser, DOM ou tempo real): a cena informa o delta em
 * segundos e decide o que fazer com o resultado de `spendKick`. O medidor só
 * informa — o chute que zera a barra ainda é considerado válido (`blocked:
 * false`, `justExhausted: true`).
 */
export class StaminaMeter {
  readonly max: number
  readonly recoverMs: number
  value: number

  private readonly kickCost: number
  private readonly regenPerSecond: number
  private recovering = false
  private recoverElapsed = 0
  private adrenalineActive = false

  constructor(config: StaminaConfig = TUNING.stamina) {
    this.max = config.max
    this.value = this.max
    this.kickCost = config.kickCost
    this.regenPerSecond = config.regenPerSecond
    this.recoverMs = Math.max(0, config.recoverMs)
  }

  /** Fração da barra restante, em 0..1. */
  get ratio(): number {
    return this.max > 0 ? this.value / this.max : 0
  }

  /** true durante o bloqueio curto depois de esgotar. */
  get exhausted(): boolean {
    return this.recovering
  }

  /** true enquanto o Adrenaline está ativo (barra travada em 100). */
  get adrenaline(): boolean {
    return this.adrenalineActive
  }

  /**
   * Liga/desliga o Adrenaline. Ativar enche a barra na hora, limpa a exaustão
   * e impede qualquer custo enquanto durar; desativar devolve o fluxo normal
   * a partir da barra cheia (o chamador decide quando expirou).
   */
  setAdrenalineActive(active: boolean): void {
    this.adrenalineActive = active === true
    if (this.adrenalineActive) {
      this.value = this.max
      this.recovering = false
      this.recoverElapsed = 0
    }
  }

  /**
   * Avança a barra em `dt` segundos. Durante a exaustão a recarga é linear de
   * 0 até `max` em `recoverMs`; fora dela, `regenPerSecond` recupera aos poucos.
   * Com Adrenaline ativo a barra fica sempre cheia e sem exaustão.
   * Delta inválido ou negativo é ignorado; delta grande é aceito (sem clamp).
   */
  update(dtSeconds: number): void {
    if (this.adrenalineActive) {
      this.value = this.max
      this.recovering = false
      this.recoverElapsed = 0
      return
    }

    if (!Number.isFinite(dtSeconds) || dtSeconds <= 0) return

    if (this.recovering) {
      this.recoverElapsed += dtSeconds * 1000
      if (this.recoverElapsed >= this.recoverMs) {
        this.value = this.max
        this.recovering = false
        this.recoverElapsed = 0
      } else {
        this.value = this.max * (this.recoverElapsed / this.recoverMs)
      }
      return
    }

    this.value = Math.min(this.max, this.value + this.regenPerSecond * dtSeconds)
  }

  /**
   * Tenta gastar um chute. Bloqueia e não mexe na barra durante a exaustão —
   * exceto dentro da faixa de emergência (`screenYRatio >= 0.70`), onde o chute
   * é liberado sem resetar a recuperação em andamento. Fora da exaustão, o
   * custo é aplicado mesmo com saldo parcial: se chegar a ≤ 0, a barra zera e a
   * exaustão começa, mas este chute ainda é válido.
   */
  spendKick(screenYRatio = 0): StaminaSpend {
    if (this.adrenalineActive) {
      this.value = this.max
      this.recovering = false
      this.recoverElapsed = 0
      return { blocked: false, justExhausted: false, emergencySave: false }
    }

    if (this.recovering) {
      if (isEmergencySave(screenYRatio)) {
        return { blocked: false, justExhausted: false, emergencySave: true }
      }
      return { blocked: true, justExhausted: false, emergencySave: false }
    }

    this.value -= this.kickCost
    if (this.value <= 0) {
      this.value = 0
      this.recovering = true
      this.recoverElapsed = 0
      return { blocked: false, justExhausted: true, emergencySave: false }
    }

    return { blocked: false, justExhausted: false, emergencySave: false }
  }

  /** Volta à barra cheia, sem exaustão e sem Adrenaline (reset de run/pausa). */
  reset(): void {
    this.value = this.max
    this.recovering = false
    this.recoverElapsed = 0
    this.adrenalineActive = false
  }
}
