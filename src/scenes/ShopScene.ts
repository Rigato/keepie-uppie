import Phaser from 'phaser'
import {
  ACTIVATABLE_IDS,
  PASSIVE_IDS,
  type ConsumableId,
} from '../core/consumables'
import {
  BALLS,
  TRAILS,
  canBuyCosmetic,
  getBall,
  getTrail,
  isBallUnlocked,
  isTrailUnlocked,
  unlockBall,
  unlockTrail,
} from '../core/cosmetics'
import { buy, canBuy, canEquip, equippedIds, isEquipped, toggleEquip } from '../core/shop'
import { audio } from '../fx/audio'
import { BUILD_LABEL } from '../game/build-info'
import { FONT_MONO, FONT_SANS } from '../game/config'
import { CSS_PALETTE, PALETTE } from '../game/palette'
import { TUNING } from '../game/tuning'
import {
  DEFAULT_SAVE,
  type SaveStore,
  type SaveV1,
} from '../platform/storage'
import { drawBackdrop } from '../ui/backdrop'
import { createBallPreview } from '../ui/ball'
import {
  SHOP_CARD_COMPACT_HEIGHT,
  SHOP_CARD_WIDTH,
  ShopButton,
  ShopCard,
} from '../ui/shop-card'
import { LoadoutPanel } from '../ui/shop-loadout'
import { setPageAtmosphere } from '../ui/page-atmosphere'
import { drawTrailPreview } from '../ui/trail'

const CARD_X = 40
/** Cards compactos (76 px) empilhados em duas seções: 2 passivos + 5 ativáveis. */
const CARD_GAP = 6
const PASSIVE_HEADER_Y = 215
const PASSIVE_TOP = 228
const ACTIVATABLE_HEADER_Y = 397
const ACTIVATABLE_TOP = 409
const NOTE_Y = 828
const LOADOUT_Y = 840
const BACK_Y = 976
const BUILD_Y = 1040

/** Topo (Y) do card de índice `index` em uma seção empilhada. */
function cardTop(base: number, index: number): number {
  return base + index * (SHOP_CARD_COMPACT_HEIGHT + CARD_GAP)
}

const S = TUNING.shop
const BALANCE_Y = S.balanceY

type ShopTabId = 'boosts' | 'gear'
type GearSubTabId = 'balls' | 'trails'
type GearKind = 'ball' | 'trail'

/**
 * Loja em 2 abas: BOOSTS (consumíveis + loadout de 3 slots) e GEAR (bolas e
 * rastros cosméticos, compra permanente). Lê o save do registry, compra/equipa
 * com as funções puras de `core/shop` e `core/cosmetics` e persiste pelo
 * `saveStore`. `refresh()` atualiza só a parte dinâmica, sem reiniciar a cena.
 */
export class ShopScene extends Phaser.Scene {
  private readonly cards = new Map<ConsumableId, ShopCard>()
  private gearCards: GearCard[] = []
  private activeTab: ShopTabId = 'boosts'
  private gearSubTab: GearSubTabId = 'balls'
  private balanceGroup?: Phaser.GameObjects.Container
  private balanceText?: Phaser.GameObjects.Text
  private balanceCoin?: Phaser.GameObjects.Arc
  private loadout?: LoadoutPanel
  private leaving = false
  private switching = false

  constructor() {
    super('Shop')
  }

  init(data?: { tab?: string; gearSub?: string }): void {
    this.activeTab = data?.tab === 'gear' ? 'gear' : 'boosts'
    this.gearSubTab = data?.gearSub === 'trails' ? 'trails' : 'balls'
    this.leaving = false
    this.switching = false
    this.cards.clear()
    this.gearCards = []
    this.loadout = undefined
  }

