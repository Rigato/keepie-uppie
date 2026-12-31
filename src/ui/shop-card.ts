import Phaser from 'phaser'
import { CONSUMABLES, type ConsumableId } from '../core/consumables'
import { canBuy, canEquip, isEquipped, ownedCount } from '../core/shop'
import { FONT_MONO, FONT_SANS } from '../game/config'
import { CSS_PALETTE, PALETTE } from '../game/palette'
import type { SaveV1 } from '../platform/storage'
import {
  CONSUMABLE_COLORS,
  addConsumableIcon,
  drawConsumableIcon,
} from './consumable-icons'

export const SHOP_CARD_WIDTH = 460
export const SHOP_CARD_HEIGHT = 118
/** Altura do card compacto usado na aba BOOSTS com 7 consumíveis. */
export const SHOP_CARD_COMPACT_HEIGHT = 76

/** Moldura do ícone; o desenho compartilhado usa 60 para ficar legível. */
const ICON_SIZE = 56
const ICON_DRAW_SIZE = 60
const BUTTON_WIDTH = 112
const BUTTON_HEIGHT = 36
/**
 * Área de toque bem maior que o desenho. Os dois botões do card ficam com as
 * zonas quase encostadas no meio do card, deslocadas para fora, sem sobrepor.
 */
const BUTTON_TOUCH_WIDTH = 124
const BUTTON_TOUCH_HEIGHT = 56
const BUTTON_TOUCH_OFFSET = 7
/** Distância entre os centros dos dois botões empilhados. */
const BUTTON_GAP = 44

/** Texto claro sobre o botão primário (teal escuro). */
const TEXT_ON_DARK = '#f8f4e8'

/** Configuração geométrica interna do card (normal e compacta). */
interface CardLayout {
  height: number
  radius: number
  iconSize: number
  iconDrawSize: number
  iconX: number
  iconY: number
  textX: number
  nameY: number
  nameSize: string
  descriptionY: number
  descriptionSize: string
  descriptionWrap: number
  priceY: number
  priceSize: string
  ownedX: number
  ownedY: number
  ownedSize: string
  buttonX: number
  buttonWidth: number
  buttonHeight: number
  buttonFontSize: string
  buttonGap: number
  buttonTouchWidth: number
  buttonTouchHeight: number
  buttonTouchOffset: number
}

/**
 * Coordenadas locais ao centro do card (230, 59). A coluna de texto termina
 * antes da coluna dos botões, que ocupam a direita do card.
 */
const STANDARD_LAYOUT: CardLayout = {
  height: SHOP_CARD_HEIGHT,
  radius: 12,
  iconSize: ICON_SIZE,
  iconDrawSize: ICON_DRAW_SIZE,
  iconX: -186,
  iconY: 0,
  textX: -142,
  nameY: -44,
  nameSize: '18px',
  descriptionY: -20,
  descriptionSize: '11px',
  descriptionWrap: 234,
  priceY: 20,
  priceSize: '13px',
  ownedX: 92,
  ownedY: 22,
  ownedSize: '11px',
  buttonX: 160,
  buttonWidth: BUTTON_WIDTH,
  buttonHeight: BUTTON_HEIGHT,
  buttonFontSize: '14px',
  buttonGap: BUTTON_GAP,
  buttonTouchWidth: BUTTON_TOUCH_WIDTH,
  buttonTouchHeight: BUTTON_TOUCH_HEIGHT,
  buttonTouchOffset: BUTTON_TOUCH_OFFSET,
}

/** Card compacto (76 px): cabe 7 itens em duas seções na aba BOOSTS. */
const COMPACT_LAYOUT: CardLayout = {
  height: SHOP_CARD_COMPACT_HEIGHT,
  radius: 10,
  iconSize: 44,
  iconDrawSize: 44,
  iconX: -198,
  iconY: 0,
  textX: -168,
  nameY: -27,
  nameSize: '14px',
  descriptionY: -7,
  descriptionSize: '10px',
  descriptionWrap: 272,
  priceY: 19,
  priceSize: '11px',
  ownedX: 106,
  ownedY: 21,
  ownedSize: '10px',
  buttonX: 172,
  buttonWidth: 96,
  buttonHeight: 24,
  buttonFontSize: '12px',
  buttonGap: 30,
  buttonTouchWidth: 108,
  buttonTouchHeight: 30,
  buttonTouchOffset: 0,
}

