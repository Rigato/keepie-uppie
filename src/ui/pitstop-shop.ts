import Phaser from 'phaser'
import {
  ACTIVATABLE_IDS,
  CONSUMABLES,
  CONSUMABLE_IDS,
  LOADOUT_SIZE,
  type ConsumableId,
} from '../core/consumables'
import { checkpointMultiplier, checkpointPrice } from '../core/checkpoint-shop'
import {
  buy,
  canBuy,
  canEquip,
  equippedIds,
  isEquipped,
  ownedCount,
  toggleEquip,
} from '../core/shop'
import { audio } from '../fx/audio'
import { FONT_MONO, FONT_SANS } from '../game/config'
import { CSS_PALETTE, PALETTE } from '../game/palette'
import { TUNING } from '../game/tuning'
import type { SaveV1 } from '../platform/storage'
import {
  CONSUMABLE_COLORS,
  addConsumableIcon,
  drawConsumableIcon,
} from './consumable-icons'

/** Layout fixo do overlay em coordenadas de mundo (540×1080). */
const W = TUNING.world.width
const H = TUNING.world.height
const MARGIN_X = 22
const GAP_X = 12
const CARD_W = (W - MARGIN_X * 2 - GAP_X) / 2
const ROW_GAP = 10
const TITLE_Y = 54
const BALANCE_Y = 102
const DIVIDER_Y = 128
const PASSIVE_HEADER_Y = 152
const PASSIVE_TOP = 168
const PASSIVE_H = 128
const ACTIVE_HEADER_Y = 320
const ACTIVE_TOP = 336
const ACTIVE_H = 168
const CONTINUE_W = 400
const CONTINUE_H = 72
const CONTINUE_CENTER_Y = 954
const CARD_RADIUS = 14
const BUTTON_H = 34
const BUTTON_INSET = 12
const BUTTON_RADIUS = 10

export type PitStopActionKind =
  | 'buy_passive'
  | 'buy'
  | 'buy_equip'
  | 'equip'
  | 'swap'
  | 'stock'
  | 'ready'
  | 'disabled'

export interface PitStopCardSnapshot {
  id: ConsumableId
  state: string
  action: PitStopActionKind
  label: string
  price: number
  enabled: boolean
  x: number
  y: number
  width: number
  height: number
}

export interface PitStopShopSnapshot {
  milestone: number
  checkpointIndex: number
  multiplier: number
  coins: number
  title: string
  pricesLabel: string
  slotsLabel: string
  continueRect: { x: number; y: number; width: number; height: number }
  cards: PitStopCardSnapshot[]
  texts: string[]
}

export interface PitStopShopOptions {
  milestone: number
  checkpointIndex: number
  save: SaveV1
  onPersist: (save: SaveV1) => void
  onContinue: (save: SaveV1) => void
}

interface CardView {
  id: ConsumableId
  passive: boolean
  x: number
  y: number
  width: number
  height: number
  iconX: number
  iconY: number
  iconRadius: number
  gfx: Phaser.GameObjects.Graphics
  name: Phaser.GameObjects.Text
  state: Phaser.GameObjects.Text
  description?: Phaser.GameObjects.Text
  button: Phaser.GameObjects.Text
  zone: Phaser.GameObjects.Zone
}

interface CardResolution {
  state: string
  stateColor: string
  action: PitStopActionKind
  label: string
  enabled: boolean
  price: number
}

function formatMultiplier(value: number): string {
  if (!Number.isFinite(value)) return '1'
  return String(Number(value.toFixed(2)))
}

/**
 * Overlay do Pit-Stop Shop (W7 / B7.3): cobre a tela inteira com o fundo
 * escuro Golden Hour, mostra saldo, inflação da etapa, os 7 consumíveis com
 * ícone PNG (ou fallback procedural) e o botão CONTINUE.
 *
 * Toda a lógica de compra/equipar usa os helpers puros de `core/shop.ts`;
 * a view apenas persiste o novo save via callback e redesenha.
 */
