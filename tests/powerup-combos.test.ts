import { describe, expect, it } from 'vitest'
import {
  COMBO_CATALOG,
  COMBO_IDS,
  COMBOS,
  addDiscoveredCombo,
  comboDurationFor,
  detectActiveCombos,
  extendComboDeadlines,
  getComboDef,
  isComboActive,
  isComboId,
  midasRocketTrail,
  pinballFountainCoins,
  primaryCombo,
  sanitizeDiscoveredCombos,
  steerGuidedMissile,
  type ComboId,
  type PowerupBuffId,
} from '../src/core/powerup-combos'
import { mulberry32 } from '../src/core/spawner'
import { TUNING } from '../src/game/tuning'

const C = TUNING.combo
const W = TUNING.world
const COLLECT = TUNING.collect

const ALL_PAIRS: readonly {
  id: ComboId
  name: string
  pair: readonly [string, string]
  buffs: PowerupBuffId[]
  aimed: boolean
  durationMs: number
}[] = [
  {
    id: 'goldenVacuum',
    name: 'GOLDEN VACUUM',
    pair: ['magnet', 'coinTrail'],
    buffs: ['magnet', 'coinTrail'],
    aimed: false,
    durationMs: C.durationMs,
  },
  {
    id: 'midasRocket',
    name: 'MIDAS ROCKET',
    pair: ['aimed', 'coinTrail'],
    buffs: ['coinTrail'],
    aimed: true,
    durationMs: C.durationMs,
  },
  {
    id: 'bulletTime',
    name: 'BULLET TIME',
    pair: ['feather', 'sweet'],
    buffs: ['feather', 'sweet'],
    aimed: false,
    durationMs: C.durationMs,
  },
  {
    id: 'pinballJackpot',
    name: 'PINBALL JACKPOT',
    pair: ['bounceFloor', 'magnet'],
    buffs: ['bounceFloor', 'magnet'],
    aimed: false,
    durationMs: C.durationMs,
  },
  {
    id: 'sniperShot',
    name: 'SNIPER SHOT',
    pair: ['aimed', 'sweet'],
    buffs: ['sweet'],
    aimed: true,
    durationMs: C.durationMs,
  },
  {
    id: 'moonGravity',
    name: 'MOON GRAVITY',
    pair: ['bounceFloor', 'feather'],
    buffs: ['bounceFloor', 'feather'],
    aimed: false,
    durationMs: C.durationMs,
  },
  {
    id: 'guidedMissile',
    name: 'GUIDED MISSILE',
    pair: ['aimed', 'adrenaline'],
    buffs: ['adrenaline'],
    aimed: true,
    durationMs: C.guidedMissileDurationMs,
  },
  {
    id: 'titanSmash',
    name: 'TITAN SMASH',
    pair: ['wreckingBall', 'giantBall'],
    buffs: ['wreckingBall', 'giantBall'],
    aimed: false,
    durationMs: C.durationMs,
  },
]

describe('catálogo de combos', () => {
  it('tem exatamente os 8 combos na ordem determinística com nomes em inglês', () => {
    expect(COMBO_CATALOG).toHaveLength(8)
    expect(COMBOS).toBe(COMBO_CATALOG)
    expect(COMBO_IDS).toEqual(ALL_PAIRS.map((entry) => entry.id))
    expect(COMBO_CATALOG.map((combo) => [combo.id, combo.name])).toEqual(
      ALL_PAIRS.map((entry) => [entry.id, entry.name]),
    )
    expect(COMBO_CATALOG.map((combo) => [...combo.pair])).toEqual(
      ALL_PAIRS.map((entry) => [...entry.pair]),
    )
    expect(COMBO_CATALOG.map((combo) => combo.durationMs)).toEqual(
      ALL_PAIRS.map((entry) => entry.durationMs),
    )
    for (const combo of COMBO_CATALOG) {
      expect(getComboDef(combo.id)).toBe(combo)
    }
    expect(getComboDef('nope' as ComboId)).toBeUndefined()
  })

  it('durações leem TUNING.combo: 8000 ms; GUIDED MISSILE 5000 ms', () => {
    expect(TUNING.combo.durationMs).toBe(8000)
    expect(TUNING.combo.guidedMissileDurationMs).toBe(5000)
    for (const combo of COMBO_CATALOG) {
      const expected = combo.id === 'guidedMissile' ? 5000 : 8000
      expect(comboDurationFor(combo.id)).toBe(expected)
    }
  })

  it('isComboId aceita só ids do catálogo', () => {
    for (const id of COMBO_IDS) expect(isComboId(id)).toBe(true)
    for (const bad of ['nope', '', 'GOLDEN VACUUM', 42, null, undefined, {}]) {
      expect(isComboId(bad)).toBe(false)
    }
  })
})

