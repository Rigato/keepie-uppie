import type Phaser from 'phaser'
import { CHAPTERS } from '../core/chapters'
import {
  CONSUMABLES,
  CONSUMABLE_IDS,
  consumableIconTextureKey,
  isPassive,
  type ConsumableId,
} from '../core/consumables'
import { DAILY_COIN_MULTIPLIER, type DailyInfo } from '../core/daily'
import {
  COMBO_CATALOG,
  type ComboId,
  type ComboPowerupId,
} from '../core/powerup-combos'
import { spriteTextureKey, type SpriteId } from '../core/sprites'
import { CSS_PALETTE, PALETTE } from '../game/palette'
import { TUNING } from '../game/tuning'
import {
  CONSUMABLE_COLORS,
  addConsumableIcon,
  drawConsumableIcon,
} from './consumable-icons'

/**
 * Overlay GUIDE (W9.3 / B9.3.5): layout e desenho da UI em coordenadas de
 * mundo 540×1080. Este módulo não referencia `Phaser` em runtime (apenas
 * tipos), então as constantes, os dados e o layout puro também são testáveis
 * em Node (`tests/guide-view.test.ts`).
 */

// Mesmas famílias de `src/game/config.ts`; repetidas aqui para manter este
// módulo importável sem carregar Phaser em runtime nos testes unitários.
const FONT_SANS =
  'ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif'
const FONT_MONO = 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace'

export type GuideTab = 'MODES' | 'BOOSTS' | 'POWERUPS' | 'COMBOS'
export type GuideOrigin = 'title' | 'pause'

export const GUIDE_TABS: readonly GuideTab[] = Object.freeze([
  'MODES',
  'BOOSTS',
  'POWERUPS',
  'COMBOS',
])

/** Retângulo em coordenadas de mundo, com `x`/`y` no canto superior esquerdo. */
export interface GuideRect {
  readonly x: number
  readonly y: number
  readonly width: number
  readonly height: number
}

const GRID_LEFT = 98
const GRID_WIDTH = 344
const TABS_Y = 126
const TAB_WIDTH = 80
const TAB_HEIGHT = 40
const TAB_GAP = 8
const CONTENT_TOP = 170
const CONTENT_BOTTOM = 952
const BOOST_ROW_HEIGHT = 98
const BOOST_ROW_GAP = 8
const POWERUP_ROW_HEIGHT = 78
const POWERUP_ROW_GAP = 5
const COMBO_ROW_HEIGHT = 86
const COMBO_ROW_GAP = 6
const BACK_RECT: GuideRect = { x: 170, y: 972, width: 200, height: 54 }

/** Constantes de layout do GUIDE em coordenadas de mundo (540×1080). */
export const GUIDE_LAYOUT = {
  width: 540,
  height: 1080,
  gridLeft: GRID_LEFT,
  gridWidth: GRID_WIDTH,
  titleY: 60,
  tabsY: TABS_Y,
  tabWidth: TAB_WIDTH,
  tabHeight: TAB_HEIGHT,
  tabGap: TAB_GAP,
  ruleY: 154,
  contentTop: CONTENT_TOP,
  contentBottom: CONTENT_BOTTOM,
  boostRowHeight: BOOST_ROW_HEIGHT,
  boostRowGap: BOOST_ROW_GAP,
  powerupRowHeight: POWERUP_ROW_HEIGHT,
  powerupRowGap: POWERUP_ROW_GAP,
  comboRowHeight: COMBO_ROW_HEIGHT,
  comboRowGap: COMBO_ROW_GAP,
  back: BACK_RECT,
  modeCards: [
    { x: GRID_LEFT, y: CONTENT_TOP, width: GRID_WIDTH, height: 284 },
    { x: GRID_LEFT, y: CONTENT_TOP + 296, width: GRID_WIDTH, height: 326 },
  ] as const,
} as const

function clampIndex(index: number, max: number): number {
  if (!Number.isFinite(index)) return 0
  return Math.min(max, Math.max(0, Math.floor(index)))
}

export function isGuideTab(value: unknown): value is GuideTab {
  return typeof value === 'string' && (GUIDE_TABS as readonly string[]).includes(value)
}

/** Rect de uma aba (índice 0..3 na ordem `GUIDE_TABS`), em mundo 540×1080. */
export function guideTabRect(index: number): GuideRect {
  const i = clampIndex(index, GUIDE_TABS.length - 1)
  return {
    x: GRID_LEFT + i * (TAB_WIDTH + TAB_GAP),
    y: TABS_Y - TAB_HEIGHT / 2,
    width: TAB_WIDTH,
    height: TAB_HEIGHT,
  }
}

/** Rect das 4 abas por nome. */
export function guideTabRects(): Record<GuideTab, GuideRect> {
  const out = {} as Record<GuideTab, GuideRect>
  GUIDE_TABS.forEach((tab, index) => {
    out[tab] = guideTabRect(index)
  })
  return out
}