  create(): void {
    const { width } = TUNING.world
    this.leaving = false
    this.switching = false
    this.cards.clear()
    this.gearCards = []

    setPageAtmosphere('golden')
    drawBackdrop(this, { walls: false })

    this.add
      .text(width / 2, S.titleY, 'SHOP', {
        fontFamily: FONT_SANS,
        fontSize: '44px',
        color: CSS_PALETTE.ink,
        fontStyle: 'bold',
      })
      .setOrigin(0.5)
      .setLetterSpacing(4)

    this.balanceGroup = this.add.container(width / 2, BALANCE_Y)
    this.balanceCoin = this.add
      .circle(0, 0, 7, PALETTE.coin)
      .setStrokeStyle(1.5, PALETTE.ballShade, 0.9)
    this.balanceText = this.add
      .text(0, 0, 'COINS 0', {
        fontFamily: FONT_MONO,
        fontSize: '16px',
        color: CSS_PALETTE.ink,
        fontStyle: 'bold',
      })
      .setOrigin(0, 0.5)
    this.balanceGroup.add([this.balanceCoin, this.balanceText])

    this.createTabs(width)
    if (this.activeTab === 'boosts') this.createBoostsTab(width)
    else this.createGearTab(width)

    new ShopButton(this, width / 2, BACK_Y, {
      label: 'BACK',
      width: 200,
      height: 54,
      variant: 'secondary',
      touchWidth: 224,
      touchHeight: 64,
      fontSize: '18px',
      letterSpacing: 3,
      onClick: () => this.goBack(),
    })

    this.add
      .text(width / 2, BUILD_Y, BUILD_LABEL, {
        fontFamily: FONT_SANS,
        fontSize: '11px',
        color: CSS_PALETTE.inkDim,
      })
      .setOrigin(0.5)
      .setAlpha(0.5)

    this.input.keyboard?.on('keydown-ESC', () => this.goBack())

    // O card pode ser criado antes do primeiro refresh: desenha o estado atual.
    this.refresh()
  }

  /** Abas BOOSTS/GEAR no topo e, no GEAR, sub-abas BALLS/TRAILS. */
  private createTabs(width: number): void {
    const total = S.tabWidth * 2 + S.tabGap
    const left = (width - total) / 2
    const boostsX = left + S.tabWidth / 2
    const gearX = left + S.tabWidth + S.tabGap + S.tabWidth / 2

    this.addTab(boostsX, S.tabsY, S.tabWidth, S.tabHeight, 'BOOSTS', this.activeTab === 'boosts', false, () => {
      this.switchScene({ tab: 'boosts' })
    })
    this.addTab(gearX, S.tabsY, S.tabWidth, S.tabHeight, 'GEAR', this.activeTab === 'gear', false, () => {
      this.switchScene({ tab: 'gear', gearSub: this.gearSubTab })
    })

    if (this.activeTab !== 'gear') return
    const subTotal = S.gearSubWidth * 2 + S.gearSubGap
    const subLeft = (width - subTotal) / 2
    const ballsX = subLeft + S.gearSubWidth / 2
    const trailsX = subLeft + S.gearSubWidth + S.gearSubGap + S.gearSubWidth / 2
    this.addTab(ballsX, S.gearSubY, S.gearSubWidth, S.gearSubHeight, 'BALLS', this.gearSubTab === 'balls', true, () => {
      this.switchScene({ tab: 'gear', gearSub: 'balls' })
    })
    this.addTab(trailsX, S.gearSubY, S.gearSubWidth, S.gearSubHeight, 'TRAILS', this.gearSubTab === 'trails', true, () => {
      this.switchScene({ tab: 'gear', gearSub: 'trails' })
    })
  }