describe('detecção de combos', () => {
  it('detecta cada um dos 8 pares isoladamente (Set e array)', () => {
    for (const entry of ALL_PAIRS) {
      const set = new Set<PowerupBuffId>(entry.buffs)
      expect(detectActiveCombos(set, entry.aimed), entry.id).toEqual([entry.id])
      expect(detectActiveCombos(entry.buffs, entry.aimed), entry.id).toEqual([entry.id])
    }
  })

  it('não detecta par parcial, buff isolado ou Aimed desarmado', () => {
    expect(detectActiveCombos([], false)).toEqual([])
    expect(detectActiveCombos(new Set(), false)).toEqual([])
    expect(detectActiveCombos(['magnet'], false)).toEqual([])
    expect(detectActiveCombos(['coinTrail'], false)).toEqual([])
    expect(detectActiveCombos(['magnet', 'coinTrail'], true)).toEqual([
      'goldenVacuum',
      'midasRocket',
    ])
    // Aimed é estado armado: sem `aimedArmed`, pares com aimed não disparam.
    expect(detectActiveCombos(['coinTrail', 'sweet', 'adrenaline'], false)).toEqual([])
    expect(detectActiveCombos(['sweet'], false)).toEqual([])
    expect(detectActiveCombos(['feather'], true)).toEqual([])
    expect(detectActiveCombos(['sweet'], true)).toEqual(['sniperShot'])
    expect(detectActiveCombos(['wreckingBall'], false)).toEqual([])
    expect(detectActiveCombos(['giantBall'], false)).toEqual([])
  })

  it('devolve múltiplos combos na ordem de prioridade do catálogo', () => {
    expect(
      detectActiveCombos(
        ['giantBall', 'wreckingBall', 'magnet', 'coinTrail', 'bounceFloor'],
        false,
      ),
    ).toEqual(['goldenVacuum', 'pinballJackpot', 'titanSmash'])

    expect(
      detectActiveCombos(
        ['sweet', 'feather', 'coinTrail', 'adrenaline', 'magnet'],
        true,
      ),
    ).toEqual(['goldenVacuum', 'midasRocket', 'bulletTime', 'sniperShot', 'guidedMissile'])
  })

  it('primaryCombo escolhe o primeiro ativo na ordem do catálogo', () => {
    expect(primaryCombo([], {}, 1000)).toBeNull()
    expect(primaryCombo(['titanSmash', 'goldenVacuum'], {}, 1000)).toBe('goldenVacuum')
    expect(primaryCombo(['sniperShot', 'bulletTime'], {}, 1000)).toBe('bulletTime')
    // Deadlines explícitos: expirados são ignorados.
    expect(
      primaryCombo(['goldenVacuum', 'pinballJackpot'], { goldenVacuum: 999, pinballJackpot: 2000 }, 1000),
    ).toBe('pinballJackpot')
    expect(
      primaryCombo(['goldenVacuum'], { goldenVacuum: 1000 }, 1000),
    ).toBeNull()
    expect(
      primaryCombo(['goldenVacuum'], { goldenVacuum: Number.NaN }, 1000),
    ).toBeNull()
  })

  it('isComboActive espelha a regra deadline > now', () => {
    expect(isComboActive(2000, 1000)).toBe(true)
    expect(isComboActive(1000, 1000)).toBe(false)
    expect(isComboActive(900, 1000)).toBe(false)
    expect(isComboActive(Number.NaN, 1000)).toBe(false)
    expect(isComboActive(Number.POSITIVE_INFINITY, 0)).toBe(false)
  })
})

