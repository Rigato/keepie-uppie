import { TUNING } from '../game/tuning'

export type StyleBonusKind = 'volley' | 'bank'

/**
 * Rastreador puro dos bônus de estilo VOLLEY!/BANK!.
 *
 * - Contato com obstáculo dentro de `windowMs` antes do chute → `'volley'`.
 * - Quique em parede lateral dentro da janela → `'bank'`.
 * - VOLLEY! tem prioridade sobre BANK!.
 * - Cada rebote concede no máximo 1 bônus (consumido pelo chute); um novo
 *   rebote re-arma o gatilho. Eventos expirados são ignorados.
 */
export class StyleBonusTracker {
  private readonly windowMs: number
  private obstacleAt: number | null = null
  private wallAt: number | null = null

  constructor(windowMs: number = TUNING.style.windowMs) {
    this.windowMs = Number.isFinite(windowMs) && windowMs >= 0 ? windowMs : TUNING.style.windowMs
  }

  noteObstacleContact(nowMs: number): void {
    if (!Number.isFinite(nowMs)) return
    this.obstacleAt = nowMs
  }

  noteWallBounce(nowMs: number): void {
    if (!Number.isFinite(nowMs)) return
    this.wallAt = nowMs
  }

  consumeKick(nowMs: number): StyleBonusKind | null {
    if (!Number.isFinite(nowMs)) return null

    if (this.isFresh(this.obstacleAt, nowMs)) {
      this.obstacleAt = null
      return 'volley'
    }
    if (this.isFresh(this.wallAt, nowMs)) {
      this.wallAt = null
      return 'bank'
    }
    return null
  }

  reset(): void {
    this.obstacleAt = null
    this.wallAt = null
  }

  private isFresh(at: number | null, nowMs: number): boolean {
    if (at === null) return false
    const elapsed = nowMs - at
    return elapsed >= 0 && elapsed <= this.windowMs
  }
}
