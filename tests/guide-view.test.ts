import { describe, expect, it } from 'vitest'
import {
  CONSUMABLES,
  CONSUMABLE_IDS,
  consumableIconTextureKey,
  isPassive,
} from '../src/core/consumables'
import { COMBO_CATALOG } from '../src/core/powerup-combos'
import { SPRITES, spriteTextureKey, type SpriteId } from '../src/core/sprites'
import { TUNING } from '../src/game/tuning'
import {
  GUIDE_BOOST_ITEMS,
  GUIDE_COMBO_ITEMS,
  GUIDE_LAYOUT,
  GUIDE_POWERUP_ITEMS,
  GUIDE_TABS,
  buildGuideItemRects,
  formatGuideDuration,
  guideBackRect,
  guideBoostRowRect,
  guideComboRowRect,
  guideContentRect,
  guideModeCardRect,
  guidePowerupRowRect,
  guideTabRect,
  guideTabRects,
  isGuideTab,
  type GuideRect,
} from '../src/ui/guide-view'

const WORLD_WIDTH = 540
const WORLD_HEIGHT = 1080

function insideWorld(rect: GuideRect): boolean {
  return (
    rect.x >= 0 &&
    rect.y >= 0 &&
    rect.width > 0 &&
    rect.height > 0 &&
    rect.x + rect.width <= WORLD_WIDTH &&
    rect.y + rect.height <= WORLD_HEIGHT
  )
}

function overlaps(a: GuideRect, b: GuideRect): boolean {
  return (
    a.x < b.x + b.width &&
    b.x < a.x + a.width &&
    a.y < b.y + b.height &&
    b.y < a.y + a.height
  )
}

describe('GUIDE: layout puro (540×1080)', () => {
  it('tem as 4 abas na ordem MODES · BOOSTS · POWERUPS · COMBOS', () => {
    expect([...GUIDE_TABS]).toEqual(['MODES', 'BOOSTS', 'POWERUPS', 'COMBOS'])
    expect(isGuideTab('MODES')).toBe(true)
    expect(isGuideTab('COMBOS')).toBe(true)
    expect(isGuideTab('modes')).toBe(false)
    expect(isGuideTab('OTHER')).toBe(false)
    expect(isGuideTab(null)).toBe(false)
  })

  it('alinha as 4 abas no grid de 344 u, sem sobreposição', () => {
    const rects = guideTabRects()
    const list = GUIDE_TABS.map((tab) => rects[tab])
    for (const rect of list) {
      expect(insideWorld(rect)).toBe(true)
      expect(rect.width).toBe(80)
      expect(rect.height).toBe(40)
    }
    expect(list[0].x).toBe(98)
    expect(list[3].x + list[3].width).toBe(442)
    for (let i = 0; i < list.length; i += 1) {
      for (let j = i + 1; j < list.length; j += 1) {
        expect(overlaps(list[i], list[j])).toBe(false)
      }
    }
    expect(guideTabRect(0)).toEqual(guideTabRect(-5))
    expect(guideTabRect(99)).toEqual(guideTabRect(3))
  })

  it('mantém conteúdo e BACK dentro da tela e sem sobreposição', () => {
    const tabs = GUIDE_TABS.map((tab) => guideTabRects()[tab])
    const content = guideContentRect()
    const back = guideBackRect()
    expect(insideWorld(content)).toBe(true)
    expect(insideWorld(back)).toBe(true)
    expect(content.y).toBeGreaterThanOrEqual(tabs[0].y + tabs[0].height)
    expect(content.y + content.height).toBeLessThanOrEqual(back.y)
    expect(back.x).toBe(170)
    expect(back.y).toBe(972)
    expect(back.width).toBe(200)
    expect(back.height).toBe(54)
    expect(GUIDE_LAYOUT.modeCards[0].x).toBe(98)
    expect(GUIDE_LAYOUT.modeCards[1].x).toBe(98)
    expect(GUIDE_LAYOUT.modeCards[0].width).toBe(344)
    expect(GUIDE_LAYOUT.modeCards[1].width).toBe(344)
  })

  it('empilha os cards de MODES sem sobreposição', () => {
    const normal = guideModeCardRect(0)
    const daily = guideModeCardRect(1)
    expect(insideWorld(normal)).toBe(true)
    expect(insideWorld(daily)).toBe(true)
    expect(overlaps(normal, daily)).toBe(false)
    expect(normal.y + normal.height).toBeLessThanOrEqual(daily.y)
    expect(daily.y + daily.height).toBeLessThanOrEqual(guideContentRect().y + guideContentRect().height)
  })
})