/** Área de conteúdo das abas (abaixo do cabeçalho e acima do BACK). */
export function guideContentRect(): GuideRect {
  return {
    x: GRID_LEFT,
    y: CONTENT_TOP,
    width: GRID_WIDTH,
    height: CONTENT_BOTTOM - CONTENT_TOP,
  }
}

/** Rect do botão BACK. */
export function guideBackRect(): GuideRect {
  return { ...BACK_RECT }
}

export function guideBoostRowRect(index: number): GuideRect {
  const i = clampIndex(index, Math.max(0, CONSUMABLE_IDS.length - 1))
  return {
    x: GRID_LEFT,
    y: CONTENT_TOP + i * (BOOST_ROW_HEIGHT + BOOST_ROW_GAP),
    width: GRID_WIDTH,
    height: BOOST_ROW_HEIGHT,
  }
}

export function guidePowerupRowRect(index: number): GuideRect {
  const i = clampIndex(index, 8)
  return {
    x: GRID_LEFT,
    y: CONTENT_TOP + i * (POWERUP_ROW_HEIGHT + POWERUP_ROW_GAP),
    width: GRID_WIDTH,
    height: POWERUP_ROW_HEIGHT,
  }
}

export function guideComboRowRect(index: number): GuideRect {
  const i = clampIndex(index, 7)
  return {
    x: GRID_LEFT,
    y: CONTENT_TOP + i * (COMBO_ROW_HEIGHT + COMBO_ROW_GAP),
    width: GRID_WIDTH,
    height: COMBO_ROW_HEIGHT,
  }
}

/** Card do modo (`index` 0 = NORMAL RUN, 1 = DAILY CHALLENGE). */
export function guideModeCardRect(index: number): GuideRect {
  return { ...GUIDE_LAYOUT.modeCards[index === 1 ? 1 : 0] }
}

/** Duração formatada em segundos inteiros (`15000` → `15s`). */
export function formatGuideDuration(durationMs: number): string {
  if (!Number.isFinite(durationMs) || durationMs <= 0) return '—'
  const seconds = durationMs / 1000
  return Number.isInteger(seconds) ? `${seconds}s` : `${seconds.toFixed(1)}s`
}

// ---------------------------------------------------------------------------
// Dados das abas (100% inglês; derivados dos catálogos de jogo)
// ---------------------------------------------------------------------------

export interface GuideBoostItem {
  readonly id: ConsumableId
  readonly name: string
  readonly description: string
  readonly price: number
  readonly tag: 'PASSIVE' | 'ACTIVE'
  readonly color: number
}

/** Os 7 consumíveis da loja, na ordem de `CONSUMABLE_IDS`. */
export const GUIDE_BOOST_ITEMS: readonly GuideBoostItem[] = Object.freeze(
  CONSUMABLE_IDS.map((id): GuideBoostItem => {
    const def = CONSUMABLES[id]
    return Object.freeze({
      id,
      name: def.name,
      description: def.description,
      price: def.price,
      tag: isPassive(id) ? 'PASSIVE' : 'ACTIVE',
      color: CONSUMABLE_COLORS[id],
    })
  }),
)

export type GuidePowerupId = ComboPowerupId

export interface GuidePowerupItem {
  readonly id: GuidePowerupId
  readonly name: string
  readonly effect: string
  readonly durationMs: number
  readonly sprite: SpriteId
  readonly color: number
}

const POWERUP = TUNING.powerup