describe('duração unificada', () => {
  it('estende combo e buffs participantes para now + 8000 sem mutar a entrada', () => {
    const now = 5000
    const current = { magnet: 5200, coinTrail: 20_000, adrenaline: 8000 }
    const result = extendComboDeadlines(now, 'goldenVacuum', current)
    expect(result.comboEndsAt).toBe(13000)
    expect(result.buffDeadlines).toEqual({
      magnet: 13000,
      coinTrail: 20_000,
      adrenaline: 8000,
    })
    expect(current).toEqual({ magnet: 5200, coinTrail: 20_000, adrenaline: 8000 })
  })

  it('GUIDED MISSILE usa 5000 ms e não cria deadline para aimed', () => {
    const result = extendComboDeadlines(1000, 'guidedMissile', { adrenaline: 1500 })
    expect(result.comboEndsAt).toBe(6000)
    expect(result.buffDeadlines.adrenaline).toBe(6000)
    expect('aimed' in result.buffDeadlines).toBe(false)

    const later = extendComboDeadlines(1000, 'guidedMissile', { adrenaline: 9000 })
    expect(later.buffDeadlines.adrenaline).toBe(9000)
    expect(later.comboEndsAt).toBe(6000)
  })

  it('cobre todos os pares: buffs com timer sobem para o alvo, demais são preservados', () => {
    const allBuffs: readonly PowerupBuffId[] = [
      'magnet',
      'bounceFloor',
      'sweet',
      'feather',
      'coinTrail',
      'wreckingBall',
      'adrenaline',
      'giantBall',
    ]
    for (const entry of ALL_PAIRS) {
      const [firstBuff, secondBuff] = entry.buffs
      const spare = allBuffs.find((buff) => !entry.buffs.includes(buff))
      expect(spare).toBeDefined()
      const current: Partial<Record<PowerupBuffId, number>> = {
        [spare!]: 99_000,
      }
      if (firstBuff) current[firstBuff] = 100
      if (secondBuff) current[secondBuff] = 100
      const result = extendComboDeadlines(4000, entry.id, current)
      const target = 4000 + entry.durationMs
      expect(result.comboEndsAt).toBe(target)
      if (firstBuff) {
        expect(result.buffDeadlines[firstBuff], `${entry.id}/${firstBuff}`).toBe(target)
      }
      if (secondBuff) {
        expect(result.buffDeadlines[secondBuff], `${entry.id}/${secondBuff}`).toBe(target)
      }
      expect(result.buffDeadlines[spare!], `${entry.id}/spare`).toBe(99_000)
    }
  })
})

describe('GUIDED MISSILE: steering puro', () => {
  const base = {
    x: 270,
    y: 500,
    vx: 0,
    vy: -1000,
    pointerX: 270,
    pointerY: 100,
    dt: 1 / 60,
  }

  it('move a velocidade em direção ao ponteiro (sobe e curva)', () => {
    const up = steerGuidedMissile({ ...base, pointerX: 100, pointerY: 100 })
    expect(up.vx).toBeLessThan(0)
    expect(up.vy).toBeLessThan(-1000)
    const right = steerGuidedMissile({ ...base, pointerX: 520, pointerY: 400 })
    expect(right.vx).toBeGreaterThan(0)
  })

  it('nunca ultrapassa a velocidade máxima e mantém o piso mínimo', () => {
    let vx = 4000
    let vy = 0
    for (let i = 0; i < 240; i += 1) {
      const next = steerGuidedMissile({
        ...base,
        vx,
        vy,
        pointerX: 270,
        pointerY: -200,
      })
      vx = next.vx
      vy = next.vy
      const speed = Math.hypot(vx, vy)
      expect(speed).toBeLessThanOrEqual(C.guidedMissileMaxSpeed + 1e-6)
    }
    expect(Math.hypot(vx, vy)).toBeGreaterThanOrEqual(C.guidedMissileMinSpeed - 1e-6)

    const slow = steerGuidedMissile({ ...base, vx: 0, vy: -10, pointerX: 270, pointerY: 100 })
    expect(Math.hypot(slow.vx, slow.vy)).toBeGreaterThanOrEqual(
      C.guidedMissileMinSpeed - 1e-6,
    )
  })

  it('é suave: passo menor de dt muda menos a velocidade', () => {
    const start = { ...base, vx: -1200, vy: -900, pointerX: 270, pointerY: 100 }
    const small = steerGuidedMissile({ ...start, dt: 1 / 120 })
    const large = steerGuidedMissile({ ...start, dt: 1 / 60 })
    const smallDelta = Math.hypot(small.vx - start.vx, small.vy - start.vy)
    const largeDelta = Math.hypot(large.vx - start.vx, large.vy - start.vy)
    expect(smallDelta).toBeGreaterThan(0)
    expect(smallDelta).toBeLessThan(largeDelta)
    expect(largeDelta).toBeLessThan(C.guidedMissileMaxSpeed * 0.5)
  })

  it('permite descer pouco, respeitando maxDownRatio', () => {
    let vx = 0
    let vy = -500
    for (let i = 0; i < 360; i += 1) {
      const next = steerGuidedMissile({
        ...base,
        vx,
        vy,
        pointerX: 270,
        pointerY: 1000,
      })
      vx = next.vx
      vy = next.vy
      const speed = Math.hypot(vx, vy)
      expect(vy).toBeLessThanOrEqual(C.guidedMissileMaxDownRatio * speed + 1e-6)
    }
    expect(vy).toBeGreaterThan(0)
    expect(vy).toBeLessThanOrEqual(C.guidedMissileMaxDownRatio * C.guidedMissileMaxSpeed)
  })

  it('não trava em dt = 0 e preserva a velocidade', () => {
    const result = steerGuidedMissile({ ...base, dt: 0 })
    expect(result).toEqual({ vx: base.vx, vy: base.vy })
    const invalid = steerGuidedMissile({ ...base, dt: Number.NaN })
    expect(invalid).toEqual({ vx: base.vx, vy: base.vy })
    expect(Number.isFinite(steerGuidedMissile({ ...base, dt: 0.016 }).vy)).toBe(true)
  })

  it('impede sair pelas paredes laterais (clamp de vx)', () => {
    const left = steerGuidedMissile({
      ...base,
      x: W.wallWidth + TUNING.ball.radius,
      vx: -100,
      pointerX: 0,
      pointerY: 400,
    })
    expect(left.vx).toBeGreaterThanOrEqual(0)
    const right = steerGuidedMissile({
      ...base,
      x: W.width - W.wallWidth - TUNING.ball.radius,
      vx: 100,
      pointerX: W.width,
      pointerY: 400,
    })
    expect(right.vx).toBeLessThanOrEqual(0)
  })
})