describe('GUIDE: aba BOOSTS', () => {
  it('lista os 7 consumíveis com tag, preço e descrição do catálogo', () => {
    expect(GUIDE_BOOST_ITEMS).toHaveLength(7)
    expect(GUIDE_BOOST_ITEMS.map((item) => item.id)).toEqual([...CONSUMABLE_IDS])
    for (const item of GUIDE_BOOST_ITEMS) {
      const def = CONSUMABLES[item.id]
      expect(item.name).toBe(def.name)
      expect(item.description).toBe(def.description)
      expect(item.price).toBe(def.price)
      expect(item.tag).toBe(isPassive(item.id) ? 'PASSIVE' : 'ACTIVE')
      expect(item.name.length).toBeGreaterThan(0)
      expect(item.description.length).toBeGreaterThan(0)
      expect(Number.isFinite(item.color)).toBe(true)
    }
    const passiveIds = GUIDE_BOOST_ITEMS.filter((item) => item.tag === 'PASSIVE').map((item) => item.id)
    expect(passiveIds).toEqual(['net', 'coin_doubler'])
  })

  it('posiciona as 7 linhas dentro do conteúdo, sem sobreposição', () => {
    const content = guideContentRect()
    const items = buildGuideItemRects('BOOSTS')
    expect(items).toHaveLength(7)
    for (let i = 0; i < items.length; i += 1) {
      const item = items[i]
      expect(item.kind).toBe('boost')
      expect(item.rect).toEqual(guideBoostRowRect(i))
      expect(insideWorld(item.rect)).toBe(true)
      expect(item.rect.x).toBe(98)
      expect(item.rect.width).toBe(344)
      expect(item.rect.y).toBeGreaterThanOrEqual(content.y)
      expect(item.rect.y + item.rect.height).toBeLessThanOrEqual(content.y + content.height)
      expect(item.icons).toEqual([consumableIconTextureKey(GUIDE_BOOST_ITEMS[i].id)])
      if (i > 0) expect(overlaps(items[i - 1].rect, item.rect)).toBe(false)
    }
  })
})

describe('GUIDE: aba POWERUPS', () => {
  const expectedDuration: Record<string, number> = {
    magnet: TUNING.powerup.magnetDurationMs,
    aimed: TUNING.powerup.aimWindowMs,
    bounceFloor: TUNING.powerup.bounceFloorDurationMs,
    sweet: TUNING.powerup.sweetDurationMs,
    feather: TUNING.powerup.featherDurationMs,
    coinTrail: TUNING.powerup.coinTrailDurationMs,
    wreckingBall: TUNING.powerup.wreckingBallDurationMs,
    adrenaline: TUNING.powerup.adrenalineDurationMs,
    giantBall: TUNING.powerup.giantBallDurationMs,
  }

  it('lista os 9 pickups com sprite PNG e duração real de TUNING.powerup', () => {
    expect(GUIDE_POWERUP_ITEMS).toHaveLength(9)
    for (const item of GUIDE_POWERUP_ITEMS) {
      expect(expectedDuration[item.id]).toBe(item.durationMs)
      expect(item.sprite.startsWith('pickup_')).toBe(true)
      expect(SPRITES[item.sprite as SpriteId]).toBeDefined()
      expect(item.name.length).toBeGreaterThan(0)
      expect(item.effect.length).toBeGreaterThan(0)
    }
    const byId = Object.fromEntries(
      GUIDE_POWERUP_ITEMS.map((item) => [item.id, item] as const),
    )
    expect(byId.magnet.durationMs).toBe(15000)
    expect(byId.aimed.durationMs).toBe(3000)
    expect(byId.bounceFloor.durationMs).toBe(8000)
    expect(byId.sweet.durationMs).toBe(10000)
    expect(byId.feather.durationMs).toBe(5000)
    expect(byId.coinTrail.durationMs).toBe(4000)
    expect(byId.wreckingBall.durationMs).toBe(7000)
    expect(byId.adrenaline.durationMs).toBe(9000)
    expect(byId.giantBall.durationMs).toBe(8000)
  })

  it('formata durações em segundos', () => {
    expect(formatGuideDuration(15000)).toBe('15s')
    expect(formatGuideDuration(3000)).toBe('3s')
    expect(formatGuideDuration(5000)).toBe('5s')
    expect(formatGuideDuration(0)).toBe('—')
    expect(formatGuideDuration(Number.NaN)).toBe('—')
  })

  it('posiciona as 9 linhas dentro do conteúdo, sem sobreposição', () => {
    const content = guideContentRect()
    const items = buildGuideItemRects('POWERUPS')
    expect(items).toHaveLength(9)
    for (let i = 0; i < items.length; i += 1) {
      const item = items[i]
      expect(item.kind).toBe('powerup')
      expect(item.rect).toEqual(guidePowerupRowRect(i))
      expect(insideWorld(item.rect)).toBe(true)
      expect(item.rect.y + item.rect.height).toBeLessThanOrEqual(content.y + content.height)
      expect(item.icons?.[0]).toBe(spriteTextureKey(GUIDE_POWERUP_ITEMS[i].sprite))
      expect(item.durationMs).toBe(GUIDE_POWERUP_ITEMS[i].durationMs)
      if (i > 0) expect(overlaps(items[i - 1].rect, item.rect)).toBe(false)
    }
  })
})

