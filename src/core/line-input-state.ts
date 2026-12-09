import type { Vec2 } from '../game/contracts'
import { TUNING } from '../game/tuning'
import { clampLine, lineLength, type LineBounds, type LineSegment } from './line-kick'

/** Caixa degenerada/inválida cai nos limites do mundo, nunca em NaN. */
function saneBounds(bounds: LineBounds): LineBounds {
  const width = Number.isFinite(bounds.width) && bounds.width > 0 ? bounds.width : TUNING.world.width
  const height =
    Number.isFinite(bounds.height) && bounds.height > 0 ? bounds.height : TUNING.world.height
  return { width, height }
}

/**
 * Máquina de estado da linha desenhada. Pura: sem Phaser, sem relógio e sem
 * regra de chute — a colisão e o `applyKick` ficam na cena (plano §5.3).
 *
 * Ciclo: `begin` apaga a linha anterior e prendo o ponteiro dono; `move` só
 * altera o endpoint do dono; `end` solta o ponteiro mas deixa a linha armada;
 * `clear` apaga tudo (consumo, morte, retry, troca de modo).
 *
 * O input já chega em coordenadas de tela (0..width × 0..height): a cena converte
 * `pointer.worldY - cameraY` antes de chamar. `clampLine`/`lineLength` vêm do
 * core, então comprimento máximo, mínimo e bordas seguem `TUNING.line`/`TUNING.world`.
 */
export class LineInputState {
  private segment: LineSegment | null = null
  private ownerId: number | null = null
  private enabled = true
  private exhausted = false
  private bounds: LineBounds

  constructor(bounds: LineBounds = TUNING.world) {
    this.bounds = saneBounds(bounds)
  }

  /** Novo `pointerdown` de jogo: substitui a linha e vira dono do arrasto. */
  begin(pointerId: number, point: Vec2): void {
    if (!this.enabled) return
    this.clear()
    this.segment = clampLine(point, point, TUNING.line.maxLength, this.bounds)
    this.ownerId = pointerId
  }

  /** Atualiza o endpoint mantendo a âncora original; somente o dono move. */
  move(pointerId: number, point: Vec2): void {
    if (!this.enabled || this.ownerId !== pointerId || !this.segment) return
    const anchor = { x: this.segment.ax, y: this.segment.ay }
    this.segment = clampLine(anchor, point, TUNING.line.maxLength, this.bounds)
  }

  /** `pointerup` do dono: encerra o arrasto, a linha permanece armada. */
  end(pointerId: number): void {
    if (this.ownerId !== pointerId) return
    this.ownerId = null
  }

  /** Consumo/morte/retry/troca de modo. Não mexe em `enabled`/`exhausted`. */
  clear(): void {
    this.segment = null
    this.ownerId = null
  }

  /** Cópia do segmento atual; `null` quando não há linha. */
  getSegment(): LineSegment | null {
    return this.segment ? { ...this.segment } : null
  }

  hasLine(): boolean {
    return this.segment !== null
  }

  /** Ainda há um dedo/mouse arrastando esta linha. */
  isDrawing(): boolean {
    return this.ownerId !== null
  }

  /**
   * Ativo = comprimento mínimo atingido. É uma função só do segmento (não
   * consulta `enabled`): a cena chama `clear()` ao desativar, então uma linha
   * armada nunca fica ativa fora do modo linha.
   */
  isActive(): boolean {
    return this.segment !== null && lineLength(this.segment) >= TUNING.line.minLength
  }

  isOwner(pointerId: number): boolean {
    return this.ownerId !== null && this.ownerId === pointerId
  }

  isEnabled(): boolean {
    return this.enabled
  }

  /**
   * Desligado ignora todo input novo (`begin`/`move`) e solta o arrasto atual,
   * mas preserva a linha armada: a UI pode escondê-la e a cena decide quando
   * chamar `clear()` (Aimed, pausa, morte).
   */
  setEnabled(enabled: boolean): void {
    this.enabled = enabled
    if (!enabled) this.ownerId = null
  }

  /** Só estado visual (linha cinza); não bloqueia nem consome a linha. */
  setExhausted(exhausted: boolean): void {
    this.exhausted = exhausted
  }

  isExhausted(): boolean {
    return this.exhausted
  }

  /** Troca a caixa de coordenadas (ex.: resize); revalida na próxima chamada. */
  setBounds(bounds: LineBounds): void {
    this.bounds = saneBounds(bounds)
  }
}