export class PitStopShop {
  readonly continueRect = new Phaser.Geom.Rectangle(0, 0, 0, 0)
  private readonly scene: Phaser.Scene
  private readonly milestone: number
  private readonly checkpointIndex: number
  private readonly onPersist: (save: SaveV1) => void
  private readonly onContinue: (save: SaveV1) => void
  private readonly cards = new Map<ConsumableId, CardView>()
  private readonly allTexts: Phaser.GameObjects.Text[] = []
  private readonly titleText: Phaser.GameObjects.Text
  private readonly coinsText: Phaser.GameObjects.Text
  private readonly pricesText: Phaser.GameObjects.Text
  private readonly slotsText: Phaser.GameObjects.Text
  private save: SaveV1
  private cardStates: PitStopCardSnapshot[] = []
  private completed = false

  constructor(scene: Phaser.Scene, options: PitStopShopOptions) {
    this.scene = scene
    this.milestone = options.milestone
    this.checkpointIndex = options.checkpointIndex
    this.save = options.save
    this.onPersist = options.onPersist
    this.onContinue = options.onContinue

    this.buildBackdrop()

    const multiplier = checkpointMultiplier(this.checkpointIndex)
    this.titleText = this.addText(W / 2, TITLE_Y, `PIT STOP · ${this.milestone} m`, {
      fontFamily: FONT_SANS,
      fontSize: '34px',
      color: CSS_PALETTE.gold,
      fontStyle: 'bold',
    })
      .setOrigin(0.5)
      .setLetterSpacing(3)

    this.coinsText = this.addText(MARGIN_X, BALANCE_Y, '', {
      fontFamily: FONT_MONO,
      fontSize: '22px',
      color: CSS_PALETTE.gold,
      fontStyle: 'bold',
    }).setOrigin(0, 0.5)

    this.pricesText = this.addText(
      W - MARGIN_X,
      BALANCE_Y,
      `PRICES ×${formatMultiplier(multiplier)}`,
      {
        fontFamily: FONT_SANS,
        fontSize: '13px',
        color: CSS_PALETTE.amber,
        fontStyle: 'bold',
      },
    )
      .setOrigin(1, 0.5)
      .setLetterSpacing(1.5)

    const divider = scene.add.graphics()
    divider.lineStyle(1, PALETTE.cream, 0.16)
    divider.lineBetween(MARGIN_X, DIVIDER_Y, W - MARGIN_X, DIVIDER_Y)

    this.addText(MARGIN_X, PASSIVE_HEADER_Y, 'PASSIVES (AUTO)', {
      fontFamily: FONT_SANS,
      fontSize: '12px',
      color: CSS_PALETTE.cream,
      fontStyle: 'bold',
    })
      .setOrigin(0, 0.5)
      .setLetterSpacing(3)
      .setAlpha(0.72)

    this.addText(MARGIN_X, ACTIVE_HEADER_Y, 'ACTIVATABLES (3 SLOTS)', {
      fontFamily: FONT_SANS,
      fontSize: '12px',
      color: CSS_PALETTE.cream,
      fontStyle: 'bold',
    })
      .setOrigin(0, 0.5)
      .setLetterSpacing(3)
      .setAlpha(0.72)

    this.slotsText = this.addText(W - MARGIN_X, ACTIVE_HEADER_Y, '', {
      fontFamily: FONT_MONO,
      fontSize: '11px',
      color: CSS_PALETTE.gold,
      fontStyle: 'bold',
    }).setOrigin(1, 0.5)

    this.buildCards()
    this.buildContinue()

    this.render()
  }

  get currentSave(): SaveV1 {
    return this.save
  }

  /** Snapshot estável para smoke/verificação visual. */
  getSnapshot(): PitStopShopSnapshot {
    return {
      milestone: this.milestone,
      checkpointIndex: this.checkpointIndex,
      multiplier: checkpointMultiplier(this.checkpointIndex),
      coins: this.save.totalCoins,
      title: this.titleText.text,
      pricesLabel: this.pricesText.text,
      slotsLabel: this.slotsText.text,
      continueRect: {
        x: this.continueRect.x,
        y: this.continueRect.y,
        width: this.continueRect.width,
        height: this.continueRect.height,
      },
      cards: this.cardStates.map((card) => ({ ...card })),
      texts: this.allTexts.map((text) => text.text),
    }
  }

  private addText(
    x: number,
    y: number,
    text: string,
    style: Phaser.Types.GameObjects.Text.TextStyle,
  ): Phaser.GameObjects.Text {
    const object = this.scene.add.text(x, y, text, style)
    this.allTexts.push(object)
    return object
  }