/** Os 9 pickups do mundo com duração real de `TUNING.powerup`. */
export const GUIDE_POWERUP_ITEMS: readonly GuidePowerupItem[] = Object.freeze([
  Object.freeze({
    id: 'magnet',
    name: 'MAGNET',
    effect: 'Pulls nearby coins to the ball.',
    durationMs: POWERUP.magnetDurationMs,
    sprite: 'pickup_magnet',
    color: PALETTE.magnet,
  }),
  Object.freeze({
    id: 'aimed',
    name: 'AIMED SHOT',
    effect: 'Arms a tap-and-drag aimed shot.',
    durationMs: POWERUP.aimWindowMs,
    sprite: 'pickup_aimed',
    color: PALETTE.aimed,
  }),
  Object.freeze({
    id: 'bounceFloor',
    name: 'BOUNCE FLOOR',
    effect: 'Next obstacle hit bounces you up safely.',
    durationMs: POWERUP.bounceFloorDurationMs,
    sprite: 'pickup_bounce_floor',
    color: PALETTE.bounceFloor,
  }),
  Object.freeze({
    id: 'sweet',
    name: 'SWEET SPOT',
    effect: 'Bigger perfect window with bonus kick power.',
    durationMs: POWERUP.sweetDurationMs,
    sprite: 'pickup_sweet',
    color: PALETTE.sweet,
  }),
  Object.freeze({
    id: 'feather',
    name: 'FEATHER',
    effect: 'Slows your fall for easier reads.',
    durationMs: POWERUP.featherDurationMs,
    sprite: 'pickup_feather',
    color: PALETTE.feather,
  }),
  Object.freeze({
    id: 'coinTrail',
    name: 'COIN TRAIL',
    effect: 'Leaves extra coins ahead of the ball.',
    durationMs: POWERUP.coinTrailDurationMs,
    sprite: 'pickup_coin_trail',
    color: PALETTE.coinTrail,
  }),
  Object.freeze({
    id: 'wreckingBall',
    name: 'WRECKING BALL',
    effect: 'Smashes breakables and plows through hits.',
    durationMs: POWERUP.wreckingBallDurationMs,
    sprite: 'pickup_wrecking_ball',
    color: PALETTE.wreckingBall,
  }),
  Object.freeze({
    id: 'adrenaline',
    name: 'ADRENALINE',
    effect: 'No stamina drain; each kick adds +2 streak.',
    durationMs: POWERUP.adrenalineDurationMs,
    sprite: 'pickup_adrenaline',
    color: PALETTE.adrenaline,
  }),
  Object.freeze({
    id: 'giantBall',
    name: 'GIANT BALL',
    effect: 'Grows the ball for bigger kicks and saves.',
    durationMs: POWERUP.giantBallDurationMs,
    sprite: 'pickup_giant_ball',
    color: PALETTE.giantBall,
  }),
])

const POWERUP_BY_ID: ReadonlyMap<GuidePowerupId, GuidePowerupItem> = new Map(
  GUIDE_POWERUP_ITEMS.map((item) => [item.id, item]),
)

/** Item de powerup por id (usado também para montar as receitas de combo). */
export function getGuidePowerup(id: GuidePowerupId): GuidePowerupItem {
  const item = POWERUP_BY_ID.get(id)
  if (!item) throw new Error(`[GUIDE] powerup desconhecido: ${id}`)
  return item
}

const COMBO_EFFECTS: Readonly<Record<ComboId, string>> = Object.freeze({
  goldenVacuum: 'Coin Trail coins are worth ×2.',
  midasRocket: 'Aimed shots trail special coins.',
  bulletTime: 'Perfects: +150 power and +2 coins.',
  pinballJackpot: 'Bounce floors erupt in gold coins.',
  sniperShot: 'First breakable destroyed: +10 coins.',
  moonGravity: 'Lower gravity; 2300 u/s floor bounce.',
  guidedMissile: 'Steer the ball toward your pointer.',
  titanSmash: 'Giant wrecking ball; +3 coins per smash.',
})

export interface GuideComboItem {
  readonly id: ComboId
  readonly name: string
  readonly pair: readonly [GuidePowerupId, GuidePowerupId]
  readonly durationMs: number
  readonly effect: string
  readonly icons: readonly [SpriteId, SpriteId]
  readonly colors: readonly [number, number]
}

/** As 8 receitas visuais na ordem determinística de `COMBO_CATALOG`. */
export const GUIDE_COMBO_ITEMS: readonly GuideComboItem[] = Object.freeze(
  COMBO_CATALOG.map((def): GuideComboItem => {
    const a = getGuidePowerup(def.pair[0])
    const b = getGuidePowerup(def.pair[1])
    return Object.freeze({
      id: def.id,
      name: def.name,
      pair: def.pair,
      durationMs: def.durationMs,
      effect: COMBO_EFFECTS[def.id],
      icons: Object.freeze([a.sprite, b.sprite] as const),
      colors: Object.freeze([a.color, b.color] as const),
    })
  }),
)

// ---------------------------------------------------------------------------
// Layout público para o smoke (`getGuideLayout`)
// ---------------------------------------------------------------------------

export interface GuideItemRect {
  readonly id: string
  readonly kind: 'mode' | 'boost' | 'powerup' | 'combo'
  readonly rect: GuideRect
  /** Combo já descoberto (`save.discoveredCombos`) — só em COMBOS. */
  readonly discovered?: boolean
  /** Chaves de textura PNG usadas pelo item (ícones/medalhões). */
  readonly icons?: readonly string[]
  readonly durationMs?: number
}

export interface GuideLayoutSnapshot {
  readonly activeTab: GuideTab
  readonly origin: GuideOrigin
  readonly tabs: Record<GuideTab, GuideRect>
  readonly back: GuideRect
  readonly content: GuideRect
  readonly items: GuideItemRect[]
  /** Textos visíveis na aba ativa (inclui nomes, preços, durações e efeitos). */
  readonly texts: string[]
  readonly discoveredCombos: ComboId[]
}