  private addTab(
    x: number,
    y: number,
    width: number,
    height: number,
    label: string,
    active: boolean,
    small: boolean,
    onSelect: () => void,
  ): void {
    const bg = this.add.graphics()
    bg.fillStyle(active ? PALETTE.accent : PALETTE.bgSoft, active ? 0.18 : 0.58)
    bg.fillRoundedRect(x - width / 2, y - height / 2, width, height, 9)
    bg.lineStyle(active ? 2 : 1.2, active ? PALETTE.accent : PALETTE.inkDim, active ? 0.92 : 0.32)
    bg.strokeRoundedRect(x - width / 2, y - height / 2, width, height, 9)
    this.add
      .text(x, y, label, {
        fontFamily: FONT_SANS,
        fontSize: small ? '11px' : '13px',
        color: active ? CSS_PALETTE.accent : CSS_PALETTE.inkDim,
        fontStyle: 'bold',
      })
      .setOrigin(0.5)
      .setLetterSpacing(2)
    if (active) return
    const zone = this.add
      .zone(x, y, width, height + 14)
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true })
    zone.on('pointerdown', () => {
      if (this.switching || this.leaving) return
      this.switching = true
      audio.play('ui')
      onSelect()
    })
  }

  /** Troca de aba/sub-aba reiniciando a cena com o save intacto no registry. */
  private switchScene(data: { tab: ShopTabId; gearSub?: GearSubTabId }): void {
    this.scene.restart(data)
  }

  private createBoostsTab(width: number): void {
    this.add
      .text(
        width / 2,
        S.boostsSubtitleY,
        'PASSIVES APPLY AUTOMATICALLY · EQUIP UP TO 3 ACTIVATABLES',
        {
          fontFamily: FONT_SANS,
          fontSize: '10px',
          color: CSS_PALETTE.inkDim,
        },
      )
      .setOrigin(0.5)
      .setLetterSpacing(1)

    // Régua discreta separando o cabeçalho dos cards.
    const rule = this.add.graphics()
    rule.lineStyle(1, PALETTE.accent, 0.14)
    rule.lineBetween(CARD_X, S.boostsRuleY, CARD_X + SHOP_CARD_WIDTH, S.boostsRuleY)

    const handlers = {
      onBuy: (item: ConsumableId) => this.buyItem(item),
      onEquip: (item: ConsumableId) => this.toggleEquipItem(item),
    }

    this.addSectionHeader(CARD_X, PASSIVE_HEADER_Y, 'PASSIVES (AUTO)')
    PASSIVE_IDS.forEach((id, index) => {
      this.cards.set(
        id,
        new ShopCard(this, id, CARD_X, cardTop(PASSIVE_TOP, index), handlers, {
          compact: true,
        }),
      )
    })

    this.addSectionHeader(CARD_X, ACTIVATABLE_HEADER_Y, 'ACTIVATABLES · 3 SLOTS')
    ACTIVATABLE_IDS.forEach((id, index) => {
      this.cards.set(
        id,
        new ShopCard(this, id, CARD_X, cardTop(ACTIVATABLE_TOP, index), handlers, {
          compact: true,
        }),
      )
    })

    this.add
      .text(
        width / 2,
        NOTE_Y,
        'Tap active items in-game to use them. Passives trigger automatically.',
        {
          fontFamily: FONT_SANS,
          fontSize: '10px',
          color: CSS_PALETTE.inkDim,
        },
      )
      .setOrigin(0.5)
      .setAlpha(0.8)

    this.loadout = new LoadoutPanel(this, CARD_X, LOADOUT_Y, { compact: true })
  }

  /** Cabeçalho de seção da aba BOOSTS (alinhado à esquerda, sobre os cards). */
  private addSectionHeader(x: number, y: number, label: string): void {
    this.add
      .text(x, y, label, {
        fontFamily: FONT_SANS,
        fontSize: '11px',
        color: CSS_PALETTE.accent,
        fontStyle: 'bold',
      })
      .setOrigin(0, 0.5)
      .setLetterSpacing(1.5)
  }

  /** Grade 2 colunas: 7 bolas (4 linhas) ou 5 rastros (3 linhas) cabem sem scroll. */
  private createGearTab(width: number): void {
    const rule = this.add.graphics()
    rule.lineStyle(1, PALETTE.accent, 0.14)
    rule.lineBetween(S.gearMarginX, S.boostsRuleY, width - S.gearMarginX, S.boostsRuleY)

    this.add
      .text(width / 2, S.gearHintY, 'PERMANENT UNLOCKS · BUY ONCE, EQUIP ANYTIME', {
        fontFamily: FONT_SANS,
        fontSize: '11px',
        color: CSS_PALETTE.inkDim,
      })
      .setOrigin(0.5)
      .setLetterSpacing(1.5)
      .setAlpha(0.85)

    const isBalls = this.gearSubTab === 'balls'
    const items = isBalls ? BALLS : TRAILS
    items.forEach((def, index) => {
      const col = index % 2
      const row = Math.floor(index / 2)
      const x = S.gearMarginX + col * (S.gearCardWidth + S.gearCardGapX)
      const y = S.gearGridTop + row * (S.gearCardHeight + S.gearCardGapY)
      const kind: GearKind = isBalls ? 'ball' : 'trail'
      this.gearCards.push(
        new GearCard(this, kind, def.id, def.name, def.price, x, y, (cardKind, id) => {
          this.handleGearAction(cardKind, id)
        }),
      )
    })
  }

  /** Atualiza saldo, cards e loadout a partir do save do registry. */
  refresh(): void {
    const save = this.currentSave()
    this.syncBalance(save.totalCoins)
    for (const card of this.cards.values()) card.update(save)
    this.loadout?.update(equippedIds(save))
    for (const card of this.gearCards) card.update(save)
  }

  /**
   * Compra uma unidade. Retorna false (com whiff) quando falta moeda.
   * Público para a cena poder ser dirigida por testes/console.
   */
  buyItem(id: ConsumableId): boolean {
    const save = this.currentSave()
    if (!canBuy(save, id)) {
      audio.play('whiff')
      this.shakeBalance()
      return false
    }

    const next = buy(save, id)
    this.commit(next)
    audio.play('ui')
    this.refresh()
    this.cards.get(id)?.pulse()
    this.pulseBalance()
    return true
  }

  /**
   * Equipa ou desequipa (desequipar não exige posse). Retorna false, com
   * whiff, quando o item não pode entrar no loadout.
   */
  toggleEquipItem(id: ConsumableId): boolean {
    const save = this.currentSave()
    if (!isEquipped(save, id) && !canEquip(save, id)) {
      audio.play('whiff')
      return false
    }

    const next = toggleEquip(save, id)
    this.commit(next)
    audio.play('ui')
    this.refresh()
    this.cards.get(id)?.pulse()
    return true
  }

  /**
   * Ação do botão de um card GEAR: compra permanente (auto-equipa) quando
   * ainda não possui e há moedas; senão equipa se já possui.
   */
  handleGearAction(kind: GearKind, id: string): boolean {
    if (kind === 'ball') return this.buyOrEquipBall(id)
    return this.buyOrEquipTrail(id)
  }

  private buyOrEquipBall(id: string): boolean {
    const save = this.currentSave()
    const def = getBall(id)
    if (!def) return false
    if (!isBallUnlocked(save.unlockedBalls, id)) {
      if (!canBuyCosmetic(id, save.totalCoins, save.unlockedBalls)) {
        audio.play('whiff')
        this.shakeBalance()
        return false
      }
      const next: SaveV1 = {
        ...save,
        totalCoins: save.totalCoins - def.price,
        unlockedBalls: unlockBall(save.unlockedBalls, id),
        equippedBall: id,
      }
      this.commit(next)
      audio.play('ui')
      this.refresh()
      this.pulseGear('ball', id)
      this.pulseBalance()
      return true
    }
    if (save.equippedBall === id) return true
    const next: SaveV1 = { ...save, equippedBall: id }
    this.commit(next)
    audio.play('ui')
    this.refresh()
    this.pulseGear('ball', id)
    return true
  }

  private buyOrEquipTrail(id: string): boolean {
    const save = this.currentSave()
    const def = getTrail(id)
    if (!def) return false
    if (!isTrailUnlocked(save.unlockedTrails, id)) {
      if (!canBuyCosmetic(id, save.totalCoins, save.unlockedTrails)) {
        audio.play('whiff')
        this.shakeBalance()
        return false
      }
      const next: SaveV1 = {
        ...save,
        totalCoins: save.totalCoins - def.price,
        unlockedTrails: unlockTrail(save.unlockedTrails, id),
        equippedTrail: id,
      }
      this.commit(next)
      audio.play('ui')
      this.refresh()
      this.pulseGear('trail', id)
      this.pulseBalance()
      return true
    }
    if (save.equippedTrail === id) return true
    const next: SaveV1 = { ...save, equippedTrail: id }
    this.commit(next)
    audio.play('ui')
    this.refresh()
    this.pulseGear('trail', id)
    return true
  }

  private pulseGear(kind: GearKind, id: string): void {
    const card = this.gearCards.find((entry) => entry.kind === kind && entry.id === id)
    card?.pulse()
  }

  private currentSave(): SaveV1 {
    return (this.registry.get('save') as SaveV1 | undefined) ?? DEFAULT_SAVE
  }

  private commit(next: SaveV1): void {
    this.registry.set('save', next)
    const store = this.registry.get('saveStore') as SaveStore | undefined
    if (store) void store.save(next)
  }

  /** Centraliza o conjunto moeda + "COINS n" no topo. */
  private syncBalance(coins: number): void {
    const group = this.balanceGroup
    const text = this.balanceText
    const coin = this.balanceCoin
    if (!group || !text || !coin) return

    text.setText(`COINS ${coins}`)
    const radius = 7
    const gap = 8
    const totalWidth = radius * 2 + gap + text.width
    const left = -totalWidth / 2

    coin.setPosition(left + radius, 0)
    text.setPosition(left + radius * 2 + gap, 0)
    group.setPosition(TUNING.world.width / 2, BALANCE_Y).setScale(1)
  }

  private pulseBalance(): void {
    const group = this.balanceGroup
    if (!group) return
    this.tweens.killTweensOf(group)
    this.syncBalance(this.currentSave().totalCoins)
    this.tweens.add({
      targets: group,
      scaleX: 1.08,
      scaleY: 1.08,
      duration: 90,
      yoyo: true,
      ease: 'Quad.out',
    })
  }

  private shakeBalance(): void {
    const group = this.balanceGroup
    if (!group) return
    const baseX = TUNING.world.width / 2
    this.tweens.killTweensOf(group)
    group.setPosition(baseX - 5, BALANCE_Y).setScale(1)
    this.tweens.add({
      targets: group,
      x: baseX + 5,
      duration: 45,
      yoyo: true,
      repeat: 3,
      ease: 'Sine.inOut',
      onComplete: () => group.setX(baseX),
    })
  }

  private goBack(): void {
    if (this.leaving) return
    this.leaving = true
    audio.play('ui')
    this.scene.start('Title')
  }
}