  private buildBackdrop(): void {
    const scene = this.scene
    // Scrim 100% opaco: nenhum HUD da Play vaza atrás do Pit-Stop.
    scene.add.rectangle(W / 2, H / 2, W, H, PALETTE.skyDeep, 1)

    const decor = scene.add.graphics()
    decor.fillStyle(PALETTE.amber, 0.1)
    decor.fillCircle(W / 2, H + 140, 440)
    decor.fillStyle(PALETTE.gold, 0.05)
    decor.fillCircle(W - 30, 30, 210)
    decor.fillStyle(PALETTE.coral, 0.06)
    decor.fillCircle(20, H - 170, 170)
  }

  private buildCards(): void {
    const passives = CONSUMABLE_IDS.filter((id) => CONSUMABLES[id].passive)
    passives.forEach((id, index) => {
      const x = MARGIN_X + index * (CARD_W + GAP_X)
      this.createCard({
        id,
        passive: true,
        x,
        y: PASSIVE_TOP,
        width: CARD_W,
        height: PASSIVE_H,
      })
    })

    ACTIVATABLE_IDS.forEach((id, index) => {
      const col = index % 2
      const row = Math.floor(index / 2)
      const x = MARGIN_X + col * (CARD_W + GAP_X)
      const y = ACTIVE_TOP + row * (ACTIVE_H + ROW_GAP)
      this.createCard({
        id,
        passive: false,
        x,
        y,
        width: CARD_W,
        height: ACTIVE_H,
      })
    })
  }

  private createCard(config: {
    id: ConsumableId
    passive: boolean
    x: number
    y: number
    width: number
    height: number
  }): void {
    const { id, passive, x, y, width: cardW, height: cardH } = config
    const scene = this.scene
    const color = CONSUMABLE_COLORS[id]
    const gfx = scene.add.graphics()

    const iconSize = passive ? 44 : 52
    const iconX = x + (passive ? 38 : 42)
    const iconY = y + (passive ? 46 : 40)
    // Selo circular atrás do ícone dá contraste ao PNG/fallback; desenhado no
    // `render()` junto com o card (o Graphics é limpo a cada atualização).
    const iconRadius = iconSize / 2 + 5

    // PNG primeiro; fallback procedural só se a textura não existir.
    if (!addConsumableIcon(scene, id, iconX, iconY, iconSize)) {
      const iconGfx = scene.add.graphics()
      drawConsumableIcon(iconGfx, id, iconX, iconY, color, iconSize)
    }

    const name = scene.add.text(x + (passive ? 68 : 74), y + (passive ? 18 : 14), CONSUMABLES[id].name, {
      fontFamily: FONT_SANS,
      fontSize: '12px',
      color: CSS_PALETTE.cream,
      fontStyle: 'bold',
    })
    this.allTexts.push(name)

    const state = scene.add.text(x + (passive ? 68 : 74), y + (passive ? 37 : 33), '', {
      fontFamily: FONT_MONO,
      fontSize: '10px',
      color: CSS_PALETTE.amber,
      fontStyle: 'bold',
    })
    this.allTexts.push(state)

    let description: Phaser.GameObjects.Text | undefined
    if (!passive) {
      description = scene.add.text(x + 14, y + 70, CONSUMABLES[id].description, {
        fontFamily: FONT_SANS,
        fontSize: '9px',
        color: CSS_PALETTE.cream,
        wordWrap: { width: cardW - 28 },
        lineSpacing: 1,
      })
      description.setAlpha(0.62)
      this.allTexts.push(description)
    }

    const buttonY = y + cardH - BUTTON_INSET - BUTTON_H / 2
    const button = scene.add
      .text(x + cardW / 2, buttonY, '', {
        fontFamily: FONT_SANS,
        fontSize: '12px',
        color: CSS_PALETTE.inkNavy,
        fontStyle: 'bold',
      })
      .setOrigin(0.5)
      .setLetterSpacing(0.4)
    this.allTexts.push(button)

    const zone = scene.add
      .zone(x + cardW / 2, y + cardH / 2, cardW, cardH)
      .setInteractive({ useHandCursor: true })
    zone.on('pointerdown', () => this.handleCard(id))

    this.cards.set(id, {
      id,
      passive,
      x,
      y,
      width: cardW,
      height: cardH,
      iconX,
      iconY,
      iconRadius,
      gfx,
      name,
      state,
      description,
      button,
      zone,
    })
  }