/** Itens (com rect em mundo 540×1080) de uma aba, sem depender do Phaser. */
export function buildGuideItemRects(
  tab: GuideTab,
  discovered: readonly ComboId[] = [],
): GuideItemRect[] {
  if (tab === 'MODES') {
    return [
      { id: 'normal-run', kind: 'mode', rect: guideModeCardRect(0) },
      { id: 'daily-challenge', kind: 'mode', rect: guideModeCardRect(1) },
    ]
  }
  if (tab === 'BOOSTS') {
    return GUIDE_BOOST_ITEMS.map((item, index) => ({
      id: item.id,
      kind: 'boost',
      rect: guideBoostRowRect(index),
      icons: [consumableIconTextureKey(item.id)],
    }))
  }
  if (tab === 'POWERUPS') {
    return GUIDE_POWERUP_ITEMS.map((item, index) => ({
      id: item.id,
      kind: 'powerup',
      rect: guidePowerupRowRect(index),
      icons: [spriteTextureKey(item.sprite)],
      durationMs: item.durationMs,
    }))
  }
  return GUIDE_COMBO_ITEMS.map((item, index) => ({
    id: item.id,
    kind: 'combo',
    rect: guideComboRowRect(index),
    discovered: discovered.includes(item.id),
    icons: [spriteTextureKey(item.icons[0]), spriteTextureKey(item.icons[1])],
    durationMs: item.durationMs,
  }))
}

// ---------------------------------------------------------------------------
// Desenho (Phaser via tipos; sem runtime do Phaser neste módulo)
// ---------------------------------------------------------------------------

type TextStyle = Phaser.Types.GameObjects.Text.TextStyle

function addText(
  scene: Phaser.Scene,
  container: Phaser.GameObjects.Container,
  x: number,
  y: number,
  text: string,
  style: TextStyle,
  origin?: readonly [number, number],
): Phaser.GameObjects.Text {
  const label = scene.add.text(x, y, text, style)
  if (origin) label.setOrigin(origin[0], origin[1])
  container.add(label)
  return label
}

interface CardOptions {
  readonly fillAlpha?: number
  readonly strokeColor?: number
  readonly strokeAlpha?: number
  readonly strokeWidth?: number
  readonly accentColor?: number
}

function drawCard(
  scene: Phaser.Scene,
  container: Phaser.GameObjects.Container,
  rect: GuideRect,
  options: CardOptions = {},
): void {
  const g = scene.add.graphics()
  g.fillStyle(PALETTE.cream, options.fillAlpha ?? 0.6)
  g.fillRoundedRect(rect.x, rect.y, rect.width, rect.height, 12)
  g.lineStyle(
    options.strokeWidth ?? 1.5,
    options.strokeColor ?? PALETTE.accent,
    options.strokeAlpha ?? 0.32,
  )
  g.strokeRoundedRect(rect.x, rect.y, rect.width, rect.height, 12)
  if (options.accentColor !== undefined) {
    g.fillStyle(options.accentColor, 0.95)
    g.fillRoundedRect(rect.x + 10, rect.y + 14, 4, rect.height - 28, 2)
  }
  container.add(g)
}

function addGuideConsumableIcon(
  scene: Phaser.Scene,
  container: Phaser.GameObjects.Container,
  id: ConsumableId,
  color: number,
  x: number,
  y: number,
  size: number,
): void {
  const image = addConsumableIcon(scene, id, x, y, size)
  if (image) {
    container.add(image)
    return
  }
  const g = scene.add.graphics()
  drawConsumableIcon(g, id, x, y, color, size)
  container.add(g)
}

function addGuidePickupIcon(
  scene: Phaser.Scene,
  container: Phaser.GameObjects.Container,
  sprite: SpriteId,
  color: number,
  fallbackLabel: string,
  x: number,
  y: number,
  size: number,
): void {
  const key = spriteTextureKey(sprite)
  if (scene.textures.exists(key)) {
    const image = scene.add.image(x, y, key).setOrigin(0.5).setDisplaySize(size, size)
    container.add(image)
    return
  }
  const g = scene.add.graphics()
  g.fillStyle(color, 0.22)
  g.fillCircle(x, y, size * 0.46)
  g.lineStyle(2, color, 0.9)
  g.strokeCircle(x, y, size * 0.46)
  container.add(g)
  container.add(
    scene.add
      .text(x, y, fallbackLabel.charAt(0), {
        fontFamily: FONT_SANS,
        fontSize: `${Math.max(9, Math.round(size * 0.42))}px`,
        color: CSS_PALETTE.ink,
        fontStyle: 'bold',
      })
      .setOrigin(0.5),
  )
}