describe('GUIDE: aba COMBOS', () => {
  it('lista as 8 receitas do COMBO_CATALOG com ícones de powerup e durações', () => {
    expect(GUIDE_COMBO_ITEMS).toHaveLength(8)
    expect(GUIDE_COMBO_ITEMS.map((item) => item.id)).toEqual(COMBO_CATALOG.map((combo) => combo.id))
    const effects = new Set<string>()
    GUIDE_COMBO_ITEMS.forEach((item, index) => {
      const def = COMBO_CATALOG[index]
      expect(item.name).toBe(def.name)
      expect([...item.pair]).toEqual([...def.pair])
      expect(item.durationMs).toBe(def.durationMs)
      expect(item.effect.length).toBeGreaterThan(0)
      effects.add(item.effect)
      expect(SPRITES[item.icons[0]]).toBeDefined()
      expect(SPRITES[item.icons[1]]).toBeDefined()
      expect(item.icons[0].startsWith('pickup_')).toBe(true)
      expect(item.icons[1].startsWith('pickup_')).toBe(true)
    })
    expect(effects.size).toBe(8)
    const durationById = Object.fromEntries(
      GUIDE_COMBO_ITEMS.map((item) => [item.id, item.durationMs] as const),
    )
    expect(durationById.guidedMissile).toBe(5000)
    expect(durationById.goldenVacuum).toBe(8000)
  })

  it('marca o selo ✓ apenas nos combos descobertos do save', () => {
    const discovered = ['goldenVacuum', 'titanSmash'] as const
    const items = buildGuideItemRects('COMBOS', discovered)
    expect(items).toHaveLength(8)
    const byId = Object.fromEntries(items.map((item) => [item.id, item] as const))
    expect(byId.goldenVacuum.discovered).toBe(true)
    expect(byId.titanSmash.discovered).toBe(true)
    expect(byId.midasRocket.discovered).toBe(false)
    expect(byId.guidedMissile.discovered).toBe(false)
    expect(byId.goldenVacuum.icons).toEqual([
      spriteTextureKey('pickup_magnet'),
      spriteTextureKey('pickup_coin_trail'),
    ])
    const none = buildGuideItemRects('COMBOS', [])
    expect(none.every((item) => item.discovered === false)).toBe(true)
  })

  it('posiciona as 8 linhas dentro do conteúdo, sem sobreposição', () => {
    const content = guideContentRect()
    const items = buildGuideItemRects('COMBOS')
    for (let i = 0; i < items.length; i += 1) {
      const item = items[i]
      expect(item.kind).toBe('combo')
      expect(item.rect).toEqual(guideComboRowRect(i))
      expect(insideWorld(item.rect)).toBe(true)
      expect(item.rect.y + item.rect.height).toBeLessThanOrEqual(content.y + content.height)
      if (i > 0) expect(overlaps(items[i - 1].rect, item.rect)).toBe(false)
    }
  })
})