  private buildContinue(): void {
    const scene = this.scene
    const left = W / 2 - CONTINUE_W / 2
    const top = CONTINUE_CENTER_Y - CONTINUE_H / 2

    const gfx = scene.add.graphics()
    gfx.fillStyle(PALETTE.amber, 0.55)
    gfx.fillRoundedRect(left, top + 5, CONTINUE_W, CONTINUE_H, 18)
    gfx.fillStyle(PALETTE.gold, 1)
    gfx.fillRoundedRect(left, top, CONTINUE_W, CONTINUE_H, 18)
    gfx.lineStyle(2, PALETTE.cream, 0.85)
    gfx.strokeRoundedRect(left, top, CONTINUE_W, CONTINUE_H, 18)

    this.addText(W / 2, CONTINUE_CENTER_Y, 'CONTINUE', {
      fontFamily: FONT_SANS,
      fontSize: '26px',
      color: CSS_PALETTE.inkNavy,
      fontStyle: 'bold',
    })
      .setOrigin(0.5)
      .setLetterSpacing(3)

    this.continueRect.setTo(left, top, CONTINUE_W, CONTINUE_H)

    const zone = scene.add
      .zone(W / 2, CONTINUE_CENTER_Y, CONTINUE_W, CONTINUE_H)
      .setInteractive({ useHandCursor: true })
    zone.on('pointerdown', () => {
      if (this.completed) return
      this.completed = true
      audio.play('ui')
      this.onContinue(this.save)
    })
  }

  private resolveCard(card: CardView): CardResolution {
    const save = this.save
    const id = card.id
    const price = checkpointPrice(CONSUMABLES[id].price, this.checkpointIndex)
    const owned = ownedCount(save, id)
    const affordable = canBuy(save, id, price)

    if (card.passive) {
      const active = owned > 0
      const state =
        id === 'net' ? (active ? 'ACTIVE' : 'EMPTY') : active ? 'ACTIVE NEXT STAGE' : 'INACTIVE'
      const stateColor = active ? CSS_PALETTE.gold : CSS_PALETTE.amber
      if (!affordable) {
        return {
          state,
          stateColor,
          action: 'disabled',
          label: `NEED ${price}`,
          enabled: false,
          price,
        }
      }
      const label = active
        ? id === 'coin_doubler'
          ? `RENEW · ${price}`
          : `BUY +1 · ${price}`
        : `BUY · ${price}`
      return { state, stateColor, action: 'buy_passive', label, enabled: true, price }
    }

    const equipped = isEquipped(save, id) && owned > 0
    const equippedCount = equippedIds(save).length
    const hasRoom = equippedCount < LOADOUT_SIZE

    if (equipped) {
      if (affordable) {
        return {
          state: 'READY',
          stateColor: CSS_PALETTE.gold,
          action: 'stock',
          label: `STOCK +1 · ${price}`,
          enabled: true,
          price,
        }
      }
      return {
        state: 'READY',
        stateColor: CSS_PALETTE.gold,
        action: 'ready',
        label: 'READY',
        enabled: false,
        price,
      }
    }

    const state = 'USED — REFILL'
    if (owned > 0) {
      return hasRoom
        ? {
            state,
            stateColor: CSS_PALETTE.amber,
            action: 'equip',
            label: 'EQUIP',
            enabled: true,
            price,
          }
        : {
            state,
            stateColor: CSS_PALETTE.amber,
            action: 'swap',
            label: 'SWAP IN',
            enabled: true,
            price,
          }
    }

    if (!affordable) {
      return {
        state,
        stateColor: CSS_PALETTE.amber,
        action: 'disabled',
        label: `NEED ${price}`,
        enabled: false,
        price,
      }
    }
    if (hasRoom) {
      return {
        state,
        stateColor: CSS_PALETTE.amber,
        action: 'buy_equip',
        label: `BUY & EQUIP · ${price}`,
        enabled: true,
        price,
      }
    }
    return {
      state,
      stateColor: CSS_PALETTE.amber,
      action: 'buy',
      label: `BUY · ${price}`,
      enabled: true,
      price,
    }
  }