/** Fundo opaco, título GUIDE e régua do cabeçalho (desenha direto na cena). */
export function createGuideBackdrop(scene: Phaser.Scene): void {
  const { width, height } = GUIDE_LAYOUT
  const bg = scene.add.graphics()
  bg.fillGradientStyle(PALETTE.bgSoft, PALETTE.bgSoft, PALETTE.bg, PALETTE.bg, 1)
  bg.fillRect(0, 0, width, height)
  bg.fillStyle(PALETTE.accent, 0.05)
  bg.fillCircle(width / 2, GUIDE_LAYOUT.titleY, 190)

  scene.add
    .text(width / 2, GUIDE_LAYOUT.titleY, 'GUIDE', {
      fontFamily: FONT_SANS,
      fontSize: '30px',
      color: CSS_PALETTE.ink,
      fontStyle: 'bold',
    })
    .setOrigin(0.5)
    .setLetterSpacing(6)

  const rule = scene.add.graphics()
  rule.lineStyle(1, PALETTE.accent, 0.16)
  rule.lineBetween(
    GUIDE_LAYOUT.gridLeft,
    GUIDE_LAYOUT.ruleY,
    GUIDE_LAYOUT.gridLeft + GUIDE_LAYOUT.gridWidth,
    GUIDE_LAYOUT.ruleY,
  )
}

export interface GuideTabBar {
  readonly rects: Record<GuideTab, GuideRect>
  setActive(tab: GuideTab): void
}

/** Barra das 4 abas (MODES · BOOSTS · POWERUPS · COMBOS). */
export function createGuideTabBar(
  scene: Phaser.Scene,
  initialTab: GuideTab,
  onSelect: (tab: GuideTab) => void,
): GuideTabBar {
  const rects = guideTabRects()
  const bg = scene.add.graphics()
  const labels = {} as Record<GuideTab, Phaser.GameObjects.Text>
  const hovered: { tab: GuideTab | null } = { tab: null }
  let active: GuideTab = initialTab

  const draw = (): void => {
    bg.clear()
    for (const tab of GUIDE_TABS) {
      const rect = rects[tab]
      const isActive = tab === active
      const isHover = hovered.tab === tab && !isActive
      bg.fillStyle(isActive ? PALETTE.accent : PALETTE.bgSoft, isActive ? 0.2 : isHover ? 0.78 : 0.58)
      bg.fillRoundedRect(rect.x, rect.y, rect.width, rect.height, 9)
      bg.lineStyle(
        isActive ? 2 : 1.2,
        isActive ? PALETTE.accent : PALETTE.inkDim,
        isActive ? 0.92 : isHover ? 0.55 : 0.32,
      )
      bg.strokeRoundedRect(rect.x, rect.y, rect.width, rect.height, 9)
      labels[tab].setColor(isActive ? CSS_PALETTE.accent : CSS_PALETTE.inkDim)
    }
  }

  for (const tab of GUIDE_TABS) {
    const rect = rects[tab]
    const cx = rect.x + rect.width / 2
    const cy = rect.y + rect.height / 2
    labels[tab] = scene.add
      .text(cx, cy, tab, {
        fontFamily: FONT_SANS,
        fontSize: '11px',
        color: CSS_PALETTE.inkDim,
        fontStyle: 'bold',
      })
      .setOrigin(0.5)
      .setLetterSpacing(0.8)
    const zone = scene.add
      .zone(cx, cy, rect.width, rect.height)
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true })
    zone.on('pointerover', () => {
      hovered.tab = tab
      draw()
    })
    zone.on('pointerout', () => {
      if (hovered.tab === tab) hovered.tab = null
      draw()
    })
    zone.on('pointerdown', () => onSelect(tab))
  }

  draw()
  return {
    rects,
    setActive(tab: GuideTab): void {
      active = tab
      draw()
    },
  }
}

/** Botão BACK (200×54, centro em 270, 999). */
export function createGuideBackButton(
  scene: Phaser.Scene,
  onBack: () => void,
): GuideRect {
  const rect = guideBackRect()
  const cx = rect.x + rect.width / 2
  const cy = rect.y + rect.height / 2
  const bg = scene.add.graphics()
  const hovered = { value: false }
  const draw = (): void => {
    bg.clear()
    bg.fillStyle(PALETTE.bgSoft, hovered.value ? 1 : 0.92)
    bg.fillRoundedRect(rect.x, rect.y, rect.width, rect.height, 10)
    bg.lineStyle(2, PALETTE.accent, hovered.value ? 1 : 0.85)
    bg.strokeRoundedRect(rect.x, rect.y, rect.width, rect.height, 10)
  }
  draw()
  scene.add
    .text(cx, cy, 'BACK', {
      fontFamily: FONT_SANS,
      fontSize: '17px',
      color: CSS_PALETTE.ink,
      fontStyle: 'bold',
    })
    .setOrigin(0.5)
    .setLetterSpacing(3)
  const zone = scene.add
    .zone(cx, cy, rect.width, rect.height)
    .setOrigin(0.5)
    .setInteractive({ useHandCursor: true })
  zone.on('pointerover', () => {
    hovered.value = true
    draw()
  })
  zone.on('pointerout', () => {
    hovered.value = false
    draw()
  })
  zone.on('pointerdown', () => onBack())
  return rect
}