export interface ShopCardOptions {
  /** Layout de 76 px usado na aba BOOSTS para caber os 7 consumíveis. */
  compact?: boolean
}

export type ShopButtonVariant = 'primary' | 'secondary' | 'active'

export interface ShopButtonOptions {
  label: string
  width: number
  height: number
  variant?: ShopButtonVariant
  touchWidth?: number
  touchHeight?: number
  /** Desloca a área de toque no eixo Y sem mover o desenho do botão. */
  touchOffsetY?: number
  fontSize?: string
  letterSpacing?: number
  onClick: () => void
}

/**
 * Botão da loja: fundo em Graphics, rótulo em Text e uma Zone de toque maior
 * que o desenho. O clique dispara no `pointerup` — trocar de cena no
 * `pointerdown` deixava o release cair na cena seguinte e reabrir a loja.
 * Desabilitado fica translúcido e não recebe input.
 */
export class ShopButton {
  readonly root: Phaser.GameObjects.Container
  private readonly bg: Phaser.GameObjects.Graphics
  private readonly label: Phaser.GameObjects.Text
  private readonly hit: Phaser.GameObjects.Zone
  private readonly width: number
  private readonly height: number
  private readonly onClick: () => void
  private enabled = false
  private hovered = false
  private pressed = false
  private variant: ShopButtonVariant = 'secondary'

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    options: ShopButtonOptions,
  ) {
    this.width = options.width
    this.height = options.height
    this.onClick = options.onClick

    this.root = scene.add.container(x, y)
    this.bg = scene.add.graphics()
    this.label = scene.add
      .text(0, 0, options.label, {
        fontFamily: FONT_SANS,
        fontSize: options.fontSize ?? '14px',
        color: CSS_PALETTE.ink,
        fontStyle: 'bold',
      })
      .setOrigin(0.5)
      .setLetterSpacing(options.letterSpacing ?? 1)

    this.hit = scene.add
      .zone(
        0,
        options.touchOffsetY ?? 0,
        options.touchWidth ?? BUTTON_TOUCH_WIDTH,
        options.touchHeight ?? BUTTON_TOUCH_HEIGHT,
      )
      .setOrigin(0.5)

    this.root.add([this.bg, this.label, this.hit])

    this.hit.on('pointerover', () => {
      this.hovered = true
      this.draw()
    })
    this.hit.on('pointerout', () => {
      this.hovered = false
      // Sair da área cancela o clique: só vale o release sobre o botão.
      this.pressed = false
      this.draw()
    })
    this.hit.on('pointerdown', () => {
      if (!this.enabled || this.pressed) return
      this.pressed = true
      scene.tweens.add({
        targets: this.root,
        scaleX: 0.96,
        scaleY: 0.96,
        duration: 55,
        yoyo: true,
        ease: 'Quad.out',
      })
    })
    this.hit.on('pointerup', () => {
      // O guard evita dois cliques no mesmo toque (e o clique duplo acidental).
      if (!this.pressed) return
      this.pressed = false
      if (!this.enabled) return
      this.onClick()
    })
    this.hit.on('pointerupoutside', () => {
      this.pressed = false
    })

    this.set(options.label, true, options.variant ?? 'secondary')
  }

  set(label: string, enabled: boolean, variant: ShopButtonVariant): void {
    this.variant = variant
    this.label.setText(label)
    this.label.setColor(
      variant === 'primary'
        ? TEXT_ON_DARK
        : variant === 'active'
          ? CSS_PALETTE.accent
          : CSS_PALETTE.ink,
    )

    if (enabled !== this.enabled) {
      this.enabled = enabled
      if (enabled) {
        this.hit.setInteractive({ useHandCursor: true })
      } else {
        this.hit.disableInteractive()
        this.hovered = false
        this.pressed = false
      }
    }

    this.root.setAlpha(enabled ? 1 : 0.35)
    this.draw()
  }

  private draw(): void {
    const halfW = this.width / 2
    const halfH = this.height / 2
    let fill: number = PALETTE.bg
    let fillAlpha = 0.9
    let stroke: number = PALETTE.accent
    let strokeAlpha = 0.55

    if (this.variant === 'primary') {
      fill = this.hovered
        ? Phaser.Display.Color.IntegerToColor(PALETTE.accent).brighten(22).color
        : PALETTE.accent
      fillAlpha = 1
      stroke = fill
      strokeAlpha = 0.9
    } else if (this.variant === 'active') {
      fill = PALETTE.accent
      fillAlpha = this.hovered ? 0.28 : 0.16
      stroke = PALETTE.accent
      strokeAlpha = 0.9
    } else if (this.hovered) {
      fill = Phaser.Display.Color.IntegerToColor(PALETTE.bgSoft).darken(6).color
      fillAlpha = 1
      strokeAlpha = 0.9
    }

    this.bg.clear()
    this.bg.fillStyle(fill, fillAlpha)
    this.bg.fillRoundedRect(-halfW, -halfH, this.width, this.height, 10)
    this.bg.lineStyle(1.5, stroke, strokeAlpha)
    this.bg.strokeRoundedRect(-halfW, -halfH, this.width, this.height, 10)
  }
}