  private handleCard(id: ConsumableId): void {
    if (this.completed) return
    const card = this.cards.get(id)
    if (!card) return
    const resolution = this.resolveCard(card)
    if (!resolution.enabled) {
      audio.play('ui', { pitch: 0.6, volume: 0.4 })
      return
    }

    let next = this.save
    switch (resolution.action) {
      case 'buy_passive':
      case 'buy':
      case 'stock':
        next = buy(this.save, id, resolution.price)
        break
      case 'buy_equip': {
        const bought = buy(this.save, id, resolution.price)
        if (bought !== this.save) {
          next = canEquip(bought, id) ? toggleEquip(bought, id) : bought
        }
        break
      }
      case 'equip':
        next = toggleEquip(this.save, id)
        break
      case 'swap': {
        const equipped = equippedIds(this.save).filter((eid) => eid !== id)
        const outgoing = equipped[equipped.length - 1]
        if (outgoing) {
          const freed = toggleEquip(this.save, outgoing)
          next = toggleEquip(freed, id)
        }
        break
      }
      default:
        break
    }

    if (next === this.save) {
      audio.play('ui', { pitch: 0.6, volume: 0.4 })
      return
    }

    this.save = next
    this.onPersist(next)
    audio.play('coin', { pitch: 1.05 })
    this.render()
  }

  private render(): void {
    this.coinsText.setText(`COINS ${this.save.totalCoins}`)
    this.slotsText.setText(`EQUIPPED ${equippedIds(this.save).length}/${LOADOUT_SIZE}`)

    const states: PitStopCardSnapshot[] = []

    for (const id of CONSUMABLE_IDS) {
      const card = this.cards.get(id)
      if (!card) continue
      const resolved = this.resolveCard(card)
      const color = CONSUMABLE_COLORS[id]

      card.state.setText(resolved.state).setColor(resolved.stateColor)
      card.button.setText(resolved.label)
      card.button.setAlpha(resolved.enabled ? 1 : 0.5)

      const g = card.gfx
      g.clear()
      g.fillStyle(PALETTE.inkNavy, 0.94)
      g.fillRoundedRect(card.x, card.y, card.width, card.height, CARD_RADIUS)
      g.lineStyle(1.5, color, 0.55)
      g.strokeRoundedRect(card.x, card.y, card.width, card.height, CARD_RADIUS)

      g.fillStyle(color, 0.15)
      g.fillCircle(card.iconX, card.iconY, card.iconRadius)
      g.lineStyle(1.5, color, 0.5)
      g.strokeCircle(card.iconX, card.iconY, card.iconRadius)

      const bx = card.x + BUTTON_INSET
      const bw = card.width - BUTTON_INSET * 2
      const by = card.y + card.height - BUTTON_INSET - BUTTON_H
      const buyTone =
        resolved.action === 'buy' ||
        resolved.action === 'buy_passive' ||
        resolved.action === 'buy_equip' ||
        resolved.action === 'stock'
      if (!resolved.enabled) {
        g.fillStyle(PALETTE.skyDeep, 0.75)
        g.fillRoundedRect(bx, by, bw, BUTTON_H, BUTTON_RADIUS)
        g.lineStyle(1, PALETTE.cream, 0.2)
        g.strokeRoundedRect(bx, by, bw, BUTTON_H, BUTTON_RADIUS)
      } else if (buyTone) {
        g.fillStyle(PALETTE.gold, 1)
        g.fillRoundedRect(bx, by, bw, BUTTON_H, BUTTON_RADIUS)
        g.lineStyle(1.5, PALETTE.cream, 0.6)
        g.strokeRoundedRect(bx, by, bw, BUTTON_H, BUTTON_RADIUS)
      } else {
        g.fillStyle(PALETTE.teal, 1)
        g.fillRoundedRect(bx, by, bw, BUTTON_H, BUTTON_RADIUS)
        g.lineStyle(1.5, PALETTE.cream, 0.55)
        g.strokeRoundedRect(bx, by, bw, BUTTON_H, BUTTON_RADIUS)
      }

      card.button.setColor(
        !resolved.enabled
          ? CSS_PALETTE.cream
          : buyTone
            ? CSS_PALETTE.inkNavy
            : CSS_PALETTE.cream,
      )

      states.push({
        id,
        state: resolved.state,
        action: resolved.action,
        label: resolved.label,
        price: resolved.price,
        enabled: resolved.enabled,
        x: card.x,
        y: card.y,
        width: card.width,
        height: card.height,
      })
    }

    this.cardStates = states
  }
}