export interface GuideContentOptions {
  readonly discovered: readonly ComboId[]
  readonly daily: DailyInfo
}

/** Cria o container (inicialmente visível) do conteúdo de uma aba. */
export function createGuideTabContent(
  scene: Phaser.Scene,
  tab: GuideTab,
  options: GuideContentOptions,
): Phaser.GameObjects.Container {
  const container = scene.add.container(0, 0)
  if (tab === 'MODES') renderModesTab(scene, container, options)
  else if (tab === 'BOOSTS') renderBoostsTab(scene, container)
  else if (tab === 'POWERUPS') renderPowerupsTab(scene, container)
  else renderCombosTab(scene, container, options.discovered)
  return container
}

// ---------------------------------------------------------------------------
// MODES
// ---------------------------------------------------------------------------

function renderModesTab(
  scene: Phaser.Scene,
  container: Phaser.GameObjects.Container,
  options: GuideContentOptions,
): void {
  const wrap = GRID_WIDTH - 40
  const chapters = CHAPTERS.map((chapter) => chapter.name).join(' · ')

  // Card 1 — NORMAL RUN.
  const normal = guideModeCardRect(0)
  drawCard(scene, container, normal, { fillAlpha: 0.62, strokeAlpha: 0.32 })
  addText(scene, container, normal.x + 20, normal.y + 20, 'NORMAL RUN', {
    fontFamily: FONT_SANS,
    fontSize: '18px',
    color: CSS_PALETTE.ink,
    fontStyle: 'bold',
  }).setLetterSpacing(1.5)
  addText(
    scene,
    container,
    normal.x + normal.width - 20,
    normal.y + 30,
    'MAIN MODE',
    {
      fontFamily: FONT_SANS,
      fontSize: '9px',
      color: CSS_PALETTE.accent,
      fontStyle: 'bold',
    },
    [1, 0.5],
  ).setLetterSpacing(1.2)

  const sectionLabel: TextStyle = {
    fontFamily: FONT_SANS,
    fontSize: '10px',
    color: CSS_PALETTE.accent,
    fontStyle: 'bold',
  }
  const sectionBody: TextStyle = {
    fontFamily: FONT_SANS,
    fontSize: '11px',
    color: CSS_PALETTE.inkDim,
    wordWrap: { width: wrap },
  }
  const addSection = (cardY: number, labelOffset: number, label: string, body: string): void => {
    addText(scene, container, normal.x + 20, cardY + labelOffset, label, sectionLabel).setLetterSpacing(1.2)
    addText(scene, container, normal.x + 20, cardY + labelOffset + 15, body, sectionBody).setLineSpacing(2)
  }
  addSection(
    normal.y,
    56,
    '6 CHAPTERS',
    `${chapters} — climb as high as you can.`,
  )
  addSection(
    normal.y,
    110,
    `PIT-STOP EVERY ${TUNING.checkpoint.intervalMeters} m`,
    'Spend run coins mid-run on boosts and supplies.',
  )
  addSection(
    normal.y,
    150,
    'CONSUMABLES',
    'Equip up to 3 activatables; passives fire automatically.',
  )
  addSection(
    normal.y,
    206,
    'CONTROLS',
    'Tap the ball to kick; never let it cross the death line.',
  )

  // Card 2 — DAILY CHALLENGE.
  const daily = guideModeCardRect(1)
  drawCard(scene, container, daily, { fillAlpha: 0.68, strokeAlpha: 0.45 })
  addText(scene, container, daily.x + 20, daily.y + 20, 'DAILY CHALLENGE', {
    fontFamily: FONT_SANS,
    fontSize: '18px',
    color: CSS_PALETTE.accent,
    fontStyle: 'bold',
  }).setLetterSpacing(1.5)

  // Badge dourado `2× COINS` (valor real de DAILY_COIN_MULTIPLIER).
  const badgeLabel = `${DAILY_COIN_MULTIPLIER}× COINS`
  const badge = { width: 88, height: 24 }
  const badgeX = daily.x + daily.width - 20 - badge.width
  const badgeY = daily.y + 10
  const badgeBg = scene.add.graphics()
  badgeBg.fillStyle(PALETTE.gold, 0.92)
  badgeBg.fillRoundedRect(badgeX, badgeY, badge.width, badge.height, 12)
  badgeBg.lineStyle(1, PALETTE.inkNavy, 0.75)
  badgeBg.strokeRoundedRect(badgeX, badgeY, badge.width, badge.height, 12)
  container.add(badgeBg)
  addText(
    scene,
    container,
    badgeX + badge.width / 2,
    badgeY + badge.height / 2,
    badgeLabel,
    {
      fontFamily: FONT_SANS,
      fontSize: '11px',
      color: CSS_PALETTE.ink,
      fontStyle: 'bold',
    },
    [0.5, 0.5],
  ).setLetterSpacing(0.4)

  addText(scene, container, daily.x + 20, daily.y + 60, "TODAY'S MODIFIER", {
    fontFamily: FONT_SANS,
    fontSize: '9px',
    color: CSS_PALETTE.inkDim,
    fontStyle: 'bold',
  }).setLetterSpacing(1.2)
  addText(scene, container, daily.x + 20, daily.y + 74, options.daily.modifier.label, {
    fontFamily: FONT_SANS,
    fontSize: '14px',
    color: CSS_PALETTE.ink,
    fontStyle: 'bold',
  }).setLetterSpacing(1)
  addText(scene, container, daily.x + 20, daily.y + 97, options.daily.modifier.description, {
    fontFamily: FONT_SANS,
    fontSize: '11px',
    color: CSS_PALETTE.inkDim,
    wordWrap: { width: wrap },
  }).setLineSpacing(2)

  const addDailyRow = (offset: number, label: string, body: string): void => {
    addText(scene, container, daily.x + 20, daily.y + offset, label, sectionLabel).setLetterSpacing(1.2)
    addText(scene, container, daily.x + 20, daily.y + offset + 15, body, sectionBody).setLineSpacing(2)
  }
  addDailyRow(
    138,
    `${DAILY_COIN_MULTIPLIER}× COINS ON EVERY RUN`,
    'Every coin collected in the Daily Challenge is doubled.',
  )
  addDailyRow(
    198,
    'SAME TRACK FOR ALL',
    'Same seed and modifier for every player, all day long.',
  )
  addDailyRow(
    258,
    'NO PIT-STOP',
    'No mid-run shop. Post your result with COPY SCORE.',
  )
}