describe('MIDAS ROCKET: rastro de coin_special', () => {
  it('gera moedas espaçadas por 44 u ao longo da subida vertical até o ápice', () => {
    const trail = midasRocketTrail({
      x: 270,
      y: 900,
      vx: 0,
      vy: -3300,
      spacing: C.midasTrailSpacing,
      maxCoins: 10,
    })
    expect(trail).toHaveLength(10)
    expect(trail[0]!.x).toBeCloseTo(270, 5)
    expect(trail[0]!.y).toBeCloseTo(900 - C.midasTrailSpacing, 4)
    for (let i = 1; i < trail.length; i += 1) {
      expect(trail[i]!.y).toBeLessThan(trail[i - 1]!.y)
      expect(trail[i - 1]!.y - trail[i]!.y).toBeCloseTo(C.midasTrailSpacing, 3)
    }
  })

  it('segue a diagonal, respeita o teto de moedas e clampa nas paredes', () => {
    const capped = midasRocketTrail({ x: 270, y: 900, vx: 0, vy: -3300 })
    expect(capped).toHaveLength(C.midasTrailMaxCoins)

    const diagonal = midasRocketTrail({
      x: 270,
      y: 900,
      vx: 700,
      vy: -2600,
      maxCoins: 8,
    })
    expect(diagonal).toHaveLength(8)
    for (let i = 1; i < diagonal.length; i += 1) {
      expect(diagonal[i]!.y).toBeLessThan(diagonal[i - 1]!.y)
      expect(diagonal[i]!.x).toBeGreaterThan(diagonal[i - 1]!.x)
      const step = Math.hypot(
        diagonal[i]!.x - diagonal[i - 1]!.x,
        diagonal[i]!.y - diagonal[i - 1]!.y,
      )
      expect(step).toBeGreaterThan(C.midasTrailSpacing * 0.95)
    }

    const wallShot = midasRocketTrail({
      x: 520,
      y: 900,
      vx: 3200,
      vy: -3000,
      maxCoins: 20,
    })
    expect(wallShot.length).toBeGreaterThan(0)
    for (const coin of wallShot) {
      expect(coin.x).toBeLessThanOrEqual(W.width - W.wallWidth - COLLECT.coinSpecialRadius)
      expect(coin.x).toBeGreaterThanOrEqual(W.wallWidth + COLLECT.coinSpecialRadius)
    }
  })

  it('sem subida (vy >= 0) devolve lista vazia', () => {
    expect(midasRocketTrail({ x: 270, y: 500, vx: 300, vy: 0 })).toEqual([])
    expect(midasRocketTrail({ x: 270, y: 500, vx: 300, vy: 400 })).toEqual([])
  })
})

