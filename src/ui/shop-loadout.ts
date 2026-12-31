import Phaser from 'phaser'
import { CONSUMABLES, LOADOUT_SIZE, type ConsumableId } from '../core/consumables'
import { FONT_MONO, FONT_SANS } from '../game/config'
import { CSS_PALETTE, PALETTE } from '../game/palette'
import { CONSUMABLE_COLORS } from './consumable-icons'

interface LoadoutLayout {
  slotWidth: number
  slotHeight: number
  slotGap: number
  slotTopOffset: number
  slotRadius: number
  headingSize: string
  headingSpacing: number
  nameSize: string
  emptySize: string
  dotRadius: number
  dotOffset: number
  textOffset: number
}

const STANDARD_LAYOUT: LoadoutLayout = {
  slotWidth: 140,
  slotHeight: 72,
  slotGap: 20,
  slotTopOffset: 74,
  slotRadius: 12,
  headingSize: '15px',
  headingSpacing: 2,
  nameSize: '13px',
  emptySize: '12px',
  dotRadius: 6,
  dotOffset: 20,
  textOffset: 34,
}

/** Versão compacta: 3 slots em uma linha de 50 px (cabe acima do BACK). */
const COMPACT_LAYOUT: LoadoutLayout = {
  slotWidth: 146,
  slotHeight: 50,
  slotGap: 10,
  slotTopOffset: 22,
  slotRadius: 10,
  headingSize: '13px',
  headingSpacing: 1.5,
  nameSize: '11px',
  emptySize: '10px',
  dotRadius: 5,
  dotOffset: 14,
  textOffset: 25,
}

export interface LoadoutPanelOptions {
  compact?: boolean
}

/**
 * Painel do loadout pré-run: título "LOADOUT n/3" e três slots fixos.
 * Os slots mostram um ponto colorido + nome curto, ou "EMPTY". Recebe apenas
 * ativáveis equipados (`equippedIds`), nunca passivos.
 */
export class LoadoutPanel {
  private readonly scene: Phaser.Scene
  private readonly x: number
  private readonly y: number
  private readonly layout: LoadoutLayout
  private readonly heading: Phaser.GameObjects.Text
  private readonly gfx: Phaser.GameObjects.Graphics
  private readonly slots: Phaser.GameObjects.Container[]

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    options: LoadoutPanelOptions = {},
  ) {
    this.scene = scene
    this.x = x
    this.y = y
    this.layout = options.compact ? COMPACT_LAYOUT : STANDARD_LAYOUT

    this.heading = scene.add
      .text(x, y, `LOADOUT 0/${LOADOUT_SIZE}`, {
        fontFamily: FONT_SANS,
        fontSize: this.layout.headingSize,
        color: CSS_PALETTE.ink,
        fontStyle: 'bold',
      })
      .setLetterSpacing(this.layout.headingSpacing)

    this.gfx = scene.add.graphics()
    this.slots = Array.from({ length: LOADOUT_SIZE }, (_, index) =>
      scene.add.container(
        x + index * (this.layout.slotWidth + this.layout.slotGap) + this.layout.slotWidth / 2,
        y + this.layout.slotTopOffset + this.layout.slotHeight / 2,
      ),
    )
  }

  update(loadout: readonly ConsumableId[]): void {
    const visible = loadout.slice(0, LOADOUT_SIZE)
    const { slotWidth, slotHeight, slotGap, slotTopOffset, slotRadius } = this.layout
    this.heading.setText(`LOADOUT ${visible.length}/${LOADOUT_SIZE}`)

    this.gfx.clear()
    for (let index = 0; index < LOADOUT_SIZE; index += 1) {
      const id = visible[index]
      const slotX = this.x + index * (slotWidth + slotGap)
      const slotY = this.y + slotTopOffset
      const color = id ? CONSUMABLE_COLORS[id] : PALETTE.accent

      this.gfx.fillStyle(PALETTE.bgSoft, id ? 0.95 : 0.62)
      this.gfx.fillRoundedRect(slotX, slotY, slotWidth, slotHeight, slotRadius)
      this.gfx.lineStyle(1.5, color, id ? 0.55 : 0.16)
      this.gfx.strokeRoundedRect(slotX, slotY, slotWidth, slotHeight, slotRadius)

      const slot = this.slots[index]
      slot.removeAll(true)

      if (id) {
        const dot = this.scene.add.circle(
          -slotWidth / 2 + this.layout.dotOffset,
          0,
          this.layout.dotRadius,
          color,
        )
        dot.setStrokeStyle(1, PALETTE.ink, 0.18)
        slot.add(dot)
        slot.add(
          this.scene.add
            .text(-slotWidth / 2 + this.layout.textOffset, 0, CONSUMABLES[id].name, {
              fontFamily: FONT_SANS,
              fontSize: this.layout.nameSize,
              color: CSS_PALETTE.ink,
              fontStyle: 'bold',
            })
            .setOrigin(0, 0.5),
        )
      } else {
        slot.add(
          this.scene.add
            .text(0, 0, 'EMPTY', {
              fontFamily: FONT_MONO,
              fontSize: this.layout.emptySize,
              color: CSS_PALETTE.inkDim,
            })
            .setOrigin(0.5)
            .setAlpha(0.5),
        )
      }
    }
  }
}