// ---------------------------------------------------------------------------
// BOOSTS
// ---------------------------------------------------------------------------

function renderBoostsTab(
  scene: Phaser.Scene,
  container: Phaser.GameObjects.Container,
): void {
  GUIDE_BOOST_ITEMS.forEach((item, index) => {
    const rect = guideBoostRowRect(index)
    drawCard(scene, container, rect, {
      fillAlpha: 0.58,
      strokeAlpha: 0.24,
      accentColor: item.color,
    })
    const centerY = rect.y + rect.height / 2
    addGuideConsumableIcon(scene, container, item.id, item.color, rect.x + 40, centerY, 46)

    const textX = rect.x + 74
    addText(scene, container, textX, rect.y + 15, item.name, {
      fontFamily: FONT_SANS,
      fontSize: '13px',
      color: CSS_PALETTE.ink,
      fontStyle: 'bold',
    }).setLetterSpacing(0.6)
    addText(scene, container, textX, rect.y + 37, item.description, {
      fontFamily: FONT_SANS,
      fontSize: '10px',
      color: CSS_PALETTE.inkDim,
      wordWrap: { width: GRID_WIDTH - 74 - 16 },
    }).setLineSpacing(1)
    addText(
      scene,
      container,
      textX,
      rect.y + 75,
      `${item.tag} · ${item.price} COINS`,
      {
        fontFamily: FONT_MONO,
        fontSize: '10px',
        color: item.tag === 'PASSIVE' ? CSS_PALETTE.ball : CSS_PALETTE.accent,
        fontStyle: 'bold',
      },
    ).setLetterSpacing(0.4)
  })

  addText(
    scene,
    container,
    GUIDE_LAYOUT.width / 2,
    928,
    'Tap active items in-game; passives trigger automatically.',
    {
      fontFamily: FONT_SANS,
      fontSize: '9.5px',
      color: CSS_PALETTE.inkDim,
    },
    [0.5, 0.5],
  )
    .setLetterSpacing(0.4)
    .setAlpha(0.9)
}

// ---------------------------------------------------------------------------
// POWERUPS
// ---------------------------------------------------------------------------

