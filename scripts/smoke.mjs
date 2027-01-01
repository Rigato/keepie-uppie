#!/usr/bin/env node
/**
 * Smoke E2E do Keepie-Uppie (F6).
 *
 * Caminho crítico: boot → título → Play → chute → queda/morte → save → retry,
 * a estamina esgotando/bloqueando/recuperando (incluindo o safeguard de
 * emergência em y >= 70% da tela) e a barra de ativáveis
 * (Magnet, Power Kick e Streak Saver) consumindo a carga e aplicando o efeito.
 * Os cliques são de verdade (mouse via CDP); o estado é lido do objeto exposto
 * por `?debug=1` (`window.keepie`), que aponta para a cena Play em runtime.
 *
 * Uso:
 *   node scripts/smoke.mjs
 *   BASE_URL=http://localhost:5173/ node scripts/smoke.mjs
 *   CHROME_PATH=/caminho/para/chromium node scripts/smoke.mjs
 *   npx playwright-core install chromium   # fallback sem Chromium do sistema
 *
 * Sai com código 1 se qualquer passo falhar ou se houver erro de console.
 */
import { existsSync } from 'node:fs'
import { chromium } from 'playwright-core'

const CHROME_CANDIDATES = [
  process.env.CHROME_PATH?.trim(),
  '/usr/bin/chromium',
  '/usr/bin/chromium-browser',
  '/usr/bin/google-chrome',
  // No CI o Chromium vem de `npx playwright-core install chromium`.
  chromium.executablePath(),
].filter((candidate) => Boolean(candidate))
const CHROME_PATH = CHROME_CANDIDATES.find((candidate) => existsSync(candidate)) ?? '/usr/bin/chromium'
const BASE_URL = process.env.BASE_URL?.trim() || 'http://localhost:4173/'
const SCREENSHOT_PATH = '/tmp/keepie-smoke.png'

const VIEWPORT = { width: 390, height: 844 }
const DEVICE_SCALE_FACTOR = 2
const WORLD_WIDTH = 540
const WORLD_HEIGHT = 1080

const TIMEOUT = {
  boot: 20_000,
  titleTap: 400,
  play: 3_000,
  falling: 1_500,
  kick: 1_000,
  death: 8_000,
  retryReady: 3_000,
  save: 1_000,
  retry: 1_000,
  bar: 1_500,
  pause: 2_000,
  stamina: 1_500,
  staminaRecover: 2_500,
  zoomClose: 3_000,
  settle: 250,
}

const GUIDE_TABS = ['MODES', 'BOOSTS', 'POWERUPS', 'COMBOS']
const COMBO_SPECS = [
  { id: 'goldenVacuum', name: 'GOLDEN VACUUM', durationMs: 8000 },
  { id: 'midasRocket', name: 'MIDAS ROCKET', durationMs: 8000 },
  { id: 'bulletTime', name: 'BULLET TIME', durationMs: 8000 },
  { id: 'pinballJackpot', name: 'PINBALL JACKPOT', durationMs: 8000 },
  { id: 'sniperShot', name: 'SNIPER SHOT', durationMs: 8000 },
  { id: 'moonGravity', name: 'MOON GRAVITY', durationMs: 8000 },
  { id: 'guidedMissile', name: 'GUIDED MISSILE', durationMs: 5000 },
  { id: 'titanSmash', name: 'TITAN SMASH', durationMs: 8000 },
]
const GUIDE_EXPECTED_IDS = {
  MODES: ['normal-run', 'daily-challenge'],
  BOOSTS: ['net', 'magnet', 'chutao', 'streak', 'fever', 'slow_fall', 'coin_doubler'],
  POWERUPS: [
    'magnet',
    'aimed',
    'bounceFloor',
    'sweet',
    'feather',
    'coinTrail',
    'wreckingBall',
    'adrenaline',
    'giantBall',
  ],
  COMBOS: COMBO_SPECS.map((spec) => spec.id),
}

const results = []
let halted = false
let page
let browser