/**
 * Card cosmético da grade GEAR: prévia real (bola PNG/procedural ou amostra do
 * rastro), nome, preço e um único botão de estado BUY / EQUIP / EQUIPPED.
 */
class GearCard {
  readonly kind: GearKind
  readonly id: string
  readonly root: Phaser.GameObjects.Container
  private readonly scene: Phaser.Scene
  private readonly priceText: Phaser.GameObjects.Text
  private readonly button: ShopButton

  constructor(
    scene: Phaser.Scene,
    kind: GearKind,
    id: string,
    name: string,
    price: number,
    x: number,
    y: number,
    onAction: (kind: GearKind, id: string) => void,
  ) {
    this.scene = scene
    this.kind = kind
    this.id = id

    const width = S.gearCardWidth
    const height = S.gearCardHeight
    this.root = scene.add.container(x + width / 2, y + height / 2)

    const bg = scene.add.graphics()
    bg.fillStyle(PALETTE.bgSoft, 0.92)
    bg.fillRoundedRect(-width / 2, -height / 2, width, height, 12)
    bg.lineStyle(1.5, PALETTE.accent, 0.28)
    bg.strokeRoundedRect(-width / 2, -height / 2, width, height, 12)
    this.root.add(bg)

    const tileSize = S.gearPreviewTile
    const previewX = -72
    const previewY = -2
    const tile = scene.add.graphics()
    if (kind === 'trail') {
      // B5.0: fundo azul-marinho para os rastros claros (chalk/sunset/etc.)
      // ficarem nítidos dentro do card; brilho quente discreto na base.
      tile.fillStyle(PALETTE.inkNavy, S.gearTrailTileAlpha)
      tile.fillRoundedRect(previewX - tileSize / 2, previewY - tileSize / 2, tileSize, tileSize, 12)
      tile.fillStyle(PALETTE.amber, S.gearTrailTileGlowAlpha)
      tile.fillCircle(previewX, previewY + tileSize * 0.16, tileSize * 0.42)
      tile.lineStyle(1, PALETTE.gold, 0.3)
      tile.strokeRoundedRect(previewX - tileSize / 2, previewY - tileSize / 2, tileSize, tileSize, 12)
    } else {
      tile.fillStyle(PALETTE.bg, 0.55)
      tile.fillRoundedRect(previewX - tileSize / 2, previewY - tileSize / 2, tileSize, tileSize, 12)
      tile.lineStyle(1, PALETTE.accent, 0.25)
      tile.strokeRoundedRect(previewX - tileSize / 2, previewY - tileSize / 2, tileSize, tileSize, 12)
    }
    this.root.add(tile)

    if (kind === 'ball') {
      this.root.add(createBallPreview(scene, previewX, previewY, S.gearPreviewRadius, id))
    } else {
      const preview = scene.add.graphics()
      drawTrailPreview(preview, id, previewX, previewY, tileSize * 0.78, {
        darkBackdrop: true,
      })
      this.root.add(preview)
    }

    this.root.add(
      scene.add
        .text(-22, -60, name, {
          fontFamily: FONT_SANS,
          fontSize: '13px',
          color: CSS_PALETTE.ink,
          fontStyle: 'bold',
        })
        .setLetterSpacing(0.4),
    )

    this.priceText = scene.add.text(-22, -36, `${price} COINS`, {
      fontFamily: FONT_MONO,
      fontSize: '12px',
      color: CSS_PALETTE.ball,
      fontStyle: 'bold',
    })
    this.root.add(this.priceText)

    this.button = new ShopButton(scene, 42, 48, {
      label: 'BUY',
      width: S.gearButtonWidth,
      height: S.gearButtonHeight,
      variant: 'primary',
      touchWidth: 142,
      touchHeight: 52,
      fontSize: '12px',
      letterSpacing: 1.5,
      onClick: () => onAction(kind, id),
    })
    this.root.add(this.button.root)
  }

  update(save: SaveV1): void {
    const unlocked =
      this.kind === 'ball'
        ? isBallUnlocked(save.unlockedBalls, this.id)
        : isTrailUnlocked(save.unlockedTrails, this.id)
    const equipped =
      this.kind === 'ball' ? save.equippedBall === this.id : save.equippedTrail === this.id
    const unlockedList = this.kind === 'ball' ? save.unlockedBalls : save.unlockedTrails
    const canBuyNow = !unlocked && canBuyCosmetic(this.id, save.totalCoins, unlockedList)

    this.priceText.setAlpha(unlocked ? 0.75 : 1)
    if (equipped) {
      this.button.set('EQUIPPED', true, 'active')
    } else if (unlocked) {
      this.button.set('EQUIP', true, 'secondary')
    } else {
      this.button.set('BUY', canBuyNow, 'primary')
    }
  }

  pulse(): void {
    this.scene.tweens.killTweensOf(this.root)
    this.root.setScale(1)
    this.scene.tweens.add({
      targets: this.root,
      scaleX: 1.02,
      scaleY: 1.02,
      duration: 90,
      yoyo: true,
      ease: 'Quad.out',
    })
  }
}
