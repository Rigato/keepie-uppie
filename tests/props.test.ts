import { describe, expect, it } from 'vitest'
import {
  PROPS,
  PROP_IDS,
  birdFlapPose,
  birdSpriteMetrics,
  fitPropSize,
  propAssetPath,
  propTextureKey,
} from '../src/core/props'
import { TUNING } from '../src/game/tuning'

describe('catálogo de props PNG', () => {
  it('lista os 5 props com dimensões nativas conhecidas', () => {
    expect(PROP_IDS).toEqual(['sparrow', 'kite', 'satellite', 'skyline_left', 'skyline_right'])
    expect(PROPS).toHaveLength(5)
    expect(PROPS.find((p) => p.id === 'sparrow')).toMatchObject({ width: 160, height: 151 })
    expect(PROPS.find((p) => p.id === 'kite')).toMatchObject({ width: 120, height: 140 })
    expect(PROPS.find((p) => p.id === 'satellite')).toMatchObject({ width: 160, height: 128 })
    expect(PROPS.find((p) => p.id === 'skyline_left')).toMatchObject({ width: 180, height: 844 })
    expect(PROPS.find((p) => p.id === 'skyline_right')).toMatchObject({ width: 180, height: 801 })
  })

  it('não inclui mais crate nem water_tank', () => {
    expect(PROP_IDS).not.toContain('crate')
    expect(PROP_IDS).not.toContain('water_tank')
    expect(PROPS.find((p) => (p.id as string) === 'crate')).toBeUndefined()
    expect(PROPS.find((p) => (p.id as string) === 'water_tank')).toBeUndefined()
  })

  it('usa caminhos estritamente relativos e chaves únicas', () => {
    const keys = new Set<string>()
    for (const id of PROP_IDS) {
      const path = propAssetPath(id)
      expect(path).toBe(`./assets/props/${id}.png`)
      expect(path.startsWith('./')).toBe(true)
      expect(path.includes('//')).toBe(false)
      expect(/^https?:/i.test(path)).toBe(false)
      const key = propTextureKey(id)
      expect(key).toBe(`keepie-prop-${id}`)
      expect(keys.has(key)).toBe(false)
      keys.add(key)
    }
    expect(keys.size).toBe(5)
  })
})

describe('fitPropSize', () => {
  it('preserva a proporção e cabe na caixa', () => {
    const out = fitPropSize(160, 151, 106, 21)
    expect(out.width).toBeLessThanOrEqual(106 + 1e-9)
    expect(out.height).toBeLessThanOrEqual(21 + 1e-9)
    expect(out.width / out.height).toBeCloseTo(160 / 151, 8)
    expect(out.height).toBeCloseTo(21, 8)
  })

  it('trata dimensões inválidas sem gerar NaN', () => {
    for (const out of [
      fitPropSize(0, 0, 10, 10),
      fitPropSize(Number.NaN, 100, 10, 10),
      fitPropSize(100, 100, -1, 0),
    ]) {
      expect(Number.isFinite(out.scale)).toBe(true)
      expect(Number.isFinite(out.width)).toBe(true)
      expect(Number.isFinite(out.height)).toBe(true)
      expect(out.scale).toBeGreaterThan(0)
    }
  })
})

describe('birdSpriteMetrics', () => {
  it('cabe na hitbox com folga para as asas e mantém a proporção do PNG', () => {
    const hitWidth = TUNING.obstacle.birdWidth
    const hitHeight = TUNING.obstacle.birdHeight
    const v = TUNING.obstacle.birdVisual
    const out = birdSpriteMetrics(160, 151, hitWidth, hitHeight)
    expect(out.scale).toBeGreaterThan(0)
    expect(out.displayWidth / out.displayHeight).toBeCloseTo(160 / 151, 8)
    expect(out.displayWidth).toBeLessThanOrEqual(hitWidth * v.widthFactor + 1e-9)
    expect(out.displayHeight).toBeLessThanOrEqual(hitHeight * v.heightFactor + 1e-9)
    // Leve folga visual: o sprite é maior que a hitbox, mas sem exagero.
    expect(out.displayWidth).toBeGreaterThan(hitWidth)
    expect(out.displayWidth).toBeLessThan(hitWidth * 1.6)
  })

  it('é seguro com dimensões de textura inválidas', () => {
    const out = birdSpriteMetrics(0, 0, 37, 21)
    expect(Number.isFinite(out.displayWidth)).toBe(true)
    expect(Number.isFinite(out.displayHeight)).toBe(true)
    expect(out.displayWidth).toBeGreaterThan(0)
  })
})

describe('birdFlapPose', () => {
  it('começa neutro e respeita os limites de batida/squash', () => {
    const v = TUNING.obstacle.birdVisual
    const start = birdFlapPose(0, 0)
    expect(start.rotation).toBe(0)
    expect(start.scaleX).toBe(1)
    expect(start.scaleY).toBe(1)
    expect(start.offsetY).toBe(0)

    for (let t = 0; t <= 900; t += 37) {
      const pose = birdFlapPose(t, 123)
      expect(Math.abs(pose.rotation)).toBeLessThanOrEqual(v.flapAngleRad + 1e-9)
      expect(pose.scaleX).toBeGreaterThanOrEqual(1 - v.flapSquashX - 1e-9)
      expect(pose.scaleX).toBeLessThanOrEqual(1 + 1e-9)
      expect(pose.scaleY).toBeGreaterThanOrEqual(1 - 1e-9)
      expect(pose.scaleY).toBeLessThanOrEqual(1 + v.flapSquashY + 1e-9)
      expect(pose.offsetY).toBeLessThanOrEqual(0)
      expect(pose.offsetY).toBeGreaterThanOrEqual(-v.flapBobPx - 1e-9)
    }
  })

  it('é periódica e a fase equivale a deslocar o tempo', () => {
    const period = TUNING.obstacle.birdVisual.flapPeriodMs
    const a = birdFlapPose(400, 0)
    const b = birdFlapPose(400 + period, 0)
    expect(b.rotation).toBeCloseTo(a.rotation, 8)
    expect(b.scaleX).toBeCloseTo(a.scaleX, 8)
    expect(b.scaleY).toBeCloseTo(a.scaleY, 8)
    expect(b.offsetY).toBeCloseTo(a.offsetY, 8)

    const withPhase = birdFlapPose(250, 180)
    const shifted = birdFlapPose(250 + 180, 0)
    expect(withPhase.rotation).toBeCloseTo(shifted.rotation, 8)
    expect(withPhase.scaleY).toBeCloseTo(shifted.scaleY, 8)
  })

  it('trata entradas inválidas como zero', () => {
    const pose = birdFlapPose(Number.NaN, Number.NaN)
    expect(pose).toEqual({ rotation: 0, scaleX: 1, scaleY: 1, offsetY: 0 })
  })
})