export interface ShopCardHandlers {
  onBuy: (id: ConsumableId) => void
  onEquip: (id: ConsumableId) => void
}

/**
 * Card de um consumível. A parte visual é criada uma vez; `update(save)`
 * atualiza apenas os textos e os estados dos botões. Passivos (`net`,
 * `coin_doubler`) não têm botão de equipar: mostram um selo `AUTO`.
 */
export class ShopCard {
  readonly root: Phaser.GameObjects.Container
  private readonly scene: Phaser.Scene
  private readonly id: ConsumableId
  private readonly color: number
  private readonly ownedText: Phaser.GameObjects.Text
  private readonly buyButton: ShopButton
  private readonly equipButton?: ShopButton

  constructor(
    scene: Phaser.Scene,
    id: ConsumableId,
    x: number,
    y: number,
    handlers: ShopCardHandlers,
    options: ShopCardOptions = {},
  ) {
    const def = CONSUMABLES[id]
    const layout = options.compact ? COMPACT_LAYOUT : STANDARD_LAYOUT
    this.scene = scene
    this.id = id
    this.color = CONSUMABLE_COLORS[id]

    this.root = scene.add.container(
      x + SHOP_CARD_WIDTH / 2,
      y + layout.height / 2,
    )

    const halfW = SHOP_CARD_WIDTH / 2
    const halfH = layout.height / 2

    const bg = scene.add.graphics()
    bg.fillStyle(PALETTE.bgSoft, 0.92)
    bg.fillRoundedRect(-halfW, -halfH, SHOP_CARD_WIDTH, layout.height, layout.radius)
    bg.lineStyle(1.5, PALETTE.accent, 0.28)
    bg.strokeRoundedRect(-halfW, -halfH, SHOP_CARD_WIDTH, layout.height, layout.radius)
    this.root.add(bg)

    const tile = scene.add.graphics()
    tile.fillStyle(PALETTE.bg, 0.55)
    tile.fillRoundedRect(
      layout.iconX - layout.iconSize / 2,
      layout.iconY - layout.iconSize / 2,
      layout.iconSize,
      layout.iconSize,
      11,
    )
    tile.lineStyle(1, this.color, 0.3)
    tile.strokeRoundedRect(
      layout.iconX - layout.iconSize / 2,
      layout.iconY - layout.iconSize / 2,
      layout.iconSize,
      layout.iconSize,
      11,
    )
    this.root.add(tile)

    const iconPng = addConsumableIcon(
      scene,
      id,
      layout.iconX,
      layout.iconY,
      layout.iconSize,
    )
    if (iconPng) {
      this.root.add(iconPng)
    } else {
      const icon = scene.add.graphics()
      drawConsumableIcon(
        icon,
        id,
        layout.iconX,
        layout.iconY,
        this.color,
        layout.iconDrawSize,
      )
      this.root.add(icon)
    }

    this.root.add(
      scene.add
        .text(layout.textX, layout.nameY, def.name, {
          fontFamily: FONT_SANS,
          fontSize: layout.nameSize,
          color: CSS_PALETTE.ink,
          fontStyle: 'bold',
        })
        .setLetterSpacing(0.3),
    )

    this.root.add(
      scene.add.text(layout.textX, layout.descriptionY, def.description, {
        fontFamily: FONT_SANS,
        fontSize: layout.descriptionSize,
        color: CSS_PALETTE.inkDim,
        wordWrap: { width: layout.descriptionWrap },
        lineSpacing: 0,
      }),
    )

    this.root.add(
      scene.add.text(layout.textX, layout.priceY, `${def.price} COINS`, {
        fontFamily: FONT_MONO,
        fontSize: layout.priceSize,
        color: CSS_PALETTE.ball,
        fontStyle: 'bold',
      }),
    )

    this.ownedText = scene.add
      .text(layout.ownedX, layout.ownedY, 'OWNED 0', {
        fontFamily: FONT_MONO,
        fontSize: layout.ownedSize,
        color: CSS_PALETTE.inkDim,
      })
      .setOrigin(1, 0)
    this.root.add(this.ownedText)

    const halfGap = layout.buttonGap / 2
    this.buyButton = new ShopButton(scene, layout.buttonX, -halfGap, {
      label: 'BUY',
      width: layout.buttonWidth,
      height: layout.buttonHeight,
      variant: 'primary',
      touchWidth: layout.buttonTouchWidth,
      touchHeight: layout.buttonTouchHeight,
      touchOffsetY: -layout.buttonTouchOffset,
      fontSize: layout.buttonFontSize,
      onClick: () => handlers.onBuy(id),
    })
    this.root.add(this.buyButton.root)

    if (def.passive) {
      // Passivos não entram no loadout: selo AUTO no lugar do botão EQUIP.
      const badge = scene.add.graphics()
      const badgeW = layout.buttonWidth
      const badgeH = layout.buttonHeight
      badge.fillStyle(PALETTE.accent, 0.14)
      badge.fillRoundedRect(
        layout.buttonX - badgeW / 2,
        halfGap - badgeH / 2,
        badgeW,
        badgeH,
        8,
      )
      badge.lineStyle(1, PALETTE.accent, 0.5)
      badge.strokeRoundedRect(
        layout.buttonX - badgeW / 2,
        halfGap - badgeH / 2,
        badgeW,
        badgeH,
        8,
      )
      const autoText = scene.add
        .text(layout.buttonX, halfGap, 'AUTO', {
          fontFamily: FONT_SANS,
          fontSize: layout.buttonFontSize,
          color: CSS_PALETTE.accent,
          fontStyle: 'bold',
        })
        .setOrigin(0.5)
        .setLetterSpacing(1)
      this.root.add([badge, autoText])
    } else {
      this.equipButton = new ShopButton(scene, layout.buttonX, halfGap, {
        label: 'EQUIP',
        width: layout.buttonWidth,
        height: layout.buttonHeight,
        variant: 'secondary',
        touchWidth: layout.buttonTouchWidth,
        touchHeight: layout.buttonTouchHeight,
        touchOffsetY: layout.buttonTouchOffset,
        fontSize: layout.buttonFontSize,
        onClick: () => handlers.onEquip(id),
      })
      this.root.add(this.equipButton.root)
    }
  }

  /** Atualiza posse, preço e estados dos botões a partir do save atual. */
  update(save: SaveV1): void {
    const owned = ownedCount(save, this.id)
    const equipped = isEquipped(save, this.id)

    this.ownedText
      .setText(`OWNED ${owned}`)
      .setAlpha(owned > 0 ? 0.95 : 0.7)

    this.buyButton.set('BUY', canBuy(save, this.id), 'primary')
    if (this.equipButton) {
      this.equipButton.set(
        equipped ? 'UNEQUIP' : 'EQUIP',
        equipped || canEquip(save, this.id),
        equipped ? 'active' : 'secondary',
      )
    }
  }

  /** Pulso curto no card, usado como feedback de compra/equipar. */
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