describe('PINBALL JACKPOT: chafariz de moedas', () => {
  const floorY = 1080
  const base = { x: 270, floorY, rng: mulberry32(1337) }

  it('gera de 6 a 8 moedas acima do piso, dos dois lados e dentro das paredes', () => {
    const counts = new Set<number>()
    for (let seed = 1; seed <= 60; seed += 1) {
      const coins = pinballFountainCoins({ ...base, rng: mulberry32(seed) })
      counts.add(coins.length)
      expect(coins.length).toBeGreaterThanOrEqual(C.pinballFountainMin)
      expect(coins.length).toBeLessThanOrEqual(C.pinballFountainMax)

      let left = 0
      let right = 0
      for (const coin of coins) {
        expect(coin.y).toBeLessThan(floorY)
        expect(coin.y).toBeLessThanOrEqual(floorY - COLLECT.coinRadius + 1e-6)
        expect(coin.x).toBeGreaterThanOrEqual(W.wallWidth + COLLECT.coinRadius - 1e-6)
        expect(coin.x).toBeLessThanOrEqual(W.width - W.wallWidth - COLLECT.coinRadius + 1e-6)
        expect(coin.vy).toBeLessThan(0)
        if (coin.x < 270) left += 1
        if (coin.x > 270) right += 1
      }
      expect(left).toBeGreaterThan(0)
      expect(right).toBeGreaterThan(0)
    }
    expect(counts.has(6)).toBe(true)
    expect(counts.has(8)).toBe(true)
  })

  it('é determinístico com o mesmo RNG e clampa perto das bordas', () => {
    const a = pinballFountainCoins({ ...base, rng: mulberry32(999) })
    const b = pinballFountainCoins({ ...base, rng: mulberry32(999) })
    expect(a).toEqual(b)

    for (const centerX of [25, 515]) {
      const coins = pinballFountainCoins({ ...base, x: centerX, rng: mulberry32(42) })
      for (const coin of coins) {
        expect(coin.x).toBeGreaterThanOrEqual(W.wallWidth + COLLECT.coinRadius - 1e-6)
        expect(coin.x).toBeLessThanOrEqual(
          W.width - W.wallWidth - COLLECT.coinRadius + 1e-6,
        )
        expect(coin.y).toBeLessThan(floorY)
      }
    }
  })

  it('respeita overrides de contagem mínima/máxima', () => {
    const coins = pinballFountainCoins({
      ...base,
      rng: mulberry32(3),
      minCoins: 3,
      maxCoins: 3,
    })
    expect(coins).toHaveLength(3)
  })
})

describe('descoberta de combos (save)', () => {
  it('sanitizeDiscoveredCombos filtra inválidos e deduplica preservando a ordem', () => {
    expect(sanitizeDiscoveredCombos(undefined)).toEqual([])
    expect(sanitizeDiscoveredCombos('goldenVacuum')).toEqual([])
    expect(
      sanitizeDiscoveredCombos([
        'titanSmash',
        'bogus',
        'goldenVacuum',
        'titanSmash',
        42,
        null,
        'guidedMissile',
      ]),
    ).toEqual(['titanSmash', 'goldenVacuum', 'guidedMissile'])
  })

  it('addDiscoveredCombo adiciona sem mutar, sem duplicar e ignora inválidos', () => {
    const start: ComboId[] = ['goldenVacuum']
    const added = addDiscoveredCombo(start, 'guidedMissile')
    expect(added).toEqual(['goldenVacuum', 'guidedMissile'])
    expect(start).toEqual(['goldenVacuum'])

    const again = addDiscoveredCombo(added, 'goldenVacuum')
    expect(again).toEqual(['goldenVacuum', 'guidedMissile'])
    expect(again).not.toBe(added)

    const invalid = addDiscoveredCombo(added, 'nope' as ComboId)
    expect(invalid).toEqual(['goldenVacuum', 'guidedMissile'])
    expect(addDiscoveredCombo(undefined, 'bulletTime')).toEqual(['bulletTime'])
  })
})