function buildUrl() {
  const url = new URL(BASE_URL)
  url.searchParams.set('debug', '1')
  url.searchParams.set('resetSave', '1')
  return url.toString()
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

/** Poll genérico: repete `probe` até devolver algo truthy ou estourar o timeout. */
async function poll(probe, { timeout, interval = 50, label }) {
  const startedAt = Date.now()
  let lastError

  while (Date.now() - startedAt < timeout) {
    try {
      const value = await probe()
      if (value) return value
    } catch (error) {
      lastError = error
    }
    await sleep(interval)
  }

  const elapsed = Date.now() - startedAt
  const suffix = lastError ? ` · último erro: ${lastError.message}` : ''
  throw new Error(`${label}: não aconteceu em ${elapsed}ms (limite ${timeout}ms)${suffix}`)
}

/** Passo que depende dos anteriores. Depois de uma falha, os demais são SKIP. */
async function runStep(name, fn) {
  if (halted) {
    results.push({ name, status: 'SKIP', detail: 'passo anterior falhou' })
    return
  }

  try {
    const detail = await fn()
    results.push({ name, status: 'PASS', detail })
  } catch (error) {
    halted = true
    results.push({ name, status: 'FAIL', detail: error instanceof Error ? error.message : String(error) })
  }
}

/** Estado da cena Play, incluindo a projeção CSS do canvas. */
function readPlayState() {
  return page.evaluate(() => {
    const game = window.keepie?.game
    const scene = game?.scene?.getScene('Play')
    if (!scene) return null

    const canvas = document.querySelector('#game-root canvas')
    const rect = canvas?.getBoundingClientRect()
    const ball = scene.ball

    return {
      active: scene.scene?.isActive?.() === true,
      started: scene.started === true,
      dead: scene.dead === true,
      retryReady: scene.retryReady === true,
      ball:
        ball && Number.isFinite(ball.x) && Number.isFinite(ball.y)
          ? { x: ball.x, y: ball.y, vx: ball.vx, vy: ball.vy, r: ball.r }
          : null,
      cameraY: Number.isFinite(scene.cameraY) ? scene.cameraY : 0,
      meters: Number.isFinite(scene.meters) ? scene.meters : 0,
      canvas:
        rect && rect.width > 0 && rect.height > 0
          ? { left: rect.left, top: rect.top, width: rect.width, height: rect.height }
          : null,
    }
  })
}

/** Estado do GAME OVER: overlay, textos visíveis, retângulos e badge SHOP. */
function readDeathState() {
  return page.evaluate(() => {
    const scene = window.keepie?.game?.scene?.getScene('Play')
    if (!scene) return null

    const canvas = document.querySelector('#game-root canvas')
    const rect = canvas?.getBoundingClientRect()
    const overlay = scene.deathOverlay
    const texts = []
    const walk = (obj) => {
      if (!obj) return
      if (typeof obj.text === 'string') texts.push(obj.text)
      if (Array.isArray(obj.list)) {
        for (const child of obj.list) walk(child)
      }
    }
    if (overlay) walk(overlay)
    const rectOf = (r) =>
      r && Number.isFinite(r.x) && Number.isFinite(r.y)
        ? { x: r.x, y: r.y, width: r.width, height: r.height }
        : null

    const dim = overlay?.list?.[0]
    return {
      active: scene.scene?.isActive?.() === true,
      dead: scene.dead === true,
      retryReady: scene.retryReady === true,
      overlayActive: Boolean(overlay && overlay.active !== false && overlay.visible !== false),
      overlayDepth: overlay && Number.isFinite(overlay.depth) ? overlay.depth : null,
      dim:
        dim && Number.isFinite(dim.width) && Number.isFinite(dim.height)
          ? {
              width: dim.width,
              height: dim.height,
              alpha: dim.alpha,
              fillAlpha: Number.isFinite(dim.fillAlpha) ? dim.fillAlpha : null,
            }
          : null,
      summary: scene.deathSummary ?? null,
      texts,
      badgeVisible: scene.deathBadgeVisible === true,
      playAgainRect: rectOf(scene.deathPlayAgainRect),
      shopRect: rectOf(scene.deathShopRect),
      canvas:
        rect && rect.width > 0 && rect.height > 0
          ? { left: rect.left, top: rect.top, width: rect.width, height: rect.height }
          : null,
    }
  })
}

/** Caixa CSS do canvas (para converter coordenadas de mundo 540×1080 em cliques). */
async function readCanvasBox() {
  return page.evaluate(() => {
    const rect = document.querySelector('#game-root canvas')?.getBoundingClientRect()
    return rect && rect.width > 0 && rect.height > 0
      ? { left: rect.left, top: rect.top, width: rect.width, height: rect.height }
      : null
  })
}

function worldToCss(canvas, worldX, worldY) {
  return {
    x: canvas.left + (worldX / WORLD_WIDTH) * canvas.width,
    y: canvas.top + (worldY / WORLD_HEIGHT) * canvas.height,
  }
}

async function clickWorld(canvas, worldX, worldY) {
  const point = worldToCss(canvas, worldX, worldY)
  await page.mouse.click(point.x, point.y)
  return point
}

function rectCenter(rect) {
  return { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 }
}

/** Aguarda a Title ativa e com o lock curto de input (320 ms) já vencido. */
async function waitTitleReady(label = 'Title pronta para clique') {
  return poll(
    () =>
      page.evaluate(() => {
        const game = window.keepie?.game
        const title = game?.scene?.getScene('Title')
        if (!game || !title || game.scene.isActive('Title') !== true) return null
        if (title.scene?.isPaused?.() === true) return null
        if (title.game.loop.time < title.inputLockUntil) return null
        const layout = title.getTitleLayout?.()
        if (!layout) return null
        return { layout }
      }),
    { timeout: TIMEOUT.play, interval: 30, label },
  )
}

function consoleErrorsHeader(count) {
  return count === 0 ? 'Erros de console (0)' : `Erros de console (${count})`
}

async function printSummary(url, consoleErrors, assetErrors = []) {
  console.log('')
  console.log(`Keepie-Uppie smoke · ${url}`)
  console.log(`Chromium: ${CHROME_PATH} · viewport ${VIEWPORT.width}x${VIEWPORT.height} @${DEVICE_SCALE_FACTOR}x`)
  console.log('')

  for (const result of results) {
    console.log(`  ${result.status.padEnd(4)}  ${result.name}`)
    if (result.detail) console.log(`        ${result.detail}`)
  }

  console.log('')
  console.log(consoleErrorsHeader(consoleErrors.length))
  for (const error of consoleErrors) {
    console.log(`  - ${error}`)
  }
  if (assetErrors.length > 0) {
    console.log(`Erros de asset/HTTP (${assetErrors.length})`)
    for (const error of assetErrors) console.log(`  - ${error}`)
  }

  const failed =
    results.filter((r) => r.status === 'FAIL').length +
    (consoleErrors.length > 0 ? 1 : 0) +
    (assetErrors.length > 0 ? 1 : 0)
  const passed = results.filter((r) => r.status === 'PASS').length
  const ok = failed === 0 && results.every((r) => r.status !== 'SKIP')

  console.log('')
  console.log(ok ? `Resultado: PASS (${passed}/${results.length})` : `Resultado: FAIL (${failed} falha(s))`)
  return ok
}

async function main() {
  const url = buildUrl()
  const consoleErrors = []
  const assetErrors = []

  if (!existsSync(CHROME_PATH)) {
    console.error(
      `[smoke] Chromium não encontrado em "${CHROME_PATH}".\n` +
        '         Defina CHROME_PATH ou instale o Chromium em /usr/bin/chromium,\n' +
        '         /usr/bin/chromium-browser ou /usr/bin/google-chrome.',
    )
    process.exitCode = 1
    return
  }

  try {
    browser = await chromium.launch({
      executablePath: CHROME_PATH,
      headless: true,
      args: ['--disable-dev-shm-usage'],
    })

    const context = await browser.newContext({
      viewport: VIEWPORT,
      deviceScaleFactor: DEVICE_SCALE_FACTOR,
    })
    page = await context.newPage()

    page.on('console', (message) => {
      if (message.type() === 'error') consoleErrors.push(`console: ${message.text()}`)
    })
    page.on('pageerror', (error) => {
      consoleErrors.push(`pageerror: ${error.stack || error.message}`)
    })
    page.on('response', (response) => {
      if (response.status() >= 400) {
        assetErrors.push(`HTTP ${response.status()} ${response.url()}`)
      }
    })
    page.on('requestfailed', (request) => {
      const requestUrl = request.url()
      if (!/^https?:/i.test(requestUrl)) return
      const failure = request.failure()
      assetErrors.push(
        `requestfailed ${requestUrl}${failure?.errorText ? ` (${failure.errorText})` : ''}`,
      )
    })

    let playState

    await runStep('Boot: canvas e cena Title', async () => {
      await page.goto(url, { waitUntil: 'domcontentloaded', timeout: TIMEOUT.boot })
      await page.waitForSelector('#game-root canvas', { state: 'visible', timeout: TIMEOUT.boot })

      const boot = await poll(
        () =>
          page.evaluate(() => {
            const game = window.keepie?.game
            const title = game?.scene?.getScene('Title')
            const canvas = document.querySelector('#game-root canvas')
            const rect = canvas?.getBoundingClientRect()
            if (!title || !title.scene.isActive() || !rect || rect.width === 0) return null
            return { width: Math.round(rect.width), height: Math.round(rect.height) }
          }),
        { timeout: TIMEOUT.boot, label: 'cena Title ativa' },
      )

      const textures = await page.evaluate(() => {
        const manager = window.keepie?.game?.textures
        const ids = ['street_beat', 'golden_sunset', 'fireball', 'retro_70s', 'cosmic_orb', 'legend_gold']
        if (!manager) return null
        return ids.map((id) => {
          const key = `keepie-ball-asset-${id}`
          const exists = manager.exists(key)
          const source = exists ? manager.get(key)?.getSourceImage?.() : null
          return { id, exists, width: source?.width ?? 0, height: source?.height ?? 0 }
        })
      })
      if (!textures) throw new Error('TextureManager indisponível no window.keepie.game')
      const badTextures = textures.filter(
        (entry) => !entry.exists || entry.width !== 128 || entry.height !== 128,
      )
      if (badTextures.length > 0) {
        throw new Error(
          `texturas PNG de bolas ausentes/inválidas: ${badTextures
            .map((entry) => `${entry.id}(${entry.exists ? `${entry.width}x${entry.height}` : 'missing'})`)
            .join(', ')}`,
        )
      }

      const buildLabel = await page.evaluate(() => {
        const title = window.keepie?.game?.scene?.getScene('Title')
        const texts = (title?.children?.list ?? [])
          .map((obj) => obj?.text)
          .filter((text) => typeof text === 'string')
        return {
          label:
            texts.find((text) => /^W9\.3 · 0\.21\.0-mvp1 · /.test(text)) ??
            texts.find((text) => text.includes('-mvp1')) ??
            null,
          texts,
        }
      })
      if (!buildLabel.label || !/^W9\.3 · 0\.21\.0-mvp1 · /.test(buildLabel.label)) {
        throw new Error(
          `label de build ausente/incorreto na Title (esperado prefixo "W9.3 · 0.21.0-mvp1 · "); recebi ${JSON.stringify(buildLabel.label)}`,
        )
      }

      return `canvas CSS ${boot.width}x${boot.height} · cena Title ativa · 6 PNGs de bolas 128×128 carregados · label "${buildLabel.label}"`
    })

    await runStep('Ícones: 7 PNGs de ./assets/icons/ 128×128', async () => {
      const icons = await page.evaluate(() => {
        const manager = window.keepie?.game?.textures
        if (!manager) return null
        const ids = ['net', 'magnet', 'chutao', 'streak', 'fever', 'slow_fall', 'coin_doubler']
        return ids.map((id) => {
          const key = `keepie-icon-${id}`
          const exists = manager.exists(key)
          const source = exists ? manager.get(key)?.getSourceImage?.() : null
          return { id, exists, width: source?.width ?? 0, height: source?.height ?? 0 }
        })
      })
      if (!icons) throw new Error('TextureManager indisponível no window.keepie.game')
      const badIcons = icons.filter(
        (entry) => !entry.exists || entry.width !== 128 || entry.height !== 128,
      )
      if (badIcons.length > 0) {
        throw new Error(
          `PNGs de ícones ausentes/inválidos: ${badIcons
            .map((entry) => `${entry.id}(${entry.exists ? `${entry.width}x${entry.height}` : 'missing'})`)
            .join(', ')}`,
        )
      }
      return '7 PNGs de ícones 128×128 carregados sem 404 (net/magnet/chutao/streak/fever/slow_fall/coin_doubler)'
    })

    await runStep('Props: 5 PNGs de ./assets/props/ carregados', async () => {
      const props = await page.evaluate(() => {
        const manager = window.keepie?.game?.textures
        if (!manager) return null
        const expected = [
          { id: 'sparrow', width: 160, height: 151 },
          { id: 'kite', width: 120, height: 140 },
          { id: 'satellite', width: 160, height: 128 },
          { id: 'skyline_left', width: 180, height: 844 },
          { id: 'skyline_right', width: 180, height: 801 },
        ]
        return expected.map((entry) => {
          const key = `keepie-prop-${entry.id}`
          const exists = manager.exists(key)
          const source = exists ? manager.get(key)?.getSourceImage?.() : null
          return {
            id: entry.id,
            expectedWidth: entry.width,
            expectedHeight: entry.height,
            exists,
            width: source?.width ?? 0,
            height: source?.height ?? 0,
          }
        })
      })
      if (!props) throw new Error('TextureManager indisponível no window.keepie.game')
      const bad = props.filter(
        (entry) =>
          !entry.exists ||
          entry.width !== entry.expectedWidth ||
          entry.height !== entry.expectedHeight,
      )
      if (bad.length > 0) {
        throw new Error(
          `PNGs de props ausentes/inválidos: ${bad
            .map((entry) =>
              `${entry.id}(${entry.exists ? `${entry.width}x${entry.height}` : 'missing'})`,
            )
            .join(', ')}`,
        )
      }
      return '5 PNGs de props carregados sem 404 (sparrow/kite/satellite/skyline_left/skyline_right)'
    })

    await runStep('Sprites: 18 PNGs de ./assets/sprites/ carregados', async () => {
      const sprites = await page.evaluate(() => {
        const manager = window.keepie?.game?.textures
        if (!manager) return null
        const expected = [
          { id: 'coin', width: 64, height: 64 },
          { id: 'coin_special', width: 64, height: 64 },
          { id: 'barrier_player_a', width: 52, height: 108 },
          { id: 'barrier_player_b', width: 52, height: 108 },
          { id: 'bumper', width: 128, height: 128 },
          { id: 'spring', width: 144, height: 72 },
          { id: 'breakable_wood', width: 256, height: 52 },
          { id: 'breakable_metal', width: 256, height: 43 },
          { id: 'breakable_vault', width: 256, height: 49 },
          { id: 'pickup_magnet', width: 128, height: 128 },
          { id: 'pickup_aimed', width: 128, height: 128 },
          { id: 'pickup_sweet', width: 128, height: 128 },
          { id: 'pickup_feather', width: 128, height: 128 },
          { id: 'pickup_bounce_floor', width: 128, height: 128 },
          { id: 'pickup_coin_trail', width: 128, height: 128 },
          { id: 'pickup_wrecking_ball', width: 128, height: 128 },
          { id: 'pickup_adrenaline', width: 128, height: 128 },
          { id: 'pickup_giant_ball', width: 128, height: 128 },
        ]
        return expected.map((entry) => {
          const key = `keepie-sprite-${entry.id}`
          const exists = manager.exists(key)
          const source = exists ? manager.get(key)?.getSourceImage?.() : null
          return {
            id: entry.id,
            expectedWidth: entry.width,
            expectedHeight: entry.height,
            exists,
            width: source?.width ?? 0,
            height: source?.height ?? 0,
          }
        })
      })
      if (!sprites) throw new Error('TextureManager indisponível no window.keepie.game')
      const bad = sprites.filter(
        (entry) =>
          !entry.exists ||
          entry.width !== entry.expectedWidth ||
          entry.height !== entry.expectedHeight,
      )
      if (bad.length > 0) {
        throw new Error(
          `PNGs de sprites ausentes/inválidos: ${bad
            .map((entry) =>
              `${entry.id}(${entry.exists ? `${entry.width}x${entry.height}` : 'missing'})`,
            )
            .join(', ')}`,
        )
      }
      return '18 PNGs de sprites carregados nas dimensões nativas (coin/coin_special 64×64, barrier_player_a/b 52×108, bumper 128×128, spring 144×72, breakable_wood 256×52, breakable_metal 256×43, breakable_vault 256×49, 9 pickups 128×128 incluindo coin_trail/wrecking_ball/adrenaline/giant_ball)'
    })

    await runStep('Loja: BOOSTS com 7 itens (PASSIVES/ACTIVATABLES), GEAR e BACK', async () => {
      // W9.3: o botão SHOP vive no rodapé do grid 344u (166+12+166), exposto
      // por `getTitleLayout()`; nada de coordenada frágil.
      const ready = await waitTitleReady('Title pronta para abrir a loja')
      const canvas = await readCanvasBox()
      if (!canvas) throw new Error('canvas sem tamanho')

      const toCss = (worldX, worldY) => worldToCss(canvas, worldX, worldY)
      const shopCenter = rectCenter(ready.layout.shop)
      const shopButton = toCss(shopCenter.x, shopCenter.y)
      await page.mouse.click(shopButton.x, shopButton.y)
      await poll(
        () =>
          page.evaluate(() => {
            const game = window.keepie?.game
            return game?.scene?.getScene('Shop')?.scene?.isActive?.() === true
          }),
        { timeout: TIMEOUT.play, interval: 40, label: 'cena Shop ativa' },
      )

      const boosts = await poll(
        () =>
          page.evaluate(() => {
            const scene = window.keepie?.game?.scene?.getScene('Shop')
            if (!scene || scene.scene?.isActive?.() !== true) return null
            if (scene.activeTab !== 'boosts' || scene.cards?.size !== 7) return null
            const cards = {}
            for (const [id, card] of scene.cards) {
              cards[id] = {
                hasBuy: Boolean(card.buyButton),
                hasEquip: Boolean(card.equipButton),
                texts: (card.root?.list ?? [])
                  .map((child) => child?.text)
                  .filter((text) => typeof text === 'string'),
              }
            }
            return {
              tab: scene.activeTab,
              count: scene.cards.size,
              ids: [...scene.cards.keys()],
              cards,
              sceneTexts: (scene.children?.list ?? [])
                .map((obj) => obj?.text)
                .filter((text) => typeof text === 'string'),
            }
          }),
        { timeout: TIMEOUT.play, interval: 40, label: 'aba BOOSTS com 7 consumíveis' },
      )

      const consumableIds = [
        'net',
        'magnet',
        'chutao',
        'streak',
        'fever',
        'slow_fall',
        'coin_doubler',
      ]
      const passiveIds = ['net', 'coin_doubler']
      const activatableIds = ['magnet', 'chutao', 'streak', 'fever', 'slow_fall']
      if (boosts.ids.length !== 7 || consumableIds.some((id) => !boosts.ids.includes(id))) {
        throw new Error(`ids de BOOSTS inesperados: ${JSON.stringify(boosts.ids)}`)
      }
      for (const id of passiveIds) {
        const card = boosts.cards[id]
        if (!card?.hasBuy) throw new Error(`card passivo ${id} sem botão BUY`)
        if (card.hasEquip) throw new Error(`card passivo ${id} não pode ter botão EQUIP`)
        if (!card.texts.includes('AUTO')) {
          throw new Error(`card passivo ${id} sem selo AUTO: ${JSON.stringify(card.texts)}`)
        }
      }
      for (const id of activatableIds) {
        const card = boosts.cards[id]
        if (!card?.hasBuy) throw new Error(`card ativável ${id} sem botão BUY`)
        if (!card.hasEquip) throw new Error(`card ativável ${id} sem botão EQUIP`)
      }
      // W9.2 / B9.2.1: COIN DOUBLER passou a custar 200 moedas na loja.
      const doublerCard = boosts.cards['coin_doubler']
      if (!doublerCard?.texts.includes('200 COINS')) {
        throw new Error(
          `card coin_doubler sem preço "200 COINS": ${JSON.stringify(doublerCard?.texts)}`,
        )
      }
      for (const label of ['PASSIVES (AUTO)', 'ACTIVATABLES · 3 SLOTS']) {
        if (!boosts.sceneTexts.includes(label)) {
          throw new Error(`seção ausente na aba BOOSTS: "${label}"`)
        }
      }

      // Aba GEAR: 7 bolas na sub-aba BALLS e 5 rastros na sub-aba TRAILS.
      const gearTab = toCss(381, 156)
      await page.mouse.click(gearTab.x, gearTab.y)
      const balls = await poll(
        () =>
          page.evaluate(() => {
            const scene = window.keepie?.game?.scene?.getScene('Shop')
            if (!scene || scene.scene?.isActive?.() !== true) return null
            return scene.activeTab === 'gear' &&
              scene.gearSubTab === 'balls' &&
              scene.gearCards?.length === 7
              ? { sub: scene.gearSubTab, count: scene.gearCards.length }
              : null
          }),
        { timeout: TIMEOUT.play, interval: 40, label: 'GEAR/BALLS com 7 bolas' },
      )

      const trailsTab = toCss(351, 186)
      await page.mouse.click(trailsTab.x, trailsTab.y)
      const trails = await poll(
        () =>
          page.evaluate(() => {
            const scene = window.keepie?.game?.scene?.getScene('Shop')
            if (!scene || scene.scene?.isActive?.() !== true) return null
            return scene.activeTab === 'gear' &&
              scene.gearSubTab === 'trails' &&
              scene.gearCards?.length === 5
              ? { sub: scene.gearSubTab, count: scene.gearCards.length }
              : null
          }),
        { timeout: TIMEOUT.play, interval: 40, label: 'GEAR/TRAILS com 5 rastros' },
      )

      const backButton = toCss(270, 976)
      await page.mouse.click(backButton.x, backButton.y)
      await sleep(500)

      const afterBack = await page.evaluate(() => {
        const game = window.keepie?.game
        return {
          title: game?.scene?.getScene('Title')?.scene?.isActive?.() === true,
          shop: game?.scene?.getScene('Shop')?.scene?.isActive?.() === true,
        }
      })
      if (!afterBack.title || afterBack.shop) {
        throw new Error(
          `esperava Title ativo e Shop inativo; recebi ${JSON.stringify(afterBack)}`,
        )
      }
      return (
        `BOOSTS ${boosts.count} consumíveis (PASSIVES 2 sem EQUIP + ACTIVATABLES 5) → ` +
        `GEAR/BALLS ${balls.count} bolas → GEAR/TRAILS ${trails.count} rastros → ` +
        `BACK → Title, sem reabrir a loja`
      )
    })

    await runStep('Title W9.3: grid 344u, DAILY 2× COINS e GUIDE (4 abas)', async () => {
      const ready = await waitTitleReady('Title pronta para o GUIDE')
      const { layout, texts } = await page.evaluate(() => {
        const title = window.keepie?.game?.scene?.getScene('Title')
        const layout = title.getTitleLayout()
        const texts = []
        const walk = (obj) => {
          if (!obj) return
          if (typeof obj.text === 'string') texts.push(obj.text)
          if (Array.isArray(obj.list)) for (const child of obj.list) walk(child)
        }
        for (const child of title.children?.list ?? []) walk(child)
        return { layout, texts }
      })

      const grid = layout.grid
      const insideGrid = (rect) =>
        rect &&
        Number.isFinite(rect.x) &&
        Number.isFinite(rect.y) &&
        rect.x >= grid.x - 1e-6 &&
        rect.x + rect.width <= grid.x + grid.width + 1e-6 &&
        rect.y >= 0 &&
        rect.y + rect.height <= WORLD_HEIGHT
      const expectRect = (name, rect, width, height) => {
        if (!insideGrid(rect)) throw new Error(`${name} fora do grid 344u: ${JSON.stringify(rect)}`)
        if (Math.abs(rect.width - width) > 1e-6 || Math.abs(rect.height - height) > 1e-6) {
          throw new Error(
            `${name} com tamanho inesperado: ${JSON.stringify(rect)} (esperado ${width}x${height})`,
          )
        }
      }
      expectRect('PLAY', layout.play, 344, 68)
      expectRect('DAILY', layout.daily, 344, 92)
      expectRect('SHOP', layout.shop, 166, 54)
      expectRect('GUIDE', layout.guide, 166, 54)
      const aligned =
        layout.shop.y === layout.guide.y &&
        Math.abs(layout.shop.x - grid.x) < 1e-6 &&
        Math.abs(layout.guide.x - (layout.shop.x + layout.shop.width + 12)) < 1e-6 &&
        Math.abs(layout.guide.x + layout.guide.width - (grid.x + grid.width)) < 1e-6
      if (!aligned) {
        throw new Error(
          `rodapé SHOP/GUIDE desalinhado (166+12+166): ${JSON.stringify({ grid, shop: layout.shop, guide: layout.guide })}`,
        )
      }
      if (
        !(
          layout.play.y + layout.play.height <= layout.daily.y &&
          layout.daily.y + layout.daily.height <= layout.shop.y
        )
      ) {
        throw new Error(`ordem vertical PLAY/DAILY/SHOP inesperada: ${JSON.stringify(layout)}`)
      }
      for (const label of ['PLAY', 'DAILY CHALLENGE', '2× COINS', 'SHOP', '? GUIDE']) {
        if (!texts.includes(label)) {
          throw new Error(
            `texto ausente na Title: ${JSON.stringify(label)} (textos: ${JSON.stringify(texts)})`,
          )
        }
      }

      const canvas = await readCanvasBox()
      if (!canvas) throw new Error('canvas sem tamanho')

      // Abre o GUIDE pelo botão do rodapé.
      const guideCenter = rectCenter(layout.guide)
      await clickWorld(canvas, guideCenter.x, guideCenter.y)
      await poll(
        () =>
          page.evaluate(() => {
            const game = window.keepie?.game
            return (
              game?.scene?.isActive('Guide') === true && game?.scene?.isPaused('Title') === true
            )
          }),
        { timeout: TIMEOUT.play, interval: 30, label: 'Guide aberto a partir do Title' },
      )

      const tabSummary = {}
      for (const tab of GUIDE_TABS) {
        if (tab !== GUIDE_TABS[0]) {
          const tabs = await page.evaluate(() => {
            const guide = window.keepie?.game?.scene?.getScene('Guide')
            return guide?.getGuideLayout?.()?.tabs ?? null
          })
          if (!tabs?.[tab]) throw new Error(`aba ${tab} sem rect no Guide`)
          const center = rectCenter(tabs[tab])
          await clickWorld(canvas, center.x, center.y)
          await poll(
            () =>
              page.evaluate((expected) => {
                const guide = window.keepie?.game?.scene?.getScene('Guide')
                return guide?.scene?.isActive?.() === true && guide.activeTab === expected
              }, tab),
            { timeout: TIMEOUT.play, interval: 30, label: `aba ${tab} ativa no Guide` },
          )
        }
        const info = await page.evaluate(() => {
          const guide = window.keepie?.game?.scene?.getScene('Guide')
          const textures = window.keepie?.game?.textures
          const layout = guide.getGuideLayout()
          return {
            ...layout,
            iconsExist: layout.items.map((item) =>
              (item.icons ?? []).map((key) => textures?.exists?.(key) === true),
            ),
          }
        })
        if (info.activeTab !== tab) throw new Error(`aba ativa ${info.activeTab}; esperava ${tab}`)
        if (info.origin !== 'title') {
          throw new Error(`origem do Guide deveria ser title: ${info.origin}`)
        }
        const expectedIds = GUIDE_EXPECTED_IDS[tab]
        const ids = info.items.map((item) => item.id)
        if (ids.length !== expectedIds.length || expectedIds.some((id) => !ids.includes(id))) {
          throw new Error(`itens da aba ${tab} inesperados: ${JSON.stringify(ids)}`)
        }
        for (let i = 0; i < info.items.length; i += 1) {
          const item = info.items[i]
          if (tab === 'MODES') {
            if (item.kind !== 'mode') throw new Error(`item ${item.id} deveria ser mode`)
          } else if (tab === 'BOOSTS') {
            if (item.kind !== 'boost' || item.icons?.length !== 1 || !info.iconsExist[i][0]) {
              throw new Error(
                `boost ${item.id} sem ícone PNG: ${JSON.stringify(item)} / ${JSON.stringify(info.iconsExist[i])}`,
              )
            }
          } else if (tab === 'POWERUPS') {
            if (
              item.kind !== 'powerup' ||
              item.icons?.length !== 1 ||
              !info.iconsExist[i][0] ||
              !(item.durationMs > 0)
            ) {
              throw new Error(
                `powerup ${item.id} sem medalhão/duração: ${JSON.stringify(item)} / ${JSON.stringify(info.iconsExist[i])}`,
              )
            }
          } else {
            if (
              item.kind !== 'combo' ||
              item.icons?.length !== 2 ||
              !info.iconsExist[i].every(Boolean)
            ) {
              throw new Error(
                `combo ${item.id} sem par de ícones PNG: ${JSON.stringify(item)} / ${JSON.stringify(info.iconsExist[i])}`,
              )
            }
            const spec = COMBO_SPECS.find((entry) => entry.id === item.id)
            if (!spec || item.durationMs !== spec.durationMs) {
              throw new Error(
                `combo ${item.id} com duração inesperada: ${item.durationMs} (esperado ${spec?.durationMs})`,
              )
            }
            if (item.discovered !== info.discoveredCombos.includes(item.id)) {
              throw new Error(
                `combo ${item.id} discovered incoerente: ${item.discovered} vs ${JSON.stringify(info.discoveredCombos)}`,
              )
            }
          }
        }
        if (tab === 'MODES') {
          for (const label of ['NORMAL RUN', 'DAILY CHALLENGE', '2× COINS', 'NO PIT-STOP']) {
            if (!info.texts.includes(label)) {
              throw new Error(
                `texto ausente em MODES: ${JSON.stringify(label)} (textos: ${JSON.stringify(info.texts)})`,
              )
            }
          }
        } else if (tab === 'BOOSTS') {
          for (const name of [
            'SAFETY NET',
            'MAGNET',
            'POWER KICK',
            'STREAK SAVER',
            'FEVER SHOT',
            'SLOW FALL',
            'COIN DOUBLER',
          ]) {
            if (!info.texts.includes(name)) throw new Error(`nome ausente em BOOSTS: ${name}`)
          }
        } else if (tab === 'POWERUPS') {
          for (const name of [
            'MAGNET',
            'AIMED SHOT',
            'BOUNCE FLOOR',
            'SWEET SPOT',
            'FEATHER',
            'COIN TRAIL',
            'WRECKING BALL',
            'ADRENALINE',
            'GIANT BALL',
          ]) {
            if (!info.texts.includes(name)) throw new Error(`nome ausente em POWERUPS: ${name}`)
          }
        } else {
          for (const spec of COMBO_SPECS) {
            if (!info.texts.includes(spec.name)) {
              throw new Error(`nome ausente em COMBOS: ${spec.name}`)
            }
          }
          if (info.discoveredCombos.length !== 0) {
            throw new Error(
              `descobertas inesperadas antes de jogar: ${JSON.stringify(info.discoveredCombos)}`,
            )
          }
          if (info.texts.includes('✓')) {
            throw new Error('COMBOS com ✓ antes de descobrir qualquer combo')
          }
        }
        tabSummary[tab] = info.items.length
      }

      // Fecha por BACK e confirma retorno limpo ao Title (sem iniciar run).
      const back = await page.evaluate(() => {
        const guide = window.keepie?.game?.scene?.getScene('Guide')
        return guide.getGuideLayout().back
      })
      const backCenter = rectCenter(back)
      await clickWorld(canvas, backCenter.x, backCenter.y)
      await poll(
        () =>
          page.evaluate(() => {
            const game = window.keepie?.game
            return (
              game?.scene?.isActive('Guide') === false &&
              game?.scene?.isActive('Title') === true &&
              game?.scene?.isPaused('Title') === false &&
              game?.scene?.isActive('Play') === false
            )
          }),
        { timeout: TIMEOUT.play, interval: 30, label: 'BACK fecha o Guide e volta ao Title' },
      )

      return (
        `grid 344u (PLAY ${layout.play.width}×${layout.play.height} / DAILY ${layout.daily.width}×${layout.daily.height} / ` +
        `SHOP ${layout.shop.x}+${layout.shop.width}+12+${layout.guide.width} GUIDE) · ` +
        `DAILY "2× COINS" · GUIDE 4 abas MODES ${tabSummary.MODES}/BOOSTS ${tabSummary.BOOSTS}/` +
        `POWERUPS ${tabSummary.POWERUPS}/COMBOS ${tabSummary.COMBOS} · BACK → Title sem iniciar run`
      )
    })

    await runStep('DAILY: card inicia desafio diário ×2 COINS; Space/Enter no Title', async () => {
      const ready = await waitTitleReady('Title pronta para o DAILY')
      const canvas = await readCanvasBox()
      if (!canvas) throw new Error('canvas sem tamanho')
      const dailyCenter = rectCenter(ready.layout.daily)
      await clickWorld(canvas, dailyCenter.x, dailyCenter.y)

      const daily = await poll(
        () =>
          page.evaluate(() => {
            const game = window.keepie?.game
            const scene = game?.scene?.getScene('Play')
            if (!game || !scene || game.scene.isActive('Play') !== true) return null
            const snap = scene.getPowerupSnapshot?.()
            if (!snap || !scene.daily) return null
            if (snap.dailyCoinMultiplier !== 2) return null
            const banner = scene.dailyBanner
            const texts = []
            const walk = (obj) => {
              if (!obj) return
              if (typeof obj.text === 'string') texts.push(obj.text)
              if (Array.isArray(obj.list)) for (const child of obj.list) walk(child)
            }
            walk(banner)
            return {
              daily: {
                dateKey: scene.daily.dateKey,
                seed: scene.daily.seed,
                modifierId: scene.daily.modifierId,
                label: scene.daily.label,
              },
              multiplier: snap.dailyCoinMultiplier,
              bannerVisible: Boolean(banner && banner.visible !== false),
              bannerTexts: texts,
            }
          }),
        { timeout: TIMEOUT.play, interval: 30, label: 'run DAILY ativa com ×2 COINS' },
      )
      if (typeof daily.daily.dateKey !== 'string' || !daily.daily.dateKey) {
        throw new Error(`dateKey diária ausente: ${JSON.stringify(daily.daily)}`)
      }
      if (!daily.bannerVisible) throw new Error('banner DAILY invisível no HUD')
      if (!daily.bannerTexts.some((text) => text.startsWith('DAILY ·'))) {
        throw new Error(`banner DAILY sem rótulo: ${JSON.stringify(daily.bannerTexts)}`)
      }
      if (!daily.bannerTexts.includes('2× COINS')) {
        throw new Error(`banner DAILY sem selo 2× COINS: ${JSON.stringify(daily.bannerTexts)}`)
      }
      const dailyCoins = await page.evaluate(() => {
        const scene = window.keepie.game.scene.getScene('Play')
        const before = scene.coins
        const gained = scene.addCoins(1)
        return { before, gained, after: scene.coins }
      })
      if (dailyCoins.gained !== 2 || dailyCoins.after !== dailyCoins.before + 2) {
        throw new Error(`moeda deveria valer ×2 no DAILY: ${JSON.stringify(dailyCoins)}`)
      }

      // Space no Title inicia run normal (sem payload daily).
      await page.evaluate(() => {
        window.keepie?.game?.scene?.getScene('Play')?.scene?.start('Title')
      })
      await waitTitleReady('Title após sair do DAILY')
      await page.keyboard.press('Space')
      const spaceRun = await poll(
        () =>
          page.evaluate(() => {
            const game = window.keepie?.game
            const scene = game?.scene?.getScene('Play')
            if (!game || !scene || game.scene.isActive('Play') !== true) return null
            const snap = scene.getPowerupSnapshot?.()
            if (!snap) return null
            return { dailyIsNull: scene.daily == null, multiplier: snap.dailyCoinMultiplier }
          }),
        { timeout: TIMEOUT.play, interval: 30, label: 'Space inicia run normal' },
      )
      if (!spaceRun.dailyIsNull || spaceRun.multiplier !== 1) {
        throw new Error(`Space deveria iniciar run normal: ${JSON.stringify(spaceRun)}`)
      }
      const normalCoins = await page.evaluate(() => {
        const scene = window.keepie.game.scene.getScene('Play')
        const before = scene.coins
        const gained = scene.addCoins(1)
        return { before, gained, after: scene.coins }
      })
      if (normalCoins.gained !== 1 || normalCoins.after !== normalCoins.before + 1) {
        throw new Error(`moeda em run normal deveria valer ×1: ${JSON.stringify(normalCoins)}`)
      }

      // Enter no Title também inicia run normal.
      await page.evaluate(() => {
        window.keepie?.game?.scene?.getScene('Play')?.scene?.start('Title')
      })
      await waitTitleReady('Title após run normal via Space')
      await page.keyboard.press('Enter')
      const enterRun = await poll(
        () =>
          page.evaluate(() => {
            const game = window.keepie?.game
            const scene = game?.scene?.getScene('Play')
            if (!game || !scene || game.scene.isActive('Play') !== true) return null
            const snap = scene.getPowerupSnapshot?.()
            if (!snap) return null
            return { dailyIsNull: scene.daily == null, multiplier: snap.dailyCoinMultiplier }
          }),
        { timeout: TIMEOUT.play, interval: 30, label: 'Enter inicia run normal' },
      )
      if (!enterRun.dailyIsNull || enterRun.multiplier !== 1) {
        throw new Error(`Enter deveria iniciar run normal: ${JSON.stringify(enterRun)}`)
      }

      // Devolve o harness ao Title, pronto para o passo Save + PLAY.
      await page.evaluate(() => {
        window.keepie?.game?.scene?.getScene('Play')?.scene?.start('Title')
      })
      await waitTitleReady('Title pronta após os testes de DAILY/Space/Enter')

      return (
        `DAILY ${daily.daily.dateKey} · ${daily.daily.label} · snap ×${daily.multiplier} ` +
        `(moeda 1→${dailyCoins.gained}) · banner ${JSON.stringify(daily.bannerTexts.join(' | '))} · ` +
        `Space/Enter → run normal (×${spaceRun.multiplier}/${enterRun.multiplier}) · Title restaurado`
      )
    })

    await runStep('Save: loadout de teste', async () => {
      // Semeia o loadout pelo registry (o caminho de compra/equipar é coberto
      // pela loja e pela validação manual). Assim o Play já nasce com os três
      // ativáveis na barra, sem depender de moedas acumuladas.
      // W7/B7.2: o inventário tem as 7 chaves; `net: 0` aqui mantém a morte
      // direta determinística (com `net >= 1` a Safety Net salva a 1ª queda
      // e consome a carga, atrasando o passo de GAME OVER). O passo da barra
      // re-semeia `net: 1` para provar que ativar a barra não gasta passivo.
      const seeded = await page.evaluate(() => {
        const game = window.keepie?.game
        const save = game?.registry?.get('save')
        if (!game || !save) return null
        game.registry.set('save', {
          ...save,
          inventory: {
            net: 0,
            magnet: 1,
            chutao: 1,
            streak: 1,
            fever: 0,
            slow_fall: 0,
            coin_doubler: 0,
          },
          loadout: ['magnet', 'chutao', 'streak'],
        })
        return { bestMeters: save.bestMeters }
      })
      if (!seeded) throw new Error('save ausente no registry')
      return 'inventário 7 chaves (net 0 p/ morte direta) · loadout magnet/chutao/streak'
    })

    await runStep('Título: PLAY do layout inicia run normal', async () => {
      const ready = await waitTitleReady('Title pronta para o clique em PLAY')
      const canvas = await readCanvasBox()
      if (!canvas) throw new Error('canvas sem tamanho')
      const center = rectCenter(ready.layout.play)
      const point = await clickWorld(canvas, center.x, center.y)
      await sleep(TIMEOUT.titleTap)
      return (
        `clique em PLAY mundo (${center.x.toFixed(0)}, ${center.y.toFixed(0)}) → ` +
        `CSS (${point.x.toFixed(1)}, ${point.y.toFixed(1)}) · aguardado ${TIMEOUT.titleTap} ms`
      )
    })

    await runStep('Play: cena ativa e bola', async () => {
      playState = await poll(
        async () => {
          const state = await readPlayState()
          return state?.active && state.ball ? state : null
        },
        { timeout: TIMEOUT.play, interval: 40, label: 'cena Play com bola' },
      )

      const bar = await page.evaluate(() => {
        const scene = window.keepie?.game?.scene?.getScene('Play')
        return scene?.consumableBar?.visibleIds ?? null
      })
      if (!Array.isArray(bar) || bar.length !== 3) {
        throw new Error(`barra com 3 ativáveis esperada; recebi ${JSON.stringify(bar)}`)
      }

      return `bola em (${playState.ball.x.toFixed(0)}, ${playState.ball.y.toFixed(0)}) · y de tela ${(playState.ball.y - playState.cameraY).toFixed(0)} · barra ${bar.join('/')}`
    })

    await runStep('Chute: bola em queda', async () => {
      const falling = await poll(
        async () => {
          const state = await readPlayState()
          if (!state?.active || !state.ball || state.dead || state.started) return null
          return state.ball.vy > 0 ? state : null
        },
        { timeout: TIMEOUT.falling, interval: 30, label: 'bola em queda (vy > 0)' },
      )

      const { ball, canvas } = falling
      if (!canvas) throw new Error('canvas sem tamanho para calcular o clique')

      // Toca fora da janela do PERFECT (0.6r) para manter o arco normal;
      // assim a morte fica determinística e não depende do bônus do perfect.
      const worldX = ball.x + ball.r * 0.6
      const worldY = ball.y - falling.cameraY
      const x = canvas.left + (worldX / WORLD_WIDTH) * canvas.width
      const y = canvas.top + (worldY / WORLD_HEIGHT) * canvas.height

      await page.mouse.click(x, y)

      const kicked = await poll(
        async () => {
          const state = await readPlayState()
          return state?.started && state.ball && state.ball.vy < 0 ? state : null
        },
        { timeout: TIMEOUT.kick, interval: 25, label: 'chute registrado (started + vy < 0)' },
      )

      return `clique em (${x.toFixed(1)}, ${y.toFixed(1)}) · vy ${ball.vy.toFixed(0)} → ${kicked.ball.vy.toFixed(0)} u/s`
    })

    await runStep('Morte, retry pronto e save', async () => {
      const dead = await poll(
        async () => {
          const state = await readPlayState()
          return state?.dead ? state : null
        },
        { timeout: TIMEOUT.death, interval: 100, label: 'morte da bola' },
      )

      const ready = await poll(
        async () => {
          const state = await readPlayState()
          return state?.retryReady ? state : null
        },
        { timeout: TIMEOUT.retryReady, interval: 50, label: 'retryReady' },
      )

      const save = await poll(
        () =>
          page.evaluate(() => {
            const raw = localStorage.getItem('keepie.save')
            if (!raw) return null
            try {
              const parsed = JSON.parse(raw)
              return Number.isFinite(parsed?.bestMeters) ? parsed : null
            } catch {
              return null
            }
          }),
        { timeout: TIMEOUT.save, interval: 50, label: 'save em localStorage' },
      )

      if (save.bestMeters < 0) {
        throw new Error(`save inválido: bestMeters=${save.bestMeters}`)
      }

      const death = await readDeathState()
      if (!death?.overlayActive) throw new Error('overlay do GAME OVER ausente ou invisível')
      if (!(death.overlayDepth >= 120)) {
        throw new Error(`GAME OVER abaixo do HUD: depth=${death.overlayDepth}`)
      }
      const summary = death.summary
      if (!summary) throw new Error('deathSummary ausente no GAME OVER')
      if (
        !death.dim ||
        death.dim.width !== WORLD_WIDTH ||
        death.dim.height !== WORLD_HEIGHT ||
        death.dim.alpha !== 1 ||
        (death.dim.fillAlpha !== null && death.dim.fillAlpha !== 1)
      ) {
        throw new Error(`dim do GAME OVER não é opaco 540×1080: ${JSON.stringify(death.dim)}`)
      }
      if (summary.title !== 'GAME OVER' && summary.title !== 'NEW BEST!') {
        throw new Error(`título inesperado do GAME OVER: ${JSON.stringify(summary.title)}`)
      }
      if (summary.isBest !== (summary.title === 'NEW BEST!')) {
        throw new Error(`título/delta incoerentes: title=${summary.title} isBest=${summary.isBest}`)
      }
      if (!/^\d+ m$/.test(summary.altitude)) {
        throw new Error(`altitude inválida no GAME OVER: ${JSON.stringify(summary.altitude)}`)
      }
      if (summary.isBest) {
        if (!/^NEW BEST! \+\d+ m$/.test(summary.delta)) {
          throw new Error(`delta de novo recorde inválido: ${JSON.stringify(summary.delta)}`)
        }
      } else if (!/^\d+ m from your best!$/.test(summary.delta)) {
        throw new Error(`delta de comparação inválido: ${JSON.stringify(summary.delta)}`)
      }
      // Sem Pit-Stop nesta morte: resumo simples (`+N COINS` + `BANK N`).
      if (!/^\+\d+ COINS$/.test(summary.coins)) {
        throw new Error(`linha de moedas inválida: ${JSON.stringify(summary.coins)}`)
      }
      if (summary.coinSubline && !/^BANK \d+$/.test(summary.coinSubline)) {
        throw new Error(`sublinha de banco inválida: ${JSON.stringify(summary.coinSubline)}`)
      }
      const coinSummary = summary.coinSummary
      if (
        !coinSummary ||
        !Number.isInteger(coinSummary.earned) ||
        !Number.isInteger(coinSummary.spent) ||
        !Number.isInteger(coinSummary.net) ||
        !Number.isInteger(coinSummary.finalBank) ||
        coinSummary.earned < 0 ||
        coinSummary.spent < 0 ||
        coinSummary.finalBank < 0 ||
        coinSummary.net !== coinSummary.earned - coinSummary.spent
      ) {
        throw new Error(`resumo financeiro inválido: ${JSON.stringify(coinSummary)}`)
      }
      if (coinSummary.spent !== 0) {
        throw new Error(`morte sem Pit-Stop deveria ter spent=0: ${JSON.stringify(coinSummary)}`)
      }
      const expectedSubline = `BANK ${coinSummary.finalBank}`
      if (summary.coinSubline !== expectedSubline) {
        throw new Error(
          `sublinha de banco divergente: ${JSON.stringify(summary.coinSubline)}; esperava ${JSON.stringify(expectedSubline)}`,
        )
      }
      if (summary.coins !== `+${coinSummary.earned} COINS`) {
        throw new Error(
          `linha de moedas divergente: ${JSON.stringify(summary.coins)}; esperava +${coinSummary.earned} COINS`,
        )
      }
      if (summary.missionBonus && !/^\+\d+ mission bonus$/.test(summary.missionBonus)) {
        throw new Error(`bônus de missão inválido: ${JSON.stringify(summary.missionBonus)}`)
      }
      if (!Array.isArray(summary.missions) || summary.missions.length !== 3) {
        throw new Error(`esperava 3 missões no GAME OVER; recebi ${summary.missions?.length}`)
      }
      const badMission = summary.missions.find(
        (mission) =>
          !mission.id ||
          !mission.title ||
          !(mission.target > 0) ||
          !(mission.reward > 0) ||
          !(mission.progress >= 0) ||
          mission.progress > mission.target ||
          typeof mission.completed !== 'boolean',
      )
      if (badMission) {
        throw new Error(`missão inválida no GAME OVER: ${JSON.stringify(badMission)}`)
      }
      for (const mission of summary.missions) {
        if (!death.texts.includes(`${mission.progress}/${mission.target}`)) {
          throw new Error(`progresso da missão ausente: ${mission.progress}/${mission.target}`)
        }
        if (!death.texts.includes(`+${mission.reward}`)) {
          throw new Error(`recompensa da missão ausente: +${mission.reward}`)
        }
      }
      if (!summary.progress?.label || !/^\d+\/\d+/.test(summary.progress?.value ?? '')) {
        throw new Error(`barra de progresso inválida: ${JSON.stringify(summary.progress)}`)
      }
      if (
        !(summary.progress.ratio >= 0) ||
        !(summary.progress.ratio <= 1)
      ) {
        throw new Error(`razão da barra fora de 0..1: ${summary.progress.ratio}`)
      }
      for (const key of ['maxStreak', 'perfects', 'clutch']) {
        if (!Number.isInteger(summary.stats?.[key]) || summary.stats[key] < 0) {
          throw new Error(`micro-estatística ${key} inválida: ${summary.stats?.[key]}`)
        }
      }
      const expectedBadge = save.totalCoins >= 60
      if (death.badgeVisible !== expectedBadge || summary.badgeVisible !== expectedBadge) {
        throw new Error(
          `badge SHOP incoerente com totalCoins=${save.totalCoins}: cena=${death.badgeVisible} summary=${summary.badgeVisible}`,
        )
      }
      if (death.texts.includes('!') !== expectedBadge) {
        throw new Error(
          `texto do badge divergente (badge=${expectedBadge}, textos=${JSON.stringify(death.texts)})`,
        )
      }
      for (const label of [
        summary.title,
        summary.altitude,
        summary.delta,
        summary.coins,
        ...(summary.coinSubline ? [summary.coinSubline] : []),
        ...(summary.missionBonus ? [summary.missionBonus] : []),
        summary.progress.label,
        summary.progress.value,
        'MISSIONS',
        'MAX STREAK',
        'PERFECTS',
        'CLUTCH',
        'PLAY AGAIN',
        'SHOP',
      ]) {
        if (!death.texts.includes(label)) {
          throw new Error(`texto ausente no overlay do GAME OVER: ${JSON.stringify(label)}`)
        }
      }
      if (summary.playAgainLabel !== 'PLAY AGAIN' || summary.shopLabel !== 'SHOP') {
        throw new Error('labels dos botões divergentes')
      }
      const inside = (rect) =>
        rect &&
        rect.x >= 0 &&
        rect.y >= 0 &&
        rect.x + rect.width <= WORLD_WIDTH &&
        rect.y + rect.height <= WORLD_HEIGHT
      if (!inside(death.playAgainRect)) {
        throw new Error(`PLAY AGAIN fora da tela: ${JSON.stringify(death.playAgainRect)}`)
      }
      if (!inside(death.shopRect)) {
        throw new Error(`SHOP fora da tela: ${JSON.stringify(death.shopRect)}`)
      }
      const overlaps =
        death.playAgainRect.x < death.shopRect.x + death.shopRect.width &&
        death.shopRect.x < death.playAgainRect.x + death.playAgainRect.width &&
        death.playAgainRect.y < death.shopRect.y + death.shopRect.height &&
        death.shopRect.y < death.playAgainRect.y + death.playAgainRect.height
      if (overlaps) throw new Error('botões PLAY AGAIN e SHOP sobrepostos')

      return (
        `${dead.meters.toFixed(1)} m · retryReady=${ready.retryReady} · ${summary.title} · ` +
        `${summary.altitude} · ${summary.delta} · ` +
        `${summary.coins}${summary.coinSubline ? ` / ${summary.coinSubline}` : ''}${summary.missionBonus ? ` (${summary.missionBonus})` : ''} · ` +
        `${summary.progress.label} ${summary.progress.value} · 3 missões · ` +
        `badge=${death.badgeVisible ? 'on' : 'off'} (totalCoins ${save.totalCoins}) · save bestMeters=${save.bestMeters}`
      )
    })

    await runStep('Retry: PLAY AGAIN reinicia limpo', async () => {
      const death = await readDeathState()
      if (!death?.overlayActive) throw new Error('GAME OVER não está visível para o retry')
      if (!death.canvas) throw new Error('canvas sem tamanho no GAME OVER')
      const playRect = death.playAgainRect
      if (!playRect) throw new Error('deathPlayAgainRect ausente')

      const worldX = playRect.x + playRect.width / 2
      const worldY = playRect.y + playRect.height / 2
      const x = death.canvas.left + (worldX / WORLD_WIDTH) * death.canvas.width
      const y = death.canvas.top + (worldY / WORLD_HEIGHT) * death.canvas.height
      await page.mouse.click(x, y)

      const retried = await poll(
        async () =>
          page.evaluate(() => {
            const scene = window.keepie?.game?.scene?.getScene('Play')
            if (!scene || scene.scene?.isActive?.() !== true) return null
            const clean =
              scene.dead === false &&
              scene.retryReady === false &&
              scene.started === false &&
              scene.coins === 0 &&
              scene.bankedRunCoins === 0 &&
              scene.pitStopSpentCoins === 0 &&
              scene.deathOverlay == null &&
              scene.deathSummary == null &&
              scene.deathBadgeVisible === false &&
              scene.deathMissionResults.length === 0 &&
              scene.deathMissionResolution == null &&
              scene.missionBonusCoins === 0 &&
              scene.runStats?.maxStreak === 0 &&
              scene.runStats?.perfects === 0 &&
              scene.runStats?.clutchKicks === 0 &&
              scene.runStats?.volleys === 0 &&
              scene.runStats?.bankShots === 0 &&
              scene.runStats?.shatters === 0 &&
              scene.runStats?.goals === 0 &&
              scene.deathShopRect?.width === 0 &&
              scene.deathShopRect?.height === 0 &&
              scene.deathPlayAgainRect?.width === 0 &&
              scene.deathPlayAgainRect?.height === 0 &&
              scene.deathCopyRect?.width === 0 &&
              scene.deathCopyRect?.height === 0
            return clean
              ? {
                  started: scene.started,
                  coins: scene.coins,
                  retryReady: scene.retryReady,
                }
              : null
          }),
        { timeout: TIMEOUT.retry, interval: 25, label: 'retry via PLAY AGAIN (estado limpo)' },
      )

      return (
        `clique em PLAY AGAIN (${worldX.toFixed(0)}, ${worldY.toFixed(0)}) · ` +
        `dead=false · overlay/estado limpos · started=${retried.started} · coins=${retried.coins}`
      )
    })

    await runStep('Estamina: 4 toques esgotam, bloqueia e recupera', async () => {
      // Congela spawners, gols e morte como o passo da barra. Física e câmera
      // também ficam paradas: os cliques são reais, então a bola precisa estar
      // exatamente em (270, 600) do mundo para o toque ser válido.
      const setup = await page.evaluate(() => {
        const scene = window.keepie?.game?.scene?.getScene('Play')
        if (!scene) return null

        scene.spawner.update = () => []
        scene.interactiveSpawner.update = () => []
        scene.goalSpawner.update = () => null
        for (const obstacle of scene.obstacles) obstacle.destroy()
        scene.obstacles = []
        for (const item of scene.interactives) item.destroy()
        scene.interactives = []
        for (const goal of scene.goals) goal.destroy()
        scene.goals = []
        scene.die = () => {}
        scene.updateCamera = () => {}
        scene.stepPhysics = () => {}
        scene.started = true
        scene.streak.reset()
        scene.stamina.reset()
        scene.ball.x = 270
        scene.ball.y = 600
        scene.ball.vx = 0
        scene.ball.vy = 0
        scene.arcApexY = 600
        scene.cameraY = 0
        scene.bufferedTap = null
        scene.cameras.main.setScroll(0, 0)

        const rect = document.querySelector('#game-root canvas')?.getBoundingClientRect()
        const canvas =
          rect && rect.width > 0
            ? { left: rect.left, top: rect.top, width: rect.width, height: rect.height }
            : null
        return { canvas, max: scene.stamina.max, recoverMs: scene.stamina.recoverMs }
      })
      if (!setup) throw new Error('cena Play ausente')
      if (!setup.canvas) throw new Error('canvas sem tamanho')

      const toCss = (worldX, worldY) => ({
        x: setup.canvas.left + (worldX / WORLD_WIDTH) * setup.canvas.width,
        y: setup.canvas.top + (worldY / WORLD_HEIGHT) * setup.canvas.height,
      })
      const point = toCss(270, 600)
      const place = (worldY = 600) =>
        page.evaluate((y) => {
          const scene = window.keepie.game.scene.getScene('Play')
          scene.ball.x = 270
          scene.ball.y = y
          scene.ball.vx = 0
          scene.ball.vy = 0
          scene.arcApexY = y
          scene.cameraY = 0
          scene.bufferedTap = null
          scene.cameras.main.setScroll(0, 0)
        }, worldY)
      const read = () =>
        page.evaluate(() => {
          const scene = window.keepie.game.scene.getScene('Play')
          return {
            exhausted: scene.stamina.exhausted,
            value: scene.stamina.value,
            max: scene.stamina.max,
            recoverElapsed: scene.stamina.recoverElapsed,
            streak: scene.streak.count,
            vy: scene.ball.vy,
            overlayAlpha: scene.exhaustOverlay.alpha,
            overlayVisible: scene.exhaustOverlay.visible,
            label: scene.staminaBar.label.text,
            streakHud: scene.streakText.text,
            savePopup: scene.children.list.some((obj) => obj?.text === 'SAVE!'),
          }
        })

      for (let i = 0; i < 4; i += 1) {
        await place()
        await page.mouse.click(point.x, point.y)
        if (i < 3) await sleep(60)
      }

      const spent = await read()
      if (!spent.exhausted) throw new Error(`4 chutes não esgotaram: ${JSON.stringify(spent)}`)
      if (spent.value > 10) throw new Error(`barra não zerou: ${spent.value.toFixed(1)}`)
      if (spent.streak !== 4) throw new Error(`streak ${spent.streak}; esperava 4`)
      if (!spent.streakHud.includes('NICE') || !spent.streakHud.includes('+2.0%')) {
        throw new Error(`HUD do streak sem NICE/+2.0%: "${spent.streakHud}"`)
      }
      if (!spent.label.includes('EXHAUSTED')) {
        throw new Error(`rótulo da barra: "${spent.label}"`)
      }

      // Safeguard de emergência (B2.1): ainda exausto (recuperação em
      // andamento), a bola em y=820/1080 ≈ 0.759 (>= 0.70) libera o chute
      // sem resetar a recarga e mostra o popup SAVE!.
      const beforeEmergency = await read()
      if (!beforeEmergency.exhausted) {
        throw new Error('exaustão terminou antes do teste do safeguard de emergência')
      }
      const emergencyPoint = toCss(270, 820)
      await place(820)
      await page.mouse.click(emergencyPoint.x, emergencyPoint.y)
      const emergency = await poll(
        async () => {
          const state = await read()
          return state.vy < -100 ? state : null
        },
        { timeout: TIMEOUT.kick, interval: 20, label: 'chute liberado pelo safeguard (vy < -100)' },
      )
      if (!emergency.exhausted) {
        throw new Error('safeguard de emergência encerrou a exaustão')
      }
      if (emergency.recoverElapsed + 1 < beforeEmergency.recoverElapsed) {
        throw new Error(
          `safeguard resetou a recuperação: ${beforeEmergency.recoverElapsed.toFixed(0)} → ${emergency.recoverElapsed.toFixed(0)} ms`,
        )
      }
      if (emergency.value + 0.5 < beforeEmergency.value) {
        throw new Error(
          `safeguard zerou a barra em recuperação: ${beforeEmergency.value.toFixed(1)} → ${emergency.value.toFixed(1)}`,
        )
      }
      if (emergency.streak !== beforeEmergency.streak + 1) {
        throw new Error(
          `chute de emergência não contou no streak: ${beforeEmergency.streak} → ${emergency.streak}`,
        )
      }
      if (!emergency.savePopup) {
        throw new Error('popup SAVE! ausente no chute de emergência')
      }

      // O tween do cinza dura 180 ms: mede depois de assentar, não no 1º frame.
      await sleep(250)
      const faded = await poll(
        async () => {
          const state = await read()
          return state.exhausted && state.overlayAlpha > 0.1 ? state : null
        },
        { timeout: TIMEOUT.stamina, interval: 40, label: 'overlay cinza na exaustão' },
      )
      if (!faded.overlayVisible) throw new Error('overlay cinza não ficou visível')

      // 5º clique: não compute chute, não mexe no streak, não gasta Chutão.
      await place()
      const beforeStreak = (await read()).streak
      await page.mouse.click(point.x, point.y)
      const blocked = await read()
      if (!blocked.exhausted) throw new Error('5º clique encerrou a exaustão')
      if (blocked.streak !== beforeStreak) {
        throw new Error(`toque bloqueado mudou o streak: ${beforeStreak} → ${blocked.streak}`)
      }
      if (blocked.vy !== 0) throw new Error(`toque bloqueado alterou vy: ${blocked.vy}`)

      await sleep(setup.recoverMs + 400)
      const recovered = await poll(
        async () => {
          const state = await read()
          return !state.exhausted &&
            state.value >= state.max - 0.5 &&
            state.overlayAlpha < 0.02 &&
            !state.overlayVisible &&
            state.label === 'STAMINA'
            ? state
            : null
        },
        {
          timeout: TIMEOUT.staminaRecover,
          interval: 50,
          label: 'barra cheia e overlay limpo após a recarga',
        },
      )
      if (recovered.value !== recovered.max) {
        throw new Error(`recarga incompleta: ${recovered.value.toFixed(1)}/${recovered.max}`)
      }

      // Deixa o cenário limpo para o passo seguinte da barra de ativáveis.
      await page.evaluate(() => {
        const scene = window.keepie.game.scene.getScene('Play')
        scene.stamina.reset()
        scene.streak.reset()
      })

      return (
        `4 chutes → 0/${setup.max} · streak ${spent.streak} (${spent.streakHud}) · ` +
        `cinza α ${faded.overlayAlpha.toFixed(2)} · 5º toque sem streak/vy · ` +
        `emergência y=820→chute vy ${emergency.vy.toFixed(0)} + SAVE! sem resetar recarga · ` +
        `recarga ${setup.recoverMs}ms`
      )
    })

    await runStep('Barra: ativáveis gastam a carga', async () => {
      // O save semeado antes do primeiro toque volta no retry. Congela spawners
      // e a morte para medir só a barra, sem o passo depender da física da run.
      const setup = await page.evaluate(() => {
        const scene = window.keepie?.game?.scene?.getScene('Play')
        if (!scene) return null

        scene.spawner.update = () => []
        scene.interactiveSpawner.update = () => []
        scene.goalSpawner.update = () => null
        for (const obstacle of scene.obstacles) obstacle.destroy()
        scene.obstacles = []
        for (const item of scene.interactives) item.destroy()
        scene.interactives = []
        for (const goal of scene.goals) goal.destroy()
        scene.goals = []
        scene.die = () => {}
        // O passo da estamina congelou a câmera; aqui o zoom do voo precisa
        // voltar a rodar (a física continua congelada para o chute determinístico).
        delete scene.updateCamera
        scene.started = true
        scene.startY = 0
        scene.minY = 0
        scene.ball.x = 270
        scene.ball.y = 620
        scene.ball.vx = 0
        scene.ball.vy = 0
        scene.arcApexY = 620
        scene.cameraY = 0
        scene.cameras.main.setScroll(0, 0)

        // W7: o seed inicial deixa net=0 para a morte direta; aqui a Safety Net
        // volta com 1 carga para provar que ativar a barra não gasta passivo.
        const registry = window.keepie?.game?.registry
        const save = registry?.get('save')
        if (registry && save) {
          registry.set('save', {
            ...save,
            inventory: { ...save.inventory, net: 1 },
          })
        }

        const slotIcons = {}
        for (const id of ['magnet', 'chutao', 'streak', 'fever', 'slow_fall']) {
          const slot = scene.consumableBar?.slots?.get(id)
          slotIcons[id] = Boolean(
            slot?.container?.list?.some((child) => child?.texture?.key === `keepie-icon-${id}`),
          )
        }

        const rect = document.querySelector('#game-root canvas')?.getBoundingClientRect()
        const canvas =
          rect && rect.width > 0
            ? { left: rect.left, top: rect.top, width: rect.width, height: rect.height }
            : null
        return {
          bar: [...scene.consumableBar.visibleIds],
          runItems: [...scene.runItems],
          slotIcons,
          canvas,
        }
      })
      if (!setup) throw new Error('cena Play ausente')
      if (!setup.canvas) throw new Error('canvas sem tamanho')
      if (setup.bar.join(',') !== 'magnet,chutao,streak') {
        throw new Error(`barra inicial ${JSON.stringify(setup.bar)}; esperava magnet,chutao,streak`)
      }
      if (setup.runItems.join(',') !== 'magnet,chutao,streak') {
        throw new Error(`runItems ${JSON.stringify(setup.runItems)}; esperava os três ativáveis`)
      }
      for (const id of setup.bar) {
        if (!setup.slotIcons?.[id]) {
          throw new Error(`slot ${id} da barra não usa a textura PNG keepie-icon-${id}`)
        }
      }

      const toCss = (worldX, worldY) => ({
        x: setup.canvas.left + (worldX / WORLD_WIDTH) * setup.canvas.width,
        y: setup.canvas.top + (worldY / WORLD_HEIGHT) * setup.canvas.height,
      })
      const slotX = (id) =>
        page.evaluate(
          (slotId) =>
            window.keepie?.game?.scene?.getScene('Play')?.consumableBar?.slots?.get(slotId)
              ?.container?.x ?? null,
          id,
        )
      const readSave = () =>
        page.evaluate(() => {
          const raw = localStorage.getItem('keepie.save')
          if (!raw) return null
          try {
            return JSON.parse(raw)
          } catch {
            return null
          }
        })
      const tapSlot = async (id) => {
        const x = await slotX(id)
        if (!Number.isFinite(x)) throw new Error(`slot ${id} não encontrado na barra`)
        const point = toCss(x, 1002)
        await page.mouse.click(point.x, point.y)
      }

      // 1) Magnet: o toque liga o efeito e gasta a unidade na hora.
      await tapSlot('magnet')
      const magnet = await poll(
        async () => {
          const state = await page.evaluate(() => {
            const scene = window.keepie?.game?.scene?.getScene('Play')
            return scene
              ? {
                  remaining: Math.round(scene.magnetEndsAt - scene.time.now),
                  bar: [...scene.consumableBar.visibleIds],
                }
              : null
          })
          if (!state || state.remaining <= 0) return null
          const save = await readSave()
          if (!save || save.inventory?.magnet !== 0) return null
          return { ...state, save }
        },
        { timeout: TIMEOUT.bar, interval: 40, label: 'Magnet ativo e unidade gasta' },
      )
      if (magnet.bar.includes('magnet')) throw new Error('Magnet continuou na barra depois de ativar')
      if (magnet.save.inventory.net !== 1) throw new Error('Safety Net foi gasta sem salvar a bola')

      // 2) Power Kick: ativa, arma e o próximo chute válido sai a 3025 u/s.
      await tapSlot('chutao')
      await poll(
        () =>
          page.evaluate(() => {
            const scene = window.keepie?.game?.scene?.getScene('Play')
            const save = window.keepie?.game?.registry?.get('save')
            return Boolean(scene?.chutaoArmed && save?.inventory?.chutao === 0)
          }),
        { timeout: TIMEOUT.bar, interval: 40, label: 'Power Kick armado e unidade gasta' },
      )
      const armedBar = await page.evaluate(() => [
        ...window.keepie.game.scene.getScene('Play').consumableBar.visibleIds,
      ])
      if (!armedBar.includes('chutao')) throw new Error('anel do Power Kick sumiu antes do chute')

      const kick = await page.evaluate(() => {
        const scene = window.keepie.game.scene.getScene('Play')
        // Bola fora do centro: se a âncora voltar a seguir a bola, o teste pega.
        scene.ball.x = 430
        scene.ball.y = 640
        scene.ball.vx = 0
        scene.ball.vy = 900
        scene.arcApexY = 300
        scene.bufferedTap = null
        scene.handleTap(450, 640)
        return {
          speed: Math.round(Math.hypot(scene.ball.vx, scene.ball.vy)),
          armed: scene.chutaoArmed,
          bar: [...scene.consumableBar.visibleIds],
        }
      })
      if (kick.armed) throw new Error('Power Kick continuou armado depois do chute')
      if (kick.bar.includes('chutao')) throw new Error('Power Kick continuou na barra depois do chute')
      if (kick.speed < 3015 || kick.speed > 3035) {
        throw new Error(`chute do Power Kick a ${kick.speed} u/s; esperava ~3025`)
      }

      // O chute forte abre o recuo do conteúdo rápido; a física está congelada,
      // então vy fica negativo e a fase `open` segura o recuo. A câmera fica em
      // 1 e o HUD não mexe. No ápice (vy >= 0) o zoom fecha sem esperar a bola
      // descer perto da zona de toque.
      await sleep(450)
      const wide = await page.evaluate(() => {
        const scene = window.keepie.game.scene.getScene('Play')
        return {
          zoom: scene.zoom,
          contentScale: scene.contentFront.scaleX,
          backScale: scene.contentBack.scaleX,
          cameraZoom: scene.cameras.main.zoom,
          anchorX: scene.contentFront.x,
          anchorY: scene.contentFront.y,
          cameraY: scene.cameraY,
          ballX: scene.ball.x,
        }
      })
      if (!(wide.zoom < 0.91)) {
        throw new Error(`zoom aberto esperado (<0.91); recebi ${wide.zoom.toFixed(4)}`)
      }
      if (wide.ballX < 400) {
        throw new Error(`a bola deveria estar fora do centro para o teste da âncora; x=${wide.ballX}`)
      }
      const expectedAnchorX = (WORLD_WIDTH / 2) * (1 - wide.zoom)
      const expectedAnchorY = (wide.cameraY + WORLD_HEIGHT / 2) * (1 - wide.zoom)
      if (Math.abs(wide.anchorX - expectedAnchorX) >= 1e-6) {
        throw new Error(
          `âncora X seguiu a bola em vez do centro: ${wide.anchorX.toFixed(3)} vs ${expectedAnchorX.toFixed(3)}`,
        )
      }
      if (Math.abs(wide.anchorY - expectedAnchorY) >= 1e-6) {
        throw new Error(
          `âncora Y fora do centro da tela: ${wide.anchorY.toFixed(3)} vs ${expectedAnchorY.toFixed(3)}`,
        )
      }
      if (Math.abs(wide.contentScale - wide.zoom) >= 1e-6) {
        throw new Error(
          `contentFront não acompanhou o zoom: ${wide.contentScale.toFixed(4)} vs ${wide.zoom.toFixed(4)}`,
        )
      }
      if (Math.abs(wide.backScale - wide.zoom) >= 1e-6) {
        throw new Error(
          `contentBack não acompanhou o zoom: ${wide.backScale.toFixed(4)} vs ${wide.zoom.toFixed(4)}`,
        )
      }
      if (wide.cameraZoom !== 1) {
        throw new Error(`a câmera não pode dar zoom; recebi ${wide.cameraZoom.toFixed(4)}`)
      }

      // Força o ápice/queda: a fase passa a `closing` e o zoom volta a 1.
      // Espera por condição (em vez de sleep fixo) até o zoom passar de 0,995,
      // o que garante margem para a validação > 0,99 mesmo com frames lentos.
      await page.evaluate(() => {
        const scene = window.keepie.game.scene.getScene('Play')
        scene.ball.vy = 900
      })
      const zoomBack = await poll(
        () =>
          page.evaluate(() => {
            const zoom = window.keepie?.game?.scene?.getScene('Play')?.zoom
            return Number.isFinite(zoom) && zoom > 0.995 ? zoom : null
          }),
        { timeout: TIMEOUT.zoomClose, interval: 50, label: 'zoom fecha até >0.995 no ápice' },
      )
      if (!(zoomBack > 0.99)) {
        throw new Error(`zoom não voltou ao normal (>0.99); recebi ${zoomBack.toFixed(4)}`)
      }

      // Uma subida forçada sem chute novo não pode reabrir: `closing` não volta
      // a `open` só porque vy ficou negativo de novo. Dá tempo para o jogo
      // processar vários frames e confere que o zoom segue fechado.
      await page.evaluate(() => {
        const scene = window.keepie.game.scene.getScene('Play')
        scene.ball.vy = -900
      })
      await sleep(300)
      const zoomAfterFakeRise = await page.evaluate(() => {
        const zoom = window.keepie?.game?.scene?.getScene('Play')?.zoom
        return Number.isFinite(zoom) ? zoom : -1
      })
      if (!(zoomAfterFakeRise > 0.99)) {
        throw new Error(
          `zoom reabriu sem chute (>0.99 esperado); recebi ${zoomAfterFakeRise.toFixed(4)}`,
        )
      }

      // 3) Streak Saver: ativa e o próximo whiff não zera o streak.
      await tapSlot('streak')
      await poll(
        () =>
          page.evaluate(() => {
            const scene = window.keepie?.game?.scene?.getScene('Play')
            const save = window.keepie?.game?.registry?.get('save')
            return Boolean(scene?.streakSaverArmed && save?.inventory?.streak === 0)
          }),
        { timeout: TIMEOUT.bar, interval: 40, label: 'Streak Saver armado e unidade gasta' },
      )
      const streak = await page.evaluate(() => {
        const scene = window.keepie.game.scene.getScene('Play')
        scene.streak.registerKick()
        scene.streak.registerKick()
        scene.streak.registerKick()
        const before = scene.streak.count
        scene.registerWhiff()
        return {
          before,
          after: scene.streak.count,
          armed: scene.streakSaverArmed,
          bar: [...scene.consumableBar.visibleIds],
        }
      })
      if (streak.after !== streak.before) {
        throw new Error(`whiff quebrou o streak protegido: ${streak.before} → ${streak.after}`)
      }
      if (streak.armed) throw new Error('Streak Saver continuou armado depois do whiff')
      if (streak.bar.length > 0) {
        throw new Error(`barra deveria esvaziar; ainda tem ${streak.bar.join(',')}`)
      }

      const finalSave = await poll(
        async () => {
          const save = await readSave()
          const usedUp =
            save?.inventory?.magnet === 0 &&
            save?.inventory?.chutao === 0 &&
            save?.inventory?.streak === 0
          return usedUp ? save : null
        },
        { timeout: TIMEOUT.bar, interval: 40, label: 'consumo persistido no save' },
      )
      if (finalSave.inventory.net !== 1) throw new Error('Safety Net passiva foi consumida')
      if (finalSave.loadout.length !== 0) {
        throw new Error(`loadout deveria esvaziar; ficou ${JSON.stringify(finalSave.loadout)}`)
      }

      return (
        `Magnet ${magnet.remaining} ms · Power Kick ${kick.speed} u/s · ` +
        `conteúdo ×${wide.zoom.toFixed(3)}→${zoomBack.toFixed(3)} ` +
        `(âncora ${wide.anchorX.toFixed(1)}, subida falsa ${zoomAfterFakeRise.toFixed(3)}, câmera ${wide.cameraZoom}) · ` +
        `streak ${streak.before}→${streak.after} · net intacta`
      )
    })

    await runStep('Pit-Stop: 1000 m abre, compra magnet e CONTINUE retoma o saque', async () => {
      // Run normal ativa com run coins (60) e saldo controlado (1000). O
      // cruzamento de 1000 m é REAL: `minY` desloca 20000 px (20 px/m) e o
      // update do PlayScene chama checkCheckpoint → openPitStop(1000).
      const setup = await page.evaluate(() => {
        const game = window.keepie?.game
        const scene = game?.scene?.getScene('Play')
        const save = game?.registry?.get('save')
        if (!game || !scene || !save) return null

        scene.spawner.update = () => []
        scene.interactiveSpawner.update = () => []
        scene.goalSpawner.update = () => null
        for (const obstacle of scene.obstacles) obstacle.destroy()
        scene.obstacles = []
        for (const item of scene.interactives) item.destroy()
        scene.interactives = []
        for (const goal of scene.goals) goal.destroy()
        scene.goals = []
        scene.die = () => {}
        scene.stepPhysics = () => {}
        // Sem filler coins no retorno: o Magnet do passo da barra ainda está
        // ativo e puxaria uma moeda do piso de densidade, mudando `coins`.
        scene.fillerAt = Number.POSITIVE_INFINITY

        const seeded = {
          ...save,
          totalCoins: 1000,
          inventory: {
            net: 0,
            magnet: 0,
            chutao: 0,
            streak: 0,
            fever: 0,
            slow_fall: 0,
            coin_doubler: 0,
          },
          loadout: [],
        }
        game.registry.set('save', seeded)

        scene.dead = false
        scene.started = true
        scene.aiming = false
        scene.serveMode = false
        scene.coins = 60
        scene.completedCheckpoints = 0
        scene.bankedRunCoins = 0
        scene.pitStopSpentCoins = 0
        scene.pitStopOpen = false
        scene.pitStopMilestone = 0
        scene.pitStopCheckpointIndex = 0
        scene.startY = 0
        // 1000 m = 20000 px a 20 px/m; updateAltitude cruza o marco sozinho.
        scene.minY = -20000

        const rect = document.querySelector('#game-root canvas')?.getBoundingClientRect()
        const canvas =
          rect && rect.width > 0
            ? { left: rect.left, top: rect.top, width: rect.width, height: rect.height }
            : null
        return {
          canvas,
          daily: scene.daily ?? null,
          coins: scene.coins,
          totalCoins: seeded.totalCoins,
        }
      })
      if (!setup) throw new Error('cena Play ou save ausente')
      if (!setup.canvas) throw new Error('canvas sem tamanho')
      if (setup.daily !== null) throw new Error('run deveria ser normal (daily === null)')

      const toCss = (worldX, worldY) => ({
        x: setup.canvas.left + (worldX / WORLD_WIDTH) * setup.canvas.width,
        y: setup.canvas.top + (worldY / WORLD_HEIGHT) * setup.canvas.height,
      })

      const opened = await poll(
        () =>
          page.evaluate(() => {
            const game = window.keepie?.game
            const play = game?.scene?.getScene('Play')
            const pit = game?.scene?.getScene('PitStop')
            const playSnap = play?.getPitStopSnapshot?.()
            const pitActive = pit?.scene?.isActive?.() === true
            const pitSnap = pitActive ? pit.getSnapshot?.() : null
            const save = game?.registry?.get('save') ?? null
            const playPaused = play?.scene?.isPaused?.() === true
            if (!playSnap || !pitActive || !pitSnap || !save) return null
            if (!playSnap.pitStopOpen) return null
            if (playSnap.pitStopMilestone !== 1000) return null
            if (pitSnap.milestone !== 1000 || pitSnap.cards?.length !== 7) return null
            return {
              playSnap,
              pitSnap,
              playPaused,
              save: {
                totalCoins: save.totalCoins,
                inventory: save.inventory,
                loadout: save.loadout,
              },
            }
          }),
        { timeout: TIMEOUT.play, interval: 40, label: 'Pit-Stop ativo em 1000 m (cruzamento real)' },
      )

      const expectedCards = {
        net: 155,
        magnet: 95,
        chutao: 125,
        streak: 75,
        fever: 175,
        slow_fall: 90,
        coin_doubler: 250,
      }
      const expectedIds = [
        'net',
        'magnet',
        'chutao',
        'streak',
        'fever',
        'slow_fall',
        'coin_doubler',
      ]
      const passiveIds = ['net', 'coin_doubler']

      if (!opened.playPaused) throw new Error('a cena Play deveria estar pausada com o Pit-Stop aberto')
      if (opened.playSnap.completedCheckpoints !== 0) {
        throw new Error(`completedCheckpoints deveria ser 0 com o overlay aberto: ${opened.playSnap.completedCheckpoints}`)
      }
      if (opened.playSnap.coins !== 60 || opened.playSnap.bankedRunCoins !== 60) {
        throw new Error(
          `carteira da run dessincronizada: coins=${opened.playSnap.coins} banked=${opened.playSnap.bankedRunCoins}`,
        )
      }
      if (opened.playSnap.bankedRunCoins !== opened.playSnap.coins) {
        throw new Error('bankedRunCoins deveria igualar this.coins da run após abrir o Pit-Stop')
      }
      // 1000 + 60: o banco creditou só o delta, uma vez.
      if (opened.save.totalCoins !== 1060) {
        throw new Error(`save.totalCoins após banco: ${opened.save.totalCoins}; esperava 1060`)
      }
      if (opened.pitSnap.coins !== opened.save.totalCoins) {
        throw new Error(
          `saldo do Pit-Stop ${opened.pitSnap.coins} diferente do save ${opened.save.totalCoins}`,
        )
      }
      if (opened.pitSnap.milestone !== 1000 || opened.pitSnap.checkpointIndex !== 1) {
        throw new Error(
          `marco/índice inesperados: ${opened.pitSnap.milestone}/${opened.pitSnap.checkpointIndex}`,
        )
      }
      if (opened.pitSnap.multiplier !== 1.25) {
        throw new Error(`multiplicador do CP1: ${opened.pitSnap.multiplier}; esperava 1.25`)
      }
      if (!opened.pitSnap.title.includes('PIT STOP') || !opened.pitSnap.title.includes('1000')) {
        throw new Error(`título do Pit-Stop inválido: ${JSON.stringify(opened.pitSnap.title)}`)
      }
      if (!opened.pitSnap.pricesLabel.includes('1.25')) {
        throw new Error(`pricesLabel sem 1.25: ${JSON.stringify(opened.pitSnap.pricesLabel)}`)
      }
      if (!opened.pitSnap.slotsLabel.includes('0/3')) {
        throw new Error(`slotsLabel inesperado: ${JSON.stringify(opened.pitSnap.slotsLabel)}`)
      }
      for (const label of ['PASSIVES (AUTO)', 'ACTIVATABLES (3 SLOTS)', 'CONTINUE']) {
        if (!opened.pitSnap.texts.includes(label)) {
          throw new Error(`texto ausente no Pit-Stop: ${JSON.stringify(label)}`)
        }
      }
      const ids = opened.pitSnap.cards.map((card) => card.id)
      if (ids.length !== 7 || expectedIds.some((id) => !ids.includes(id))) {
        throw new Error(`cards do Pit-Stop inesperados: ${JSON.stringify(ids)}`)
      }
      const cardById = Object.fromEntries(opened.pitSnap.cards.map((card) => [card.id, card]))
      for (const id of expectedIds) {
        const card = cardById[id]
        if (!card) throw new Error(`card ${id} ausente no snapshot do Pit-Stop`)
        if (card.price !== expectedCards[id]) {
          throw new Error(`preço ${id}: ${card.price}; esperava ${expectedCards[id]}`)
        }
        if (!card.enabled) throw new Error(`card ${id} deveria estar habilitado com saldo 1060`)
        if (!card.label.includes(String(expectedCards[id]))) {
          throw new Error(`label do card ${id} sem preço ${expectedCards[id]}: ${JSON.stringify(card.label)}`)
        }
        if (passiveIds.includes(id)) {
          if (card.action !== 'buy_passive') {
            throw new Error(`passivo ${id} com ação inesperada: ${card.action}`)
          }
          if (card.label.includes('EQUIP')) {
            throw new Error(`passivo ${id} não pode oferecer EQUIP: ${JSON.stringify(card.label)}`)
          }
        } else if (card.action !== 'buy_equip') {
          throw new Error(`ativável ${id} com ação inesperada: ${card.action}`)
        }
      }
      const cont = opened.pitSnap.continueRect
      if (
        !cont ||
        cont.x !== 70 ||
        cont.y !== 918 ||
        cont.width !== 400 ||
        cont.height !== 72
      ) {
        throw new Error(`continueRect inesperado: ${JSON.stringify(cont)}`)
      }

      // Compra o magnet (ativável, 95 no CP1): 1060 → 965 e entra no loadout.
      const magnetCard = cardById.magnet
      const magnetPoint = toCss(
        magnetCard.x + magnetCard.width / 2,
        magnetCard.y + magnetCard.height / 2,
      )
      await page.mouse.click(magnetPoint.x, magnetPoint.y)

      const bought = await poll(
        () =>
          page.evaluate(() => {
            const game = window.keepie?.game
            const pit = game?.scene?.getScene('PitStop')
            const snap = pit?.scene?.isActive?.() ? pit.getSnapshot?.() : null
            const save = game?.registry?.get('save') ?? null
            if (!snap || !save) return null
            let stored = null
            try {
              stored = JSON.parse(localStorage.getItem('keepie.save') || 'null')
            } catch {
              stored = null
            }
            const magnet = snap.cards?.find((card) => card.id === 'magnet') ?? null
            const persisted =
              stored &&
              stored.totalCoins === 965 &&
              stored.inventory?.magnet === 1 &&
              Array.isArray(stored.loadout) &&
              stored.loadout.includes('magnet')
            const inRegistry =
              save.totalCoins === 965 &&
              save.inventory?.magnet === 1 &&
              Array.isArray(save.loadout) &&
              save.loadout.includes('magnet')
            if (snap.coins !== 965 || magnet?.state !== 'READY' || !inRegistry || !persisted) {
              return null
            }
            return {
              coins: snap.coins,
              magnetState: magnet.state,
              magnetAction: magnet.action,
              magnetLabel: magnet.label,
            }
          }),
        { timeout: TIMEOUT.bar, interval: 40, label: 'compra do magnet persistida (saldo 965)' },
      )
      if (bought.magnetState !== 'READY' || bought.magnetAction !== 'stock') {
        throw new Error(`card magnet após compra: ${JSON.stringify(bought)}`)
      }

      // CONTINUE (centro de continueRect) devolve o controle à Play em saque.
      const continuePoint = toCss(cont.x + cont.width / 2, cont.y + cont.height / 2)
      await page.mouse.click(continuePoint.x, continuePoint.y)

      const resumed = await poll(
        () =>
          page.evaluate(() => {
            const game = window.keepie?.game
            const play = game?.scene?.getScene('Play')
            if (!play) return null
            const pit = game?.scene?.getScene('PitStop')
            const snap = play.getPitStopSnapshot?.()
            if (!snap) return null
            const pitActive = pit?.scene?.isActive?.() === true
            const playActive = play.scene?.isActive?.() === true
            const playPaused = play.scene?.isPaused?.() === true
            if (!playActive || pitActive || playPaused) return null
            if (
              snap.pitStopOpen !== false ||
              snap.completedCheckpoints !== 1 ||
              snap.serveMode !== true
            ) {
              return null
            }
            const save = game?.registry?.get('save') ?? null
            return {
              snap,
              save: save
                ? { totalCoins: save.totalCoins, inventory: save.inventory, loadout: save.loadout }
                : null,
              serveHint: play.serveHint
                ? { visible: play.serveHint.visible === true, text: play.serveHint.text }
                : null,
              ball: play.ball ? { x: play.ball.x, y: play.ball.y } : null,
              cameraY: Number.isFinite(play.cameraY) ? play.cameraY : 0,
              bar: play.consumableBar ? [...play.consumableBar.visibleIds] : [],
            }
          }),
        { timeout: TIMEOUT.retry, interval: 25, label: 'CONTINUE retomou a Play em saque' },
      )

      if (resumed.snap.completedCheckpoints !== 1) {
        throw new Error(`completedCheckpoints após CONTINUE: ${resumed.snap.completedCheckpoints}`)
      }
      if (resumed.snap.nextMilestone !== 2000) {
        throw new Error(`próximo marco após CP1: ${resumed.snap.nextMilestone}`)
      }
      if (resumed.snap.bankedRunCoins !== resumed.snap.coins || resumed.snap.coins !== 60) {
        throw new Error(
          `carteira após CONTINUE: banked=${resumed.snap.bankedRunCoins} coins=${resumed.snap.coins}`,
        )
      }
      if (resumed.snap.pitStopSpentCoins !== 95) {
        throw new Error(
          `gasto do Pit-Stop deveria ser 95 após compra do magnet: ${resumed.snap.pitStopSpentCoins}`,
        )
      }
      if (!resumed.serveHint?.visible || resumed.serveHint.text !== 'TAP TO RESUME') {
        throw new Error(`prompt de saque ausente: ${JSON.stringify(resumed.serveHint)}`)
      }
      if (!resumed.ball) throw new Error('bola ausente após CONTINUE')
      const screenY = resumed.ball.y - resumed.cameraY
      if (Math.abs(resumed.ball.x - 270) > 1 || Math.abs(screenY - 260) > 1) {
        throw new Error(
          `bola não reposicionada na zona segura: x=${resumed.ball.x.toFixed(1)} screenY=${screenY.toFixed(1)}`,
        )
      }
      if (!resumed.bar.includes('magnet')) {
        throw new Error(`barra após Pit-Stop sem o magnet comprado: ${JSON.stringify(resumed.bar)}`)
      }
      if (resumed.save?.totalCoins !== 965 || resumed.save?.inventory?.net !== 0) {
        throw new Error(`save após CONTINUE inesperado: ${JSON.stringify(resumed.save)}`)
      }

      // O lock de 180 ms ignora o mesmo toque do CONTINUE; depois dele o toque
      // na bola (mundo → tela) retoma o saque sem virar whiff.
      await sleep(280)
      const ballPoint = toCss(resumed.ball.x, screenY)
      await page.mouse.click(ballPoint.x, ballPoint.y)

      const served = await poll(
        () =>
          page.evaluate(() => {
            const play = window.keepie?.game?.scene?.getScene('Play')
            if (!play) return null
            const snap = play.getPitStopSnapshot?.()
            if (!snap || snap.serveMode !== false) return null
            const vy = play.ball?.vy
            const hintVisible = play.serveHint?.visible === true
            if (!(typeof vy === 'number' && vy < -100) || hintVisible) return null
            return { vy, serveMode: snap.serveMode }
          }),
        { timeout: TIMEOUT.kick, interval: 25, label: 'saque pós-Pit-Stop chutou a bola' },
      )

      return (
        `1000 m · CP1 ×1.25 · saldo 1000+60=1060 · 7 cards (net 155/magnet 95/chutao 125) · ` +
        `compra magnet 95 → 965 (READY, save+localStorage, spent=${resumed.snap.pitStopSpentCoins}) · CONTINUE → ` +
        `cp=${resumed.snap.completedCheckpoints} next=${resumed.snap.nextMilestone} ` +
        `serveMode=${resumed.snap.serveMode} TAP TO RESUME · saque vy ${served.vy.toFixed(0)}`
      )
    })

    await runStep('Pause: abre com a câmera rolada e RESUME volta', async () => {
      // Regressão do botão: com o uiRoot removido, o pause precisa abrir pelo
      // pauseRect manual mesmo com cameraY != 0. Física e câmera ficam congeladas.
      const canvas = await page.evaluate(() => {
        const scene = window.keepie?.game?.scene?.getScene('Play')
        if (!scene) return null
        scene.dead = false
        scene.aiming = false
        scene.updateCamera = () => {}
        scene.cameraY = -500
        scene.cameras.main.setScroll(0, -500)
        const rect = document.querySelector('#game-root canvas')?.getBoundingClientRect()
        return rect && rect.width > 0
          ? { left: rect.left, top: rect.top, width: rect.width, height: rect.height }
          : null
      })
      if (!canvas) throw new Error('cena Play ou canvas ausente')

      const toCss = (worldX, worldY) => ({
        x: canvas.left + (worldX / WORLD_WIDTH) * canvas.width,
        y: canvas.top + (worldY / WORLD_HEIGHT) * canvas.height,
      })

      // Centro visual do botão no frame 540x1080: (502, 104).
      const pausePoint = toCss(502, 104)
      await page.mouse.click(pausePoint.x, pausePoint.y)
      await poll(
        () =>
          page.evaluate(() => window.keepie?.game?.scene?.isActive('Pause') === true),
        { timeout: TIMEOUT.pause, interval: 40, label: 'Pause abriu com a câmera rolada' },
      )

      // RESUME do menu fica em (270, 500) no mesmo frame.
      const resumePoint = toCss(270, 500)
      await page.mouse.click(resumePoint.x, resumePoint.y)
      await poll(
        () =>
          page.evaluate(() => {
            const game = window.keepie?.game
            return (
              game?.scene?.isActive('Play') === true && game?.scene?.isActive('Pause') === false
            )
          }),
        { timeout: TIMEOUT.pause, interval: 40, label: 'RESUME voltou para Play' },
      )
      await page.evaluate(() => {
        delete window.keepie.game.scene.getScene('Play').updateCamera
      })

      return 'cameraY -500 · Pause abriu e RESUME voltou'
    })

    await runStep('Bola: padrão gira e acabamento fica parado', async () => {
      // A rotação é visual: o padrão (gomos) acompanha o vx; o container
      // externo (squash), o glow e o marcador de Ponto Doce não podem girar.
      // A cena já está com spawners e morte congelados pelo passo da barra.
      const sample = async (vx, waitMs) => {
        await page.evaluate((speed) => {
          const scene = window.keepie.game.scene.getScene('Play')
          scene.ball.x = 270
          scene.ball.y = 700
          scene.ball.vx = speed
          scene.ball.vy = 0
          scene.arcApexY = 700
          scene.cameraY = 0
          scene.cameras.main.setScroll(0, 0)
          scene.ballSpin.angle = 0
          scene.ballSpin.residual = 0
          scene.ballArt.pattern.setRotation(0)
        }, vx)
        await sleep(waitMs)
        return page.evaluate(() => {
          const scene = window.keepie.game.scene.getScene('Play')
          return {
            pattern: scene.ballArt.pattern.rotation,
            outer: scene.ballView.rotation,
            glow: scene.ballView.list[0].rotation,
            marker: scene.sweetMarker.rotation,
          }
        })
      }

      const right = await sample(600, 160)
      if (!(right.pattern > 0.05)) {
        throw new Error(`vx>0 não girou o padrão (${right.pattern.toFixed(3)} rad)`)
      }
      const left = await sample(-600, 160)
      if (!(left.pattern < -0.05)) {
        throw new Error(`vx<0 não girou o padrão (${left.pattern.toFixed(3)} rad)`)
      }
      if (left.outer !== 0) throw new Error(`container externo girou: ${left.outer}`)
      if (left.glow !== 0) throw new Error(`glow girou junto: ${left.glow}`)
      if (left.marker !== 0) throw new Error(`marcador girou junto: ${left.marker}`)

      return `vx +600 → ${right.pattern.toFixed(2)} rad · vx −600 → ${left.pattern.toFixed(2)} rad · glow e marcador parados`
    })

    await runStep('Barreira: quica para cima e para o lado', async () => {
      // Planta uma barreira isolada e derruba a bola na metade esquerda: o
      // quique tem de subir e sair para a esquerda, sem drenar e sem matar.
      await page.evaluate(() => {
        const scene = window.keepie.game.scene.getScene('Play')
        // O passo da estamina congela física e câmera; aqui a bola precisa cair.
        delete scene.stepPhysics
        delete scene.updateCamera
        scene.die = () => {}
        scene.started = true
        for (const obstacle of scene.obstacles) obstacle.destroy()
        scene.obstacles = []
        for (const item of scene.interactives) item.destroy()
        scene.interactives = []
        for (const goal of scene.goals) goal.destroy()
        scene.goals = []
        scene.goalSpawner.update = () => null
        scene.interactiveSpawner.update = () => []
        scene.ball.x = 250
        scene.ball.y = 650
        scene.ball.vx = 0
        scene.ball.vy = 500
        scene.arcApexY = 650
        scene.cameraY = 0
        scene.cameras.main.setScroll(0, 0)
        let fired = false
        scene.spawner.update = () => {
          if (fired) return []
          fired = true
          return [
            {
              kind: 'barrier',
              x: 270,
              y: 700,
              width: 124,
              height: 32,
              direction: 1,
              variation: 0.5,
            },
          ]
        }
      })

      const bounce = await poll(
        () =>
          page.evaluate(() => {
            const scene = window.keepie.game.scene.getScene('Play')
            const ball = scene?.ball
            if (!ball) return null
            return ball.vy < -100
              ? { vx: ball.vx, vy: ball.vy, obstacles: scene.obstacles.length }
              : null
          }),
        { timeout: 2000, interval: 30, label: 'quique da barreira' },
      )
      if (bounce.obstacles < 1) throw new Error('a barreira não nasceu')
      if (!(bounce.vx < -100)) {
        throw new Error(`quique lateral esperado para a esquerda; vx=${bounce.vx}`)
      }
      if (!(bounce.vy < -500)) throw new Error(`quique para cima fraco; vy=${bounce.vy}`)
      return `vx ${Math.round(bounce.vx)} · vy ${Math.round(bounce.vy)} · obstáculo ${bounce.obstacles}`
    })

    await runStep('Powerups W9.2: Giant Ball, Adrenaline, Wrecking Ball e Coin Trail', async () => {
      // Congela spawners, física e morte: os 4 novos buffs são medidos pelo
      // snapshot de debug, pelo relógio da cena e pelo HUD, sem depender da
      // trajetória da bola.
      const setup = await page.evaluate(() => {
        const scene = window.keepie?.game?.scene?.getScene('Play')
        if (!scene) return null

        scene.spawner.update = () => []
        scene.interactiveSpawner.update = () => []
        scene.goalSpawner.update = () => null
        for (const obstacle of scene.obstacles) obstacle.destroy()
        scene.obstacles = []
        for (const item of scene.interactives) item.destroy()
        scene.interactives = []
        for (const goal of scene.goals) goal.destroy()
        scene.goals = []
        scene.die = () => {}
        scene.stepPhysics = () => {}
        scene.fillerAt = Number.POSITIVE_INFINITY
        // -1 cai no ramo de expiração do updateMagnet (limpa aura/latch/chip).
        scene.magnetEndsAt = -1
        scene.dead = false
        scene.started = true
        scene.aiming = false
        scene.serveMode = false
        scene.pitStopOpen = false
        scene.checkpointTransition = null
        scene.hitStopUntil = 0
        scene.bufferedTap = null
        scene.coinTrailUntil = 0
        scene.wreckingBallUntil = 0
        scene.adrenalineUntil = 0
        scene.giantBallUntil = 0
        scene.coinTrailLastSpawnAt = Number.NEGATIVE_INFINITY
        scene.ball.x = 270
        scene.ball.y = 600
        scene.ball.vx = 0
        scene.ball.vy = 0
        scene.arcApexY = 600
        scene.cameraY = 0
        scene.cameras.main.setScroll(0, 0)
        scene.stamina.reset()
        scene.streak.reset()
        return scene.getPowerupSnapshot()
      })
      if (!setup) throw new Error('cena Play ausente')
      if (setup.giantBall || setup.coinTrail || setup.wreckingBall || setup.adrenaline) {
        throw new Error(`buffs deveriam começar inativos: ${JSON.stringify(setup)}`)
      }
      if (Math.abs(setup.ballRadius - setup.ballBaseRadius) > 1e-3) {
        throw new Error(
          `raio base inesperado antes do Giant Ball: ${setup.ballRadius} vs ${setup.ballBaseRadius}`,
        )
      }

      // 1) Giant Ball: escala visual alvo 1.35× e raio lógico 1.35× o base.
      const giant = await page.evaluate(() => {
        const scene = window.keepie.game.scene.getScene('Play')
        const ok = scene.debugActivatePowerup('giantBall')
        return { ok, snap: scene.getPowerupSnapshot() }
      })
      if (!giant.ok) throw new Error('debugActivatePowerup("giantBall") devolveu false')
      if (!giant.snap.giantBall || giant.snap.giantBallRemainingMs <= 0) {
        throw new Error(`Giant Ball não ficou ativo: ${JSON.stringify(giant.snap)}`)
      }
      if (Math.abs(giant.snap.ballTargetScale - 1.35) > 1e-3) {
        throw new Error(`escala alvo do Giant Ball ${giant.snap.ballTargetScale}; esperava 1.35`)
      }
      const expectedGiantRadius = giant.snap.ballBaseRadius * 1.35
      if (Math.abs(giant.snap.ballRadius - expectedGiantRadius) > 1e-3) {
        throw new Error(
          `raio lógico do Giant Ball ${giant.snap.ballRadius}; esperava ${expectedGiantRadius}`,
        )
      }

      // 2) Adrenaline: estamina travada em 100/sem exaustão e chute soma +2.
      const adrenaline = await page.evaluate(() => {
        const scene = window.keepie.game.scene.getScene('Play')
        const ok = scene.debugActivatePowerup('adrenaline')
        return { ok, snap: scene.getPowerupSnapshot() }
      })
      if (!adrenaline.ok) throw new Error('debugActivatePowerup("adrenaline") devolveu false')
      if (!adrenaline.snap.adrenaline || adrenaline.snap.adrenalineRemainingMs <= 0) {
        throw new Error(`Adrenaline não ficou ativo: ${JSON.stringify(adrenaline.snap)}`)
      }
      if (!adrenaline.snap.staminaAdrenaline || adrenaline.snap.staminaExhausted) {
        throw new Error(`estamina fora do modo Adrenaline: ${JSON.stringify(adrenaline.snap)}`)
      }
      if (Math.abs(adrenaline.snap.staminaRatio - 1) > 1e-6) {
        throw new Error(`estamina não está cheia com Adrenaline: ${adrenaline.snap.staminaRatio}`)
      }

      const kick = await page.evaluate(() => {
        const scene = window.keepie.game.scene.getScene('Play')
        scene.ball.x = 430
        scene.ball.y = 640
        scene.ball.vx = 0
        scene.ball.vy = 900
        scene.arcApexY = 300
        scene.bufferedTap = null
        const before = scene.streak.count
        const staminaBefore = scene.stamina.value
        scene.handleTap(450, 640)
        const snap = scene.getPowerupSnapshot()
        return {
          before,
          after: snap.streak,
          vy: scene.ball.vy,
          staminaBefore,
          staminaAfter: scene.stamina.value,
          snap,
        }
      })
      if (!(kick.vy < -100)) {
        throw new Error(`chute sob Adrenaline não saiu (vy=${kick.vy})`)
      }
      if (kick.after - kick.before !== 2) {
        throw new Error(
          `Adrenaline deveria somar +2 no streak: ${kick.before} → ${kick.after}`,
        )
      }
      if (kick.staminaAfter !== kick.staminaBefore || Math.abs(kick.snap.staminaRatio - 1) > 1e-6) {
        throw new Error(
          `Adrenaline deveria manter a estamina cheia: ${kick.staminaBefore} → ${kick.staminaAfter}`,
        )
      }

      // 3) Wrecking Ball: flag/duração no snapshot (regra de quebra é coberta
      // pelos testes unitários de break-rule).
      const wrecking = await page.evaluate(() => {
        const scene = window.keepie.game.scene.getScene('Play')
        const ok = scene.debugActivatePowerup('wreckingBall')
        return { ok, snap: scene.getPowerupSnapshot() }
      })
      if (!wrecking.ok) throw new Error('debugActivatePowerup("wreckingBall") devolveu false')
      if (!wrecking.snap.wreckingBall || wrecking.snap.wreckingBallRemainingMs <= 0) {
        throw new Error(`Wrecking Ball não ficou ativo: ${JSON.stringify(wrecking.snap)}`)
      }

      // 4) Coin Trail: com a bola em movimento (física congelada, velocidade
      // injetada), o update da cena cria pelo menos uma moeda extra.
      const trailStart = await page.evaluate(() => {
        const scene = window.keepie.game.scene.getScene('Play')
        scene.ball.x = 270
        scene.ball.y = 600
        scene.ball.vx = 320
        scene.ball.vy = -360
        scene.arcApexY = 600
        const before = scene.interactives.length
        const ok = scene.debugActivatePowerup('coinTrail')
        return { ok, before, snap: scene.getPowerupSnapshot() }
      })
      if (!trailStart.ok) throw new Error('debugActivatePowerup("coinTrail") devolveu false')
      if (!trailStart.snap.coinTrail || trailStart.snap.coinTrailRemainingMs <= 0) {
        throw new Error(`Coin Trail não ficou ativo: ${JSON.stringify(trailStart.snap)}`)
      }
      const coinTrail = await poll(
        () =>
          page.evaluate((before) => {
            const scene = window.keepie?.game?.scene?.getScene('Play')
            if (!scene) return null
            const snap = scene.getPowerupSnapshot()
            if (!snap.coinTrail) return null
            const coins = scene.interactives.filter((item) => item?.kind === 'coin')
            if (coins.length <= before) return null
            const last = coins[coins.length - 1]
            return {
              total: scene.interactives.length,
              coins: coins.length,
              x: last?.root?.x ?? null,
              y: last?.root?.y ?? null,
              snap,
            }
          }, trailStart.before),
        { timeout: TIMEOUT.bar, interval: 30, label: 'Coin Trail spawnou moeda extra com a bola em movimento' },
      )
      if (coinTrail.coins <= trailStart.before) {
        throw new Error(`Coin Trail não criou moeda: antes=${trailStart.before} depois=${coinTrail.coins}`)
      }
      if (
        !Number.isFinite(coinTrail.x) ||
        !Number.isFinite(coinTrail.y) ||
        coinTrail.x < 0 ||
        coinTrail.x > WORLD_WIDTH
      ) {
        throw new Error(`moeda do Coin Trail fora do campo: ${coinTrail.x},${coinTrail.y}`)
      }

      // HUD dinâmico: os 4 chips estão ativos e empilhados em linhas distintas,
      // na ordem coinTrail → wreckingBall → adrenaline → giantBall.
      const hud = await page.evaluate(() => {
        const scene = window.keepie.game.scene.getScene('Play')
        const hud = scene.powerupHud
        const ids = ['coinTrail', 'wreckingBall', 'adrenaline', 'giantBall']
        return ids.map((id) => ({
          id,
          active: hud?.[id]?.isActive === true,
          y: Number.isFinite(hud?.[id]?.y) ? hud[id].y : null,
        }))
      })
      for (const chip of hud) {
        if (!chip.active || chip.y === null) {
          throw new Error(`chip ${chip.id} inativo/sem y no PowerupHud: ${JSON.stringify(chip)}`)
        }
      }
      for (let i = 1; i < hud.length; i += 1) {
        if (!(hud[i].y > hud[i - 1].y)) {
          throw new Error(
            `chips do PowerupHud não empilharam em ordem: ${JSON.stringify(hud)}`,
          )
        }
      }

      return (
        `giant ×${giant.snap.ballTargetScale.toFixed(2)} (raio ${giant.snap.ballRadius.toFixed(1)}) · ` +
        `adrenaline streak ${kick.before}→${kick.after} estamina ${kick.staminaAfter.toFixed(0)} · ` +
        `wrecking ${Math.round(wrecking.snap.wreckingBallRemainingMs)} ms · ` +
        `coin trail +${coinTrail.coins - trailStart.before} moeda(s) em (${coinTrail.x.toFixed(0)}, ${coinTrail.y.toFixed(0)}) · ` +
        `chips y=${hud.map((chip) => chip.y.toFixed(0)).join('/')}`
      )
    })

    await runStep('Combos W9.3: 8 pares, GUIDED 5s, TITAN 1.35×, chip HUD, discovered e Guide', async () => {
      // Isola o teste de combos do estado deixado pelo passo W9.2: congela
      // spawners/física/câmera, zera timers (−1 cai no ramo de expiração) e
      // limpa o save de descobertas.
      const setup = await page.evaluate(() => {
        const game = window.keepie?.game
        const scene = game?.scene?.getScene('Play')
        const save = game?.registry?.get('save')
        if (!game || !scene || !save) return null
        scene.spawner.update = () => []
        scene.interactiveSpawner.update = () => []
        scene.goalSpawner.update = () => null
        for (const obstacle of scene.obstacles) obstacle.destroy()
        scene.obstacles = []
        for (const item of scene.interactives) item.destroy()
        scene.interactives = []
        for (const goal of scene.goals) goal.destroy()
        scene.goals = []
        scene.die = () => {}
        scene.stepPhysics = () => {}
        scene.updateCamera = () => {}
        scene.fillerAt = Number.POSITIVE_INFINITY
        scene.dead = false
        scene.started = true
        scene.aiming = false
        scene.serveMode = false
        scene.pitStopOpen = false
        scene.checkpointTransition = null
        scene.hitStopUntil = 0
        scene.bufferedTap = null
        scene.ball.x = 270
        scene.ball.y = 600
        scene.ball.vx = 0
        scene.ball.vy = 0
        scene.arcApexY = 600
        scene.cameraY = 0
        scene.cameras.main.setScroll(0, 0)
        scene.stamina.reset()
        scene.streak.reset()
        scene.magnetEndsAt = -1
        scene.coinTrailUntil = -1
        scene.wreckingBallUntil = -1
        scene.adrenalineUntil = -1
        scene.giantBallUntil = -1
        scene.bounceFloorUntil = -1
        scene.sweetUntil = -1
        scene.slowFallUntil = -1
        scene.aimedArmed = false
        scene.powerupHud.setAimed(false)
        scene.sniperFlightActive = false
        scene.sniperFlightBonusClaimed = false
        scene.comboEndsAt = {}
        scene.activeCombos = []
        scene.comboHudCombo = null
        scene.comboHudAt = 0
        scene.clearComboBanner?.()
        scene.powerupHud.setCombo(false, 0, 8000)
        const seededSave = { ...save, discoveredCombos: [] }
        game.registry.set('save', seededSave)
        try {
          localStorage.setItem('keepie.save', JSON.stringify(seededSave))
        } catch {
          // localStorage indisponível não invalida o teste do registry
        }
        return { discovered: seededSave.discoveredCombos.length }
      })
      if (!setup) throw new Error('cena Play/save ausentes para o passo de combos')
      await sleep(160)

      const cleanState = await page.evaluate(() => {
        const scene = window.keepie?.game?.scene?.getScene('Play')
        const snap = scene.getPowerupSnapshot()
        const hud = scene.powerupHud
        const chips = {}
        for (const id of [
          'combo',
          'magnet',
          'aimed',
          'bounceFloor',
          'sweet',
          'feather',
          'coinDoubler',
          'coinTrail',
          'wreckingBall',
          'adrenaline',
          'giantBall',
        ]) {
          chips[id] = hud?.[id]?.isActive === true
        }
        return {
          activeCombos: snap.activeCombos,
          combo: snap.combo,
          coinTrail: snap.coinTrail,
          wreckingBall: snap.wreckingBall,
          adrenaline: snap.adrenaline,
          giantBall: snap.giantBall,
          chips,
        }
      })
      if (
        cleanState.activeCombos.length > 0 ||
        cleanState.combo !== null ||
        cleanState.coinTrail ||
        cleanState.wreckingBall ||
        cleanState.adrenaline ||
        cleanState.giantBall ||
        Object.values(cleanState.chips).some(Boolean)
      ) {
        throw new Error(`estado de buffs/combos não zerou antes do teste: ${JSON.stringify(cleanState)}`)
      }

      const comboSummary = []
      for (const spec of COMBO_SPECS) {
        const result = await page.evaluate((comboId) => {
          const scene = window.keepie?.game?.scene?.getScene('Play')
          if (!scene) return null
          // Isola cada combo: zera todos os timers (−1 expira no próximo frame)
          // e o estado armado, sem depender de frames entre um caso e outro.
          scene.magnetEndsAt = -1
          scene.coinTrailUntil = -1
          scene.wreckingBallUntil = -1
          scene.adrenalineUntil = -1
          scene.giantBallUntil = -1
          scene.bounceFloorUntil = -1
          scene.sweetUntil = -1
          scene.slowFallUntil = -1
          scene.aimedArmed = false
          scene.powerupHud.setAimed(false)
          scene.sniperFlightActive = false
          scene.sniperFlightBonusClaimed = false
          scene.comboEndsAt = {}
          scene.activeCombos = []
          scene.comboHudCombo = null
          scene.comboHudAt = 0
          scene.clearComboBanner?.()
          const ok = scene.debugActivateCombo(comboId)
          const snap = scene.getPowerupSnapshot()
          const banner = scene.comboBanner
          const texts = []
          const walk = (obj) => {
            if (!obj) return
            if (typeof obj.text === 'string') texts.push(obj.text)
            if (Array.isArray(obj.list)) for (const child of obj.list) walk(child)
          }
          walk(banner)
          const save = window.keepie.game.registry.get('save')
          return {
            ok,
            snap,
            aimedArmed: scene.aimedArmed,
            bannerText: texts.find((text) => text.startsWith('COMBO!')) ?? null,
            discovered: Array.isArray(save?.discoveredCombos) ? [...save.discoveredCombos] : null,
          }
        }, spec.id)
        if (!result) throw new Error(`falha ao avaliar o combo ${spec.id}`)
        if (!result.ok) throw new Error(`debugActivateCombo("${spec.id}") devolveu false`)
        const snap = result.snap
        if (snap.activeCombos.length !== 1 || snap.activeCombos[0] !== spec.id) {
          throw new Error(
            `combo ${spec.id} não isolado em activeCombos: ${JSON.stringify(snap.activeCombos)}`,
          )
        }
        if (snap.combo !== spec.id || snap.comboName !== spec.name) {
          throw new Error(
            `combo principal incorreto para ${spec.id}: ${snap.combo}/${snap.comboName}`,
          )
        }
        if (snap.comboDurationMs !== spec.durationMs) {
          throw new Error(
            `duração do combo ${spec.id}: ${snap.comboDurationMs}; esperava ${spec.durationMs}`,
          )
        }
        if (!(snap.comboRemainingMs > 0) || snap.comboRemainingMs > spec.durationMs) {
          throw new Error(
            `restante do combo ${spec.id} fora de (0, ${spec.durationMs}]: ${snap.comboRemainingMs}`,
          )
        }
        if (result.bannerText !== `COMBO! ${spec.name}`) {
          throw new Error(`banner do combo ${spec.id} incorreto: ${JSON.stringify(result.bannerText)}`)
        }
        if (!Array.isArray(result.discovered) || !result.discovered.includes(spec.id)) {
          throw new Error(`save.discoveredCombos sem ${spec.id}: ${JSON.stringify(result.discovered)}`)
        }
        if (spec.id === 'guidedMissile') {
          if (!snap.guidedMissile || !(snap.guidedMissileRemainingMs > 0)) {
            throw new Error(`GUIDED MISSILE sem estado de míssil: ${JSON.stringify(snap)}`)
          }
          if (snap.guidedMissileRemainingMs > spec.durationMs) {
            throw new Error(
              `GUIDED MISSILE com restante acima de 5000 ms: ${snap.guidedMissileRemainingMs}`,
            )
          }
          if (result.aimedArmed !== false) {
            throw new Error('GUIDED MISSILE não consumiu o Aimed armado')
          }
        }
        if (spec.id === 'titanSmash') {
          if (Math.abs(snap.ballTargetScale - 1.35) > 1e-3) {
            throw new Error(`TITAN SMASH ballTargetScale ${snap.ballTargetScale}; esperava 1.35`)
          }
          const expectedRadius = snap.ballBaseRadius * 1.35
          if (Math.abs(snap.ballRadius - expectedRadius) > 1e-3) {
            throw new Error(
              `TITAN SMASH ballRadius ${snap.ballRadius}; esperava ${expectedRadius}`,
            )
          }
        }
        comboSummary.push(`${spec.id}:${Math.round(snap.comboRemainingMs)}ms`)
      }

      const comboIds = COMBO_SPECS.map((spec) => spec.id)
      const discovered = await page.evaluate(() => {
        const save = window.keepie?.game?.registry?.get('save')
        return Array.isArray(save?.discoveredCombos) ? [...save.discoveredCombos] : null
      })
      if (
        !Array.isArray(discovered) ||
        discovered.length !== comboIds.length ||
        comboIds.some((id) => !discovered.includes(id))
      ) {
        throw new Error(`save.discoveredCombos incompleto após os 8 combos: ${JSON.stringify(discovered)}`)
      }
      const storedDiscovered = await poll(
        () =>
          page.evaluate((ids) => {
            try {
              const raw = localStorage.getItem('keepie.save')
              if (!raw) return null
              const parsed = JSON.parse(raw)
              const list = Array.isArray(parsed?.discoveredCombos) ? parsed.discoveredCombos : []
              return ids.every((id) => list.includes(id)) ? { list: [...list] } : null
            } catch {
              return null
            }
          }, comboIds),
        { timeout: TIMEOUT.save, interval: 50, label: 'discoveredCombos persistido no localStorage' },
      )

      // Chip de combo no topo do empilhamento (GOLDEN VACUUM ativa magnet +
      // coinTrail; os chips ficam ativos e em linhas estritamente crescentes).
      await page.evaluate(() => {
        const scene = window.keepie?.game?.scene?.getScene('Play')
        scene.magnetEndsAt = -1
        scene.coinTrailUntil = -1
        scene.wreckingBallUntil = -1
        scene.adrenalineUntil = -1
        scene.giantBallUntil = -1
        scene.bounceFloorUntil = -1
        scene.sweetUntil = -1
        scene.slowFallUntil = -1
        scene.aimedArmed = false
        scene.powerupHud.setAimed(false)
        scene.comboEndsAt = {}
        scene.activeCombos = []
        scene.comboHudCombo = null
        scene.comboHudAt = 0
        scene.debugActivateCombo('goldenVacuum')
      })
      await sleep(180)
      const hud = await page.evaluate(() => {
        const scene = window.keepie?.game?.scene?.getScene('Play')
        const powerupHud = scene.powerupHud
        const chip = (id) => ({
          active: powerupHud?.[id]?.isActive === true,
          y: Number.isFinite(powerupHud?.[id]?.y) ? powerupHud[id].y : null,
        })
        return {
          combo: chip('combo'),
          magnet: chip('magnet'),
          coinTrail: chip('coinTrail'),
          others: [
            'aimed',
            'bounceFloor',
            'sweet',
            'feather',
            'coinDoubler',
            'wreckingBall',
            'adrenaline',
            'giantBall',
          ].map((id) => ({ id, ...chip(id) })),
          snap: scene.getPowerupSnapshot(),
        }
      })
      if (!hud.combo.active || hud.combo.y === null) {
        throw new Error(`chip de combo inativo/sem y: ${JSON.stringify(hud.combo)}`)
      }
      if (
        !hud.magnet.active ||
        hud.magnet.y === null ||
        !hud.coinTrail.active ||
        hud.coinTrail.y === null
      ) {
        throw new Error(`chips magnet/coinTrail deveriam estar ativos: ${JSON.stringify(hud)}`)
      }
      if (!(hud.combo.y < hud.magnet.y && hud.magnet.y < hud.coinTrail.y)) {
        throw new Error(
          `empilhamento combo/magnet/coinTrail fora de ordem: ${JSON.stringify(hud)}`,
        )
      }
      const strayChips = hud.others.filter((chip) => chip.active)
      if (strayChips.length > 0) {
        throw new Error(`chips inesperados ativos após isolar GOLDEN VACUUM: ${JSON.stringify(strayChips)}`)
      }
      if (hud.snap.combo !== 'goldenVacuum' || !hud.snap.activeCombos.includes('goldenVacuum')) {
        throw new Error(`combo GOLDEN VACUUM deveria seguir ativo: ${JSON.stringify(hud.snap)}`)
      }

      // Abre Pause → GUIDE: Play fica pausado (não consome timers), COMBOS
      // mostra ✓ nos 8 combos descobertos e BACK/RESUME retomam a partida.
      const canvas = await readCanvasBox()
      if (!canvas) throw new Error('canvas sem tamanho no passo de combos')
      await clickWorld(canvas, 502, 104)
      await poll(
        () =>
          page.evaluate(() => {
            const game = window.keepie?.game
            return (
              game?.scene?.isActive('Pause') === true && game?.scene?.isPaused('Play') === true
            )
          }),
        { timeout: TIMEOUT.pause, interval: 40, label: 'Pause abriu no passo de combos' },
      )
      const pausedSnapshot = await page.evaluate(() => {
        const scene = window.keepie?.game?.scene?.getScene('Play')
        const snap = scene.getPowerupSnapshot()
        return { now: scene.time.now, combo: snap.combo, remaining: snap.comboRemainingMs }
      })
      const pauseLayout = await page.evaluate(() =>
        window.keepie?.game?.scene?.getScene('Pause')?.getPauseLayout?.(),
      )
      if (!pauseLayout?.guide) throw new Error('getPauseLayout() sem o botão GUIDE')
      const pauseGuideCenter = rectCenter(pauseLayout.guide)
      await clickWorld(canvas, pauseGuideCenter.x, pauseGuideCenter.y)
      await poll(
        () =>
          page.evaluate(() => {
            const game = window.keepie?.game
            const guide = game?.scene?.getScene('Guide')
            return (
              game?.scene?.isActive('Guide') === true &&
              guide?.origin === 'pause' &&
              game?.scene?.isPaused('Pause') === true &&
              game?.scene?.isPaused('Play') === true
            )
          }),
        { timeout: TIMEOUT.play, interval: 30, label: 'Guide aberto pelo Pause com Play pausado' },
      )
      await sleep(250)
      const pausedDuringGuide = await page.evaluate(() => {
        const scene = window.keepie?.game?.scene?.getScene('Play')
        const snap = scene.getPowerupSnapshot()
        return { now: scene.time.now, combo: snap.combo, remaining: snap.comboRemainingMs }
      })
      if (
        pausedDuringGuide.now !== pausedSnapshot.now ||
        pausedDuringGuide.remaining !== pausedSnapshot.remaining ||
        pausedDuringGuide.combo !== pausedSnapshot.combo
      ) {
        throw new Error(
          `Play consumiu timers com o Guide aberto: ${JSON.stringify(pausedSnapshot)} → ${JSON.stringify(pausedDuringGuide)}`,
        )
      }
      const guideTabs = await page.evaluate(() => {
        const guide = window.keepie?.game?.scene?.getScene('Guide')
        return guide.getGuideLayout().tabs
      })
      const combosTabCenter = rectCenter(guideTabs.COMBOS)
      await clickWorld(canvas, combosTabCenter.x, combosTabCenter.y)
      await poll(
        () =>
          page.evaluate(() => {
            const guide = window.keepie?.game?.scene?.getScene('Guide')
            return guide?.scene?.isActive?.() === true && guide.activeTab === 'COMBOS'
          }),
        { timeout: TIMEOUT.play, interval: 30, label: 'aba COMBOS ativa no Guide do Pause' },
      )
      const guideCombos = await page.evaluate(() => {
        const guide = window.keepie?.game?.scene?.getScene('Guide')
        const layout = guide.getGuideLayout()
        return {
          ...layout,
          checkCount: layout.texts.filter((text) => text === '✓').length,
        }
      })
      if (guideCombos.origin !== 'pause') {
        throw new Error(`origem do Guide deveria ser pause: ${guideCombos.origin}`)
      }
      if (guideCombos.items.length !== COMBO_SPECS.length) {
        throw new Error(`COMBOS com ${guideCombos.items.length} itens; esperava 8`)
      }
      for (const item of guideCombos.items) {
        if (item.id === undefined || !comboIds.includes(item.id)) {
          throw new Error(`item inesperado em COMBOS: ${JSON.stringify(item)}`)
        }
        if (item.discovered !== true) {
          throw new Error(`combo ${item.id} sem discovered=true após ativar: ${JSON.stringify(item)}`)
        }
      }
      for (const id of comboIds) {
        if (!guideCombos.discoveredCombos.includes(id)) {
          throw new Error(`Guide.discoveredCombos sem ${id}: ${JSON.stringify(guideCombos.discoveredCombos)}`)
        }
      }
      if (guideCombos.checkCount !== COMBO_SPECS.length) {
        throw new Error(
          `COMBOS deveria mostrar 8 selos ✓; recebi ${guideCombos.checkCount} (textos: ${JSON.stringify(guideCombos.texts)})`,
        )
      }
      const guideBack = rectCenter(guideCombos.back)
      await clickWorld(canvas, guideBack.x, guideBack.y)
      await poll(
        () =>
          page.evaluate(() => {
            const game = window.keepie?.game
            return (
              game?.scene?.isActive('Guide') === false &&
              game?.scene?.isActive('Pause') === true &&
              game?.scene?.isPaused('Pause') === false &&
              game?.scene?.isPaused('Play') === true
            )
          }),
        { timeout: TIMEOUT.play, interval: 30, label: 'BACK do Guide retorna ao Pause com Play pausado' },
      )
      const resumeCenter = rectCenter(pauseLayout.resume)
      await clickWorld(canvas, resumeCenter.x, resumeCenter.y)
      await poll(
        () =>
          page.evaluate(() => {
            const game = window.keepie?.game
            return (
              game?.scene?.isActive('Pause') === false &&
              game?.scene?.isActive('Play') === true &&
              game?.scene?.isPaused('Play') === false
            )
          }),
        { timeout: TIMEOUT.pause, interval: 30, label: 'RESUME do Pause retoma o Play após o Guide' },
      )

      return (
        `8 combos ativados (${comboSummary.join(' ')}) · ` +
        `banner COMBO! <NOME> · GUIDED 5s/Aimed consumido · TITAN ×1.35 · ` +
        `chip combo y=${hud.combo.y.toFixed(0)} < magnet ${hud.magnet.y.toFixed(0)} < coinTrail ${hud.coinTrail.y.toFixed(0)} · ` +
        `discovered ${discovered.length}/8 (localStorage ${storedDiscovered.list.length}/8) · ` +
        `Pause→Guide COMBOS 8 ✓, timers congelados (${pausedSnapshot.combo} ${Math.round(pausedSnapshot.remaining)} ms) · ` +
        `BACK→Pause→RESUME`
      )
    })

    await runStep('GAME OVER: badge SHOP no limiar 60, ENTER e clique central', async () => {
      const seedOverlay = async (totalCoins) => {
        const seeded = await page.evaluate((coins) => {
          const game = window.keepie?.game
          const scene = game?.scene?.getScene('Play')
          const save = game?.registry?.get('save')
          if (!game || !scene || !save) return false
          game.registry.set('save', { ...save, totalCoins: coins })
          scene.dead = true
          scene.started = true
          scene.meters = 140
          scene.coins = 0
          scene.bestAtRunStart = 150
          scene.wasBest = false
          scene.missionBonusCoins = 0
          scene.deathMissionResults = []
          scene.deathMissionResolution = null
          scene.chapterStats = { coins: 4, perfects: 1, whiffs: 0 }
          scene.runStats = {
            maxStreak: 3,
            perfects: 1,
            clutchKicks: 0,
            volleys: 0,
            bankShots: 0,
            shatters: 0,
            goals: 0,
          }
          scene.deathOverlay?.destroy()
          scene.deathOverlay = null
          scene.deathSummary = null
          scene.deathBadgeVisible = false
          scene.retryReady = false
          scene.deathPlayAgainRect.setTo(0, 0, 0, 0)
          scene.deathShopRect.setTo(0, 0, 0, 0)
          scene.showDeath()
          return true
        }, totalCoins)
        if (!seeded) throw new Error('não foi possível semear o GAME OVER')

        return poll(
          async () => {
            const state = await readDeathState()
            return state?.overlayActive && state.retryReady ? state : null
          },
          { timeout: TIMEOUT.retryReady, interval: 25, label: `GAME OVER com totalCoins=${totalCoins}` },
        )
      }

      const waitCleanPlay = (label) =>
        poll(
          () =>
            page.evaluate(() => {
              const scene = window.keepie?.game?.scene?.getScene('Play')
              if (!scene || scene.scene?.isActive?.() !== true) return null
              return scene.dead === false &&
                scene.retryReady === false &&
                scene.started === false &&
                scene.deathOverlay == null &&
                scene.deathSummary == null
                ? { dead: scene.dead, started: scene.started }
                : null
            }),
          { timeout: TIMEOUT.retry, interval: 25, label },
        )

      const below = await seedOverlay(59)
      if (below.badgeVisible || below.summary?.badgeVisible) {
        throw new Error('badge SHOP visível com totalCoins=59')
      }
      if (below.texts.includes('!')) {
        throw new Error('texto "!" do badge presente com totalCoins=59')
      }
      if (!below.texts.includes('NO MISSIONS')) {
        throw new Error('estado neutro NO MISSIONS ausente sem deathMissionResults')
      }
      if (!below.texts.includes('PLAY AGAIN') || !below.texts.includes('SHOP')) {
        throw new Error('botões ausentes no GAME OVER sem badge')
      }

      // ENTER também reinicia quando morto/retryReady.
      await page.keyboard.press('Enter')
      const afterEnter = await waitCleanPlay('retry via ENTER')

      const atLimit = await seedOverlay(60)
      if (!atLimit.badgeVisible || !atLimit.summary?.badgeVisible) {
        throw new Error('badge SHOP ausente com totalCoins=60')
      }
      if (!atLimit.texts.includes('!')) {
        throw new Error('texto "!" do badge ausente com totalCoins=60')
      }

      // Compatibilidade: clique central (fora da zona do SHOP) reinicia.
      const canvas = atLimit.canvas
      if (!canvas) throw new Error('canvas sem tamanho no GAME OVER')
      const worldX = WORLD_WIDTH / 2
      const worldY = WORLD_HEIGHT / 2
      const x = canvas.left + (worldX / WORLD_WIDTH) * canvas.width
      const y = canvas.top + (worldY / WORLD_HEIGHT) * canvas.height
      await page.mouse.click(x, y)
      const afterCenter = await waitCleanPlay('retry por clique central')

      return (
        `totalCoins 59 → badge off · ENTER retry (dead=${afterEnter.dead}) · ` +
        `totalCoins 60 → badge on · clique central (${worldX}, ${worldY}) retry (dead=${afterCenter.dead}) · ` +
        `sem missões → NO MISSIONS`
      )
    })

    await runStep('Console e assets sem erros', async () => {
      await sleep(TIMEOUT.settle)
      if (consoleErrors.length > 0) {
        throw new Error(`${consoleErrors.length} erro(s) de console/pageerror`)
      }
      if (assetErrors.length > 0) {
        throw new Error(`${assetErrors.length} erro(s) de asset/HTTP: ${assetErrors.join(' · ')}`)
      }
      return 'nenhum pageerror, console.error ou resposta HTTP >= 400 / requestfailed'
    })

    const ok = await printSummary(url, consoleErrors, assetErrors)

    if (!ok) {
      try {
        await page.screenshot({ path: SCREENSHOT_PATH, timeout: 5_000 })
        console.log(`Screenshot: ${SCREENSHOT_PATH}`)
      } catch {
        // screenshot é opcional
      }
      process.exitCode = 1
    }
  } catch (error) {
    console.error('[smoke] falha inesperada:', error)
    results.push({
      name: 'Execução',
      status: 'FAIL',
      detail: error instanceof Error ? error.message : String(error),
    })
    await printSummary(url, consoleErrors, assetErrors)
    if (page) {
      try {
        await page.screenshot({ path: SCREENSHOT_PATH, timeout: 5_000 })
        console.log(`Screenshot: ${SCREENSHOT_PATH}`)
      } catch {
        // screenshot é opcional
      }
    }
    process.exitCode = 1
  } finally {
    if (browser) {
      try {
        await browser.close()
      } catch {
        // o processo já vai terminar; não mascara a falha original
      }
    }
  }
}

await main()