function renderPowerupsTab(
  scene: Phaser.Scene,
  container: Phaser.GameObjects.Container,
): void {
  GUIDE_POWERUP_ITEMS.forEach((item, index) => {
    const rect = guidePowerupRowRect(index)
    drawCard(scene, container, rect, {
      fillAlpha: 0.58,
      strokeAlpha: 0.24,
      accentColor: item.color,
    })
    const centerY = rect.y + rect.height / 2
    addGuidePickupIcon(
      scene,
      container,
      item.sprite,
      item.color,
      item.name,
      rect.x + 38,
      centerY,
      42,
    )

    const textX = rect.x + 70
    addText(scene, container, textX, rect.y + 16, item.name, {
      fontFamily: FONT_SANS,
      fontSize: '12.5px',
      color: CSS_PALETTE.ink,
      fontStyle: 'bold',
    }).setLetterSpacing(0.6)
    addText(scene, container, textX, rect.y + 38, item.effect, {
      fontFamily: FONT_SANS,
      fontSize: '10px',
      color: CSS_PALETTE.inkDim,
      wordWrap: { width: GRID_WIDTH - 70 - 16 },
    }).setLineSpacing(1)
    addText(
      scene,
      container,
      rect.x + rect.width - 16,
      rect.y + 23,
      formatGuideDuration(item.durationMs),
      {
        fontFamily: FONT_MONO,
        fontSize: '11px',
        color: CSS_PALETTE.accent,
        fontStyle: 'bold',
      },
      [1, 0.5],
    )
  })

  addText(
    scene,
    container,
    GUIDE_LAYOUT.width / 2,
    930,
    `AIMED stays armed for ${formatGuideDuration(POWERUP.aimWindowMs)} · Combine two powerups for a COMBO.`,
    {
      fontFamily: FONT_SANS,
      fontSize: '9.5px',
      color: CSS_PALETTE.inkDim,
    },
    [0.5, 0.5],
  )
    .setLetterSpacing(0.3)
    .setAlpha(0.9)
}

// ---------------------------------------------------------------------------
// COMBOS
// ---------------------------------------------------------------------------

function renderCombosTab(
  scene: Phaser.Scene,
  container: Phaser.GameObjects.Container,
  discovered: readonly ComboId[],
): void {
  const discoveredSet = new Set<ComboId>(discovered)
  GUIDE_COMBO_ITEMS.forEach((item, index) => {
    const rect = guideComboRowRect(index)
    const unlocked = discoveredSet.has(item.id)
    drawCard(scene, container, rect, {
      fillAlpha: unlocked ? 0.7 : 0.52,
      strokeAlpha: unlocked ? 0.65 : 0.2,
      strokeWidth: unlocked ? 2 : 1.5,
    })

    const iconY = rect.y + 29
    addGuidePickupIcon(
      scene,
      container,
      item.icons[0],
      item.colors[0],
      item.name,
      rect.x + 26,
      iconY,
      28,
    )
    addText(
      scene,
      container,
      rect.x + 48,
      iconY,
      '+',
      {
        fontFamily: FONT_SANS,
        fontSize: '11px',
        color: CSS_PALETTE.inkDim,
        fontStyle: 'bold',
      },
      [0.5, 0.5],
    )
    addGuidePickupIcon(
      scene,
      container,
      item.icons[1],
      item.colors[1],
      item.name,
      rect.x + 72,
      iconY,
      28,
    )
    addText(
      scene,
      container,
      rect.x + 94,
      iconY,
      '→',
      {
        fontFamily: FONT_SANS,
        fontSize: '11px',
        color: CSS_PALETTE.accent,
        fontStyle: 'bold',
      },
      [0.5, 0.5],
    )

    const textX = rect.x + 108
    const name = addText(
      scene,
      container,
      textX,
      rect.y + 20,
      item.name,
      {
        fontFamily: FONT_SANS,
        fontSize: '12px',
        color: CSS_PALETTE.ink,
        fontStyle: 'bold',
      },
      [0, 0.5],
    ).setLetterSpacing(0.5)

    if (unlocked) {
      addText(
        scene,
        container,
        name.x + name.width + 6,
        rect.y + 20,
        '✓',
        {
          fontFamily: FONT_SANS,
          fontSize: '13px',
          color: CSS_PALETTE.accent,
          fontStyle: 'bold',
        },
        [0, 0.5],
      )
    }

    addText(
      scene,
      container,
      rect.x + rect.width - 14,
      rect.y + 20,
      formatGuideDuration(item.durationMs),
      {
        fontFamily: FONT_MONO,
        fontSize: '10px',
        color: CSS_PALETTE.inkDim,
        fontStyle: 'bold',
      },
      [1, 0.5],
    )
    addText(scene, container, textX, rect.y + 43, item.effect, {
      fontFamily: FONT_SANS,
      fontSize: '10px',
      color: CSS_PALETTE.inkDim,
      wordWrap: { width: rect.x + rect.width - 14 - textX },
    }).setLineSpacing(1)
  })

  addText(
    scene,
    container,
    GUIDE_LAYOUT.width / 2,
    922,
    'Combine two powerups to extend both buffs and trigger a combo. ✓ = discovered.',
    {
      fontFamily: FONT_SANS,
      fontSize: '9.5px',
      color: CSS_PALETTE.inkDim,
      align: 'center',
      wordWrap: { width: 320 },
    },
    [0.5, 0.5],
  )
    .setLetterSpacing(0.2)
    .setAlpha(0.9)
}
