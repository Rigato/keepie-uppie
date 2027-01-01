import Phaser from 'phaser'
import { PALETTE } from '../game/palette'
import { TUNING } from '../game/tuning'
import { DEFAULT_SAVE, type SaveStore, type SaveV1 } from '../platform/storage'
import { preloadConsumableIcons } from '../ui/consumable-icons'
import { PitStopShop, type PitStopShopSnapshot } from '../ui/pitstop-shop'
import type { PlayScene } from './PlayScene'

/** Dados passados pela Play ao abrir o Pit-Stop no marco da run. */
export interface PitStopSceneData {
  milestone: number
  checkpointIndex: number
  save?: SaveV1
}

/**
 * Overlay do Pit-Stop Shop como cena própria, lançada sobre a Play pausada
 * (mesmo padrão da PauseScene). Assim física, spawners, timers e input da
 * Play ficam realmente congelados enquanto o jogador compra.
 */
export class PitStopScene extends Phaser.Scene {
  /** Marco atual em metros (ex.: 1000). */
  milestone = 0
  /** Índice do checkpoint (1 = primeiro Pit-Stop, preços ×1.25). */
  checkpointIndex = 1
  shop?: PitStopShop
  /** Área do botão CONTINUE em coordenadas de mundo/tela. */
  continueRect = new Phaser.Geom.Rectangle(0, 0, 0, 0)
  private closing = false
  private initialSave: SaveV1 | null = null

  constructor() {
    super('PitStop')
  }

  init(data?: Partial<PitStopSceneData>): void {
    this.closing = false
    this.milestone =
      typeof data?.milestone === 'number' && Number.isFinite(data.milestone)
        ? Math.max(0, Math.floor(data.milestone))
        : 0
    this.checkpointIndex =
      typeof data?.checkpointIndex === 'number' && Number.isFinite(data.checkpointIndex)
        ? Math.max(1, Math.floor(data.checkpointIndex))
        : 1
    this.initialSave = data?.save ?? null
    this.shop = undefined
    this.continueRect.setTo(0, 0, 0, 0)
  }

  /** Garante os PNGs dos 7 ícones mesmo se o boot ainda não tiver carregado. */
  preload(): void {
    preloadConsumableIcons(this)
  }

  create(): void {
    const registrySave = this.registry.get('save') as SaveV1 | undefined
    const save = registrySave ?? this.initialSave ?? DEFAULT_SAVE
    this.shop = new PitStopShop(this, {
      milestone: this.milestone,
      checkpointIndex: this.checkpointIndex,
      save,
      onPersist: (next) => this.persistSave(next),
      onContinue: (finalSave) => this.finish(finalSave),
    })
    this.continueRect.setTo(
      this.shop.continueRect.x,
      this.shop.continueRect.y,
      this.shop.continueRect.width,
      this.shop.continueRect.height,
    )
    this.fadeInOverlay()
  }

  /**
   * Fade-in curto (W9.1): a câmera do Pit-Stop sai do scrim `skyDeep` até o
   * overlay em `TUNING.checkpoint.fadeInMs`. Não bloqueia input nem altera o
   * layout — o botão CONTINUE continua clicável durante o fade.
   */
  private fadeInOverlay(): void {
    const duration = TUNING.checkpoint.fadeInMs
    if (typeof duration !== 'number' || !Number.isFinite(duration) || duration <= 0) return
    const camera = this.cameras.main
    camera.resetFX()
    const color = PALETTE.skyDeep
    camera.fadeIn(
      Math.round(duration),
      (color >> 16) & 0xff,
      (color >> 8) & 0xff,
      color & 0xff,
    )
  }

  /** Snapshot da loja para smoke/verificação (inclui botões, cards e textos). */
  getSnapshot(): PitStopShopSnapshot | null {
    return this.shop?.getSnapshot() ?? null
  }

  /** Save atualizado pelas compras desta visita (moeda/loadout/inventário). */
  get save(): SaveV1 | undefined {
    return this.shop?.currentSave
  }

  private persistSave(next: SaveV1): void {
    this.registry.set('save', next)
    const store = this.registry.get('saveStore') as SaveStore | undefined
    if (store) void store.save(next)
  }

  private finish(finalSave: SaveV1): void {
    if (this.closing) return
    this.closing = true
    this.persistSave(finalSave)
    const play = this.scene.get('Play') as PlayScene
    play.resumeFromPitStop?.({ save: finalSave })
    this.scene.resume('Play')
    this.scene.stop()
  }
}
