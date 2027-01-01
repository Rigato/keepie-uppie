import { describe, expect, it } from 'vitest'
import {
  applyBarrierAntiLoop,
  barrierAntiLoopSide,
  barrierBounce,
  circleCircleHit,
  circleRectHit,
  circleRotatedRectHit,
  EMPTY_BARRIER_REPEAT_STATE,
  isBarrierAntiLoop,
  nextBarrierRepeatState,
  reflectVelocity,
  wallBounce,
} from '../src/core/collision'
import { TUNING } from '../src/game/tuning'

const bar = { x: 100, y: 200, width: 200, height: 20 }

describe('circleRectHit', () => {
  it('acerta por cima com normal para cima', () => {
    const hit = circleRectHit(200, 195, 10, bar)
    expect(hit).not.toBeNull()
    expect(hit?.normal).toEqual({ x: 0, y: -1 })
    expect(hit?.penetration).toBeCloseTo(5, 5)
    expect(hit?.point).toEqual({ x: 200, y: 200 })
  })

  it('acerta por baixo com normal para baixo', () => {
    const hit = circleRectHit(200, 225, 10, bar)
    expect(hit?.normal).toEqual({ x: 0, y: 1 })
    expect(hit?.penetration).toBeCloseTo(5, 5)
  })

  it('acerta pela esquerda com normal horizontal', () => {
    const hit = circleRectHit(90, 210, 14, bar)
    expect(hit?.normal).toEqual({ x: -1, y: 0 })
    expect(hit?.penetration).toBeCloseTo(4, 5)
  })

  it('não acerta quando está longe', () => {
    expect(circleRectHit(200, 150, 10, bar)).toBeNull()
    expect(circleRectHit(50, 210, 10, bar)).toBeNull()
  })

  it('resolve centro dentro do retângulo pelo lado mais próximo', () => {
    const hit = circleRectHit(200, 208, 10, bar)
    expect(hit?.normal).toEqual({ x: 0, y: -1 })
    expect(hit?.penetration).toBeCloseTo(18, 5)
  })
})

describe('circleCircleHit', () => {
  it('detecta sobreposição e devolve a normal de B para A', () => {
    const hit = circleCircleHit(100, 100, 20, 130, 100, 20)
    expect(hit).not.toBeNull()
    expect(hit?.normal).toEqual({ x: -1, y: 0 })
    expect(hit?.penetration).toBeCloseTo(10, 5)
  })

  it('no limite exato conta como contato sem penetração', () => {
    const hit = circleCircleHit(0, 0, 10, 20, 0, 10)
    expect(hit).not.toBeNull()
    expect(hit?.penetration).toBeCloseTo(0, 5)
    expect(circleCircleHit(0, 0, 10, 20.01, 0, 10)).toBeNull()
  })
})

describe('circleRotatedRectHit', () => {
  it('sem rotação se comporta como o retângulo alinhado', () => {
    const hit = circleRotatedRectHit(200, 190, 10, 200, 200, 120, 14, 0)
    expect(hit).not.toBeNull()
    expect(hit?.normal.x).toBeCloseTo(0, 5)
    expect(hit?.normal.y).toBeCloseTo(-1, 5)
  })

  it('gira a normal junto com a barra', () => {
    // Barra 120×14 girada 90° vira uma parede vertical em x=200.
    const hit = circleRotatedRectHit(190, 200, 10, 200, 200, 120, 14, Math.PI / 2)
    expect(hit).not.toBeNull()
    expect(hit?.normal.x).toBeCloseTo(-1, 5)
    expect(hit?.normal.y).toBeCloseTo(0, 5)
  })

  it('não acerta longe da barra girada', () => {
    expect(
      circleRotatedRectHit(100, 100, 10, 200, 200, 120, 14, Math.PI / 5),
    ).toBeNull()
  })
})

describe('reflectVelocity', () => {
  it('reflete queda em superfície horizontal', () => {
    expect(reflectVelocity(0, 100, { x: 0, y: -1 })).toEqual({ vx: 0, vy: -100 })
  })

  it('reflete velocidade lateral em parede', () => {
    expect(reflectVelocity(-100, 0, { x: 1, y: 0 })).toEqual({ vx: 100, vy: 0 })
  })

  it('preserva o ângulo espelhado na diagonal', () => {
    expect(reflectVelocity(80, 100, { x: 0, y: -1 })).toEqual({ vx: 80, vy: -100 })
  })

  it('aplica restituição', () => {
    const v = reflectVelocity(0, 100, { x: 0, y: -1 }, 0.9)
    expect(v.vy).toBeCloseTo(-90, 5)
  })
})

describe('wallBounce', () => {
  it('inverte o sentido e aplica a restituição', () => {
    expect(wallBounce(600, 'left', 0.8)).toBeCloseTo(480, 5)
    expect(wallBounce(-600, 'right', 0.8)).toBeCloseTo(-480, 5)
  })

  it('preserva a velocidade quando a restituição é 1', () => {
    expect(wallBounce(-900, 'left', 1)).toBeCloseTo(900, 5)
    expect(wallBounce(900, 'right', 1)).toBeCloseTo(-900, 5)
  })

  it('amortece quiques encadeados até a bola parar de pinballar', () => {
    const restitution = 0.8
    let vx = 1800
    for (let i = 0; i < 8; i += 1) {
      vx = wallBounce(vx, i % 2 === 0 ? 'left' : 'right', restitution)
      expect(Math.abs(vx)).toBeLessThan(1800)
    }
    // Depois de 4 quiques, a bola ainda tem ~41% da velocidade; depois de 8,
    // ~17%. O suficiente para continuar viva sem atravessar a tela de graça.
    expect(Math.abs(vx) / 1800).toBeCloseTo(restitution ** 8, 5)
    expect(Math.abs(vx) / 1800).toBeLessThan(0.2)
  })
})

describe('barrierBounce', () => {
  const o = TUNING.obstacle

  it('transforma queda em subida', () => {
    const bounced = barrierBounce(0, 900, 1)
    expect(bounced.vy).toBeLessThan(0)
    expect(bounced.vy).toBeCloseTo(-900 * o.barrierRestitution, 5)
  })

  it('garante o lift mínimo mesmo num toque quase parado', () => {
    expect(barrierBounce(0, 0, 1).vy).toBeCloseTo(-o.barrierMinLift, 5)
    expect(barrierBounce(0, 10, -1).vy).toBeCloseTo(-o.barrierMinLift, 5)
  })

  it('sai para o lado esquerdo ou direito conforme o impacto', () => {
    expect(barrierBounce(0, 900, -1).vx).toBeLessThan(0)
    expect(barrierBounce(0, 900, 1).vx).toBeGreaterThan(0)
    expect(barrierBounce(0, 900, -1).vx).toBeCloseTo(-o.barrierSideKick, 5)
    expect(barrierBounce(0, 900, 1).vx).toBeCloseTo(o.barrierSideKick, 5)
  })

  it('carrega parte do vx de entrada até o teto lateral', () => {
    const carried = barrierBounce(1000, 900, 1)
    expect(carried.vx).toBeCloseTo(o.barrierSideKick + 1000 * o.barrierSideCarry, 5)
    expect(carried.vx).toBeLessThan(o.barrierMaxSide)

    const capped = barrierBounce(10000, 900, -1)
    expect(capped.vx).toBeCloseTo(-o.barrierMaxSide, 5)
    expect(Math.abs(capped.vx)).toBeLessThanOrEqual(o.barrierMaxSide)
  })

  it('entrada centrada ainda sai com o chute lateral mínimo', () => {
    expect(barrierBounce(0, 400, 1)).toEqual({
      vx: o.barrierSideKick,
      vy: -o.barrierMinLift,
    })
  })

  it('valores inválidos caem no mínimo, sem travar a bola', () => {
    expect(barrierBounce(Number.NaN, Number.NaN, Number.NaN as -1 | 1)).toEqual({
      vx: o.barrierSideKick,
      vy: -o.barrierMinLift,
    })
    expect(barrierBounce(Number.POSITIVE_INFINITY, -50, -1)).toEqual({
      vx: -o.barrierSideKick,
      vy: -o.barrierMinLift,
    })
  })
})

describe('barrierBounce com jitter (B9.1.3)', () => {
  const o = TUNING.obstacle
  const baseLift = Math.max(o.barrierMinLift, 900 * o.barrierRestitution)

  it('sem jitter, jitter zerado ou objeto vazio é idêntico ao determinístico', () => {
    const deterministico = barrierBounce(200, 900, 1)
    expect(barrierBounce(200, 900, 1, undefined)).toEqual(deterministico)
    expect(barrierBounce(200, 900, 1, {})).toEqual(deterministico)
    expect(barrierBounce(200, 900, 1, { lift: 0, side: 0 })).toEqual(deterministico)
    // `side: 0` isolado também não mexe no lateral, e vice-versa.
    expect(barrierBounce(200, 900, -1, { side: 0 })).toEqual(barrierBounce(200, 900, -1))
    expect(barrierBounce(200, 900, -1, { lift: 0 })).toEqual(barrierBounce(200, 900, -1))
  })

  it('lift +1/-1 aplica ±barrierLiftJitter sobre o lift e preserva o lateral', () => {
    const up = barrierBounce(0, 900, 1, { lift: 1 })
    expect(up.vy).toBeCloseTo(-baseLift * (1 + o.barrierLiftJitter), 5)
    expect(up.vx).toBeCloseTo(o.barrierSideKick, 5)

    const down = barrierBounce(0, 900, 1, { lift: -1 })
    expect(down.vy).toBeCloseTo(-baseLift * (1 - o.barrierLiftJitter), 5)
    expect(down.vx).toBeCloseTo(o.barrierSideKick, 5)
    expect(Math.abs(down.vy)).toBeLessThan(Math.abs(barrierBounce(0, 900, 1).vy))
  })

  it('lift jitter também varia o piso barrierMinLift (toque quase parado)', () => {
    expect(barrierBounce(0, 0, 1, { lift: 1 }).vy).toBeCloseTo(
      -o.barrierMinLift * (1 + o.barrierLiftJitter),
      5,
    )
    expect(barrierBounce(0, 0, 1, { lift: -1 }).vy).toBeCloseTo(
      -o.barrierMinLift * (1 - o.barrierLiftJitter),
      5,
    )
  })

  it('side +1/-1 aplica ±barrierSideJitter sobre o lateral e preserva lift', () => {
    const right = barrierBounce(0, 900, 1, { side: 1 })
    expect(right.vx).toBeCloseTo(o.barrierSideKick * (1 + o.barrierSideJitter), 5)
    expect(right.vy).toBeCloseTo(-baseLift, 5)

    const left = barrierBounce(0, 900, 1, { side: -1 })
    expect(left.vx).toBeCloseTo(o.barrierSideKick * (1 - o.barrierSideJitter), 5)
    expect(left.vy).toBeCloseTo(-baseLift, 5)

    // Direção continua vindo do lado do impacto, nunca do jitter.
    expect(barrierBounce(0, 900, -1, { side: 1 }).vx).toBeLessThan(0)
    expect(barrierBounce(0, 900, -1, { side: -1 }).vx).toBeLessThan(0)
  })

  it('barrierMaxSide continua sendo o teto depois de aplicar o fator lateral', () => {
    // Base em 95% do teto: com side +1 o fator empurraria acima do limite.
    const vxNearCap = (o.barrierMaxSide * 0.95 - o.barrierSideKick) / o.barrierSideCarry
    const base = o.barrierSideKick + vxNearCap * o.barrierSideCarry
    expect(base).toBeGreaterThan(0)
    expect(base * (1 + o.barrierSideJitter)).toBeGreaterThan(o.barrierMaxSide)

    const capped = barrierBounce(vxNearCap, 900, 1, { side: 1 })
    expect(capped.vx).toBeCloseTo(o.barrierMaxSide, 5)
    expect(capped.vx).toBeLessThanOrEqual(o.barrierMaxSide)

    const cappedNeg = barrierBounce(10000, 900, -1, { side: 1 })
    expect(cappedNeg.vx).toBeCloseTo(-o.barrierMaxSide, 5)
    expect(Math.abs(cappedNeg.vx)).toBeLessThanOrEqual(o.barrierMaxSide)

    // Sem estourar o teto, o fator negativo reduz proporcionalmente.
    expect(barrierBounce(vxNearCap, 900, 1, { side: -1 }).vx).toBeCloseTo(
      base * (1 - o.barrierSideJitter),
      5,
    )
  })

  it('valores fora de [-1,1] são clampados; NaN/±Infinity/ausentes viram 0', () => {
    const liftPlus = barrierBounce(0, 900, 1, { lift: 1 })
    const liftMinus = barrierBounce(0, 900, 1, { lift: -1 })
    expect(barrierBounce(0, 900, 1, { lift: 5 })).toEqual(liftPlus)
    expect(barrierBounce(0, 900, 1, { lift: 1.5 })).toEqual(liftPlus)
    expect(barrierBounce(0, 900, 1, { lift: -7 })).toEqual(liftMinus)
    expect(barrierBounce(0, 900, 1, { lift: -1.2 })).toEqual(liftMinus)

    const sidePlus = barrierBounce(0, 900, 1, { side: 1 })
    const sideMinus = barrierBounce(0, 900, 1, { side: -1 })
    expect(barrierBounce(0, 900, 1, { side: 3 })).toEqual(sidePlus)
    expect(barrierBounce(0, 900, 1, { side: -99 })).toEqual(sideMinus)

    const deterministico = barrierBounce(0, 900, 1)
    expect(barrierBounce(0, 900, 1, { lift: Number.NaN, side: Number.NaN })).toEqual(deterministico)
    expect(barrierBounce(0, 900, 1, { lift: Number.POSITIVE_INFINITY })).toEqual(deterministico)
    expect(barrierBounce(0, 900, 1, { lift: Number.NEGATIVE_INFINITY })).toEqual(deterministico)
    expect(barrierBounce(0, 900, 1, { side: Number.POSITIVE_INFINITY })).toEqual(deterministico)
    expect(barrierBounce(0, 900, 1, { side: Number.NEGATIVE_INFINITY })).toEqual(deterministico)
  })

  it('entradas não-finitas de vx/vy seguem saneadas mesmo com jitter', () => {
    expect(barrierBounce(Number.NaN, Number.NaN, 1, { lift: 1, side: 1 })).toEqual({
      vx: o.barrierSideKick * (1 + o.barrierSideJitter),
      vy: -o.barrierMinLift * (1 + o.barrierLiftJitter),
    })
  })

  it('nunca devolve lateral negativo', () => {
    const bounced = barrierBounce(0, 900, -1, { side: -1 })
    expect(bounced.vx).toBeCloseTo(-o.barrierSideKick * (1 - o.barrierSideJitter), 5)
    expect(bounced.vx).toBeLessThan(0)
    expect(barrierBounce(0, 900, 1, { side: -1 }).vx).toBeGreaterThan(0)
  })
})

describe('anti-loop da barreira (B9.1.3)', () => {
  const o = TUNING.obstacle
  const windowMs = o.barrierAntiLoopWindowMs

  it('estado vazio começa sem barreira e sem repetição', () => {
    expect(EMPTY_BARRIER_REPEAT_STATE).toEqual({
      barrierKey: null,
      lastHitAt: Number.NEGATIVE_INFINITY,
      repeatCount: 0,
    })
    expect(isBarrierAntiLoop(EMPTY_BARRIER_REPEAT_STATE.repeatCount)).toBe(false)
    expect(isBarrierAntiLoop(0)).toBe(false)
    expect(isBarrierAntiLoop(1)).toBe(false)
    expect(isBarrierAntiLoop(2)).toBe(true)
    expect(isBarrierAntiLoop(3)).toBe(true)
    expect(isBarrierAntiLoop(Number.NaN)).toBe(false)
    expect(isBarrierAntiLoop(-3)).toBe(false)
    expect(isBarrierAntiLoop(Number.POSITIVE_INFINITY)).toBe(false)
  })

  it('1º contato conta 1; 2º e 3º na mesma barreira dentro da janela sobem e disparam anti-loop', () => {
    const s1 = nextBarrierRepeatState(EMPTY_BARRIER_REPEAT_STATE, 'bar-1', 1000)
    expect(s1).toEqual({ barrierKey: 'bar-1', lastHitAt: 1000, repeatCount: 1 })
    expect(isBarrierAntiLoop(s1.repeatCount)).toBe(false)

    const s2 = nextBarrierRepeatState(s1, 'bar-1', 1500)
    expect(s2.repeatCount).toBe(2)
    expect(s2.lastHitAt).toBe(1500)
    expect(isBarrierAntiLoop(s2.repeatCount)).toBe(true)

    const s3 = nextBarrierRepeatState(s2, 'bar-1', 2000)
    expect(s3.repeatCount).toBe(3)
    expect(isBarrierAntiLoop(s3.repeatCount)).toBe(true)
  })

  it('barreira diferente zera a sequência', () => {
    const s1 = nextBarrierRepeatState(EMPTY_BARRIER_REPEAT_STATE, 'bar-1', 1000)
    const s2 = nextBarrierRepeatState(s1, 'bar-1', 1200)
    expect(s2.repeatCount).toBe(2)

    const other = nextBarrierRepeatState(s2, 'bar-2', 1300)
    expect(other).toEqual({ barrierKey: 'bar-2', lastHitAt: 1300, repeatCount: 1 })
    expect(isBarrierAntiLoop(other.repeatCount)).toBe(false)

    // Voltar para a primeira barreira logo depois também recomeça em 1.
    const back = nextBarrierRepeatState(other, 'bar-1', 1400)
    expect(back.repeatCount).toBe(1)
  })

  it('mesma barreira após a janela recomeça; borda exata = windowMs ainda conta', () => {
    const s1 = nextBarrierRepeatState(EMPTY_BARRIER_REPEAT_STATE, 'bar-1', 1000)

    const exactBoundary = nextBarrierRepeatState(s1, 'bar-1', 1000 + windowMs)
    expect(exactBoundary.repeatCount).toBe(2)
    expect(isBarrierAntiLoop(exactBoundary.repeatCount)).toBe(true)

    const expired = nextBarrierRepeatState(s1, 'bar-1', 1000 + windowMs + 1)
    expect(expired).toEqual({ barrierKey: 'bar-1', lastHitAt: 1000 + windowMs + 1, repeatCount: 1 })
    expect(isBarrierAntiLoop(expired.repeatCount)).toBe(false)
  })

  it('mede a janela a partir do último toque (cada toque renova o timestamp)', () => {
    // 1000 → 2500 (1500ms ≤ 1800) = 2; 2500 → 4000 (1500ms ≤ 1800) = 3 mesmo
    // com 3000ms desde o primeiro toque.
    let state = nextBarrierRepeatState(EMPTY_BARRIER_REPEAT_STATE, 'k', 1000)
    state = nextBarrierRepeatState(state, 'k', 2500)
    expect(state.repeatCount).toBe(2)
    state = nextBarrierRepeatState(state, 'k', 4000)
    expect(state.repeatCount).toBe(3)
    // 4000 → 5801 (1801ms > 1800) recomeça.
    state = nextBarrierRepeatState(state, 'k', 5801)
    expect(state.repeatCount).toBe(1)
  })

  it('janela customizada e janelas inválidas', () => {
    const s1 = nextBarrierRepeatState(EMPTY_BARRIER_REPEAT_STATE, 'k', 1000, 500)
    expect(nextBarrierRepeatState(s1, 'k', 1500, 500).repeatCount).toBe(2)
    expect(nextBarrierRepeatState(s1, 'k', 1501, 500).repeatCount).toBe(1)
    // Janela 0 só repete no mesmo timestamp.
    const zero = nextBarrierRepeatState(EMPTY_BARRIER_REPEAT_STATE, 'k', 1000, 0)
    expect(nextBarrierRepeatState(zero, 'k', 1000, 0).repeatCount).toBe(2)
    expect(nextBarrierRepeatState(zero, 'k', 1001, 0).repeatCount).toBe(1)
    // Negativa/NaN/Infinity caem no padrão de TUNING.obstacle.
    expect(nextBarrierRepeatState(s1, 'k', 1000 + windowMs, -10).repeatCount).toBe(2)
    expect(nextBarrierRepeatState(s1, 'k', 1000 + windowMs, Number.NaN).repeatCount).toBe(2)
    expect(
      nextBarrierRepeatState(s1, 'k', 1000 + windowMs + 1, Number.POSITIVE_INFINITY).repeatCount,
    ).toBe(1)
  })

  it('tempos retroativos/inválidos recomeçam a sequência', () => {
    const s1 = nextBarrierRepeatState(EMPTY_BARRIER_REPEAT_STATE, 'k', 1000)
    const s2 = nextBarrierRepeatState(s1, 'k', 1200)
    expect(s2.repeatCount).toBe(2)

    // Retroativo: não pode repetir e atualiza o relógio para o novo toque.
    const retro = nextBarrierRepeatState(s2, 'k', 900)
    expect(retro).toEqual({ barrierKey: 'k', lastHitAt: 900, repeatCount: 1 })
    const afterRetro = nextBarrierRepeatState(retro, 'k', 1000)
    expect(afterRetro.repeatCount).toBe(2)

    // now inválido: zera a sequência e não deixa o próximo toque repetir.
    const nanTime = nextBarrierRepeatState(afterRetro, 'k', Number.NaN)
    expect(nanTime.repeatCount).toBe(1)
    expect(nanTime.lastHitAt).toBe(Number.NEGATIVE_INFINITY)
    expect(nextBarrierRepeatState(nanTime, 'k', 5000).repeatCount).toBe(1)

    const infTime = nextBarrierRepeatState(nanTime, 'k', Number.POSITIVE_INFINITY)
    expect(infTime.repeatCount).toBe(1)
    expect(infTime.lastHitAt).toBe(Number.NEGATIVE_INFINITY)
  })

  it('chaves inválidas (vazia/NaN/±Infinity) nunca contam como a mesma barreira', () => {
    const empty1 = nextBarrierRepeatState(EMPTY_BARRIER_REPEAT_STATE, '', 1000)
    expect(empty1).toEqual({ barrierKey: null, lastHitAt: 1000, repeatCount: 1 })
    expect(nextBarrierRepeatState(empty1, '', 1100).repeatCount).toBe(1)

    const nan1 = nextBarrierRepeatState(EMPTY_BARRIER_REPEAT_STATE, Number.NaN, 1000)
    expect(nan1.barrierKey).toBeNull()
    expect(nan1.repeatCount).toBe(1)
    expect(nextBarrierRepeatState(nan1, Number.NaN, 1100).repeatCount).toBe(1)

    // Chaves válidas (string, número e 0) funcionam normalmente.
    const zeroKey = nextBarrierRepeatState(EMPTY_BARRIER_REPEAT_STATE, 0, 1000)
    expect(zeroKey.barrierKey).toBe(0)
    expect(nextBarrierRepeatState(zeroKey, 0, 1100).repeatCount).toBe(2)
  })

  it('estado anterior inconsistente é saneado (repeatCount não-finito/<1 conta como 0)', () => {
    const broken = { barrierKey: 'k', lastHitAt: 1000, repeatCount: Number.NaN }
    expect(nextBarrierRepeatState(broken, 'k', 1100).repeatCount).toBe(1)

    const negative = { barrierKey: 'k', lastHitAt: 1000, repeatCount: -5 }
    expect(nextBarrierRepeatState(negative, 'k', 1100).repeatCount).toBe(1)

    const fractional = { barrierKey: 'k', lastHitAt: 1000, repeatCount: 1.9 }
    expect(nextBarrierRepeatState(fractional, 'k', 1100).repeatCount).toBe(2)

    const badTime = { barrierKey: 'k', lastHitAt: Number.NaN, repeatCount: 4 }
    expect(nextBarrierRepeatState(badTime, 'k', 1100).repeatCount).toBe(1)
  })

  it('não muta o estado de entrada nem o estado vazio congelado', () => {
    const s1 = nextBarrierRepeatState(EMPTY_BARRIER_REPEAT_STATE, 'k', 1000)
    nextBarrierRepeatState(s1, 'k', 1100)
    expect(s1).toEqual({ barrierKey: 'k', lastHitAt: 1000, repeatCount: 1 })
    expect(EMPTY_BARRIER_REPEAT_STATE).toEqual({
      barrierKey: null,
      lastHitAt: Number.NEGATIVE_INFINITY,
      repeatCount: 0,
    })
  })

  it('barrierAntiLoopSide aponta para o centro do campo (centro exato → -1)', () => {
    expect(barrierAntiLoopSide(100, 720)).toBe(1)
    expect(barrierAntiLoopSide(359.99, 720)).toBe(1)
    expect(barrierAntiLoopSide(360, 720)).toBe(-1)
    expect(barrierAntiLoopSide(500, 720)).toBe(-1)
    expect(barrierAntiLoopSide(720, 720)).toBe(-1)
    expect(barrierAntiLoopSide(0, 720)).toBe(1)

    // Sanitização: ballX inválido vira centro (→ -1); largura inválida/≤ 0 vira 0.
    expect(barrierAntiLoopSide(Number.NaN, 720)).toBe(-1)
    expect(barrierAntiLoopSide(Number.POSITIVE_INFINITY, 720)).toBe(-1)
    expect(barrierAntiLoopSide(100, Number.NaN)).toBe(-1)
    expect(barrierAntiLoopSide(100, 0)).toBe(-1)
    expect(barrierAntiLoopSide(100, -100)).toBe(-1)
    expect(barrierAntiLoopSide(-10, 0)).toBe(1)
  })

  it('applyBarrierAntiLoop redireciona o lateral para o centro e dá +12% no lift', () => {
    const boost = 1 + o.barrierAntiLoopLiftBoost

    // Bola à esquerda do centro: sai para a direita mesmo que o quique fosse para a esquerda.
    const left = applyBarrierAntiLoop({ vx: -300, vy: -620 }, { ballX: 100, fieldWidth: 720 })
    expect(left.vx).toBeCloseTo(300, 5)
    expect(left.vy).toBeCloseTo(-620 * boost, 5)

    // Bola à direita do centro: sai para a esquerda preservando o módulo.
    const right = applyBarrierAntiLoop({ vx: 400, vy: -700 }, { ballX: 500, fieldWidth: 720 })
    expect(right.vx).toBeCloseTo(-400, 5)
    expect(right.vy).toBeCloseTo(-700 * boost, 5)

    // Centro exato → esquerda (-1).
    const center = applyBarrierAntiLoop({ vx: 300, vy: -620 }, { ballX: 360, fieldWidth: 720 })
    expect(center.vx).toBeCloseTo(-300, 5)

    // O boost deixa o vy 12% mais negativo (mais lift), sem trocar o sinal.
    expect(left.vy).toBeLessThan(-620)
    expect(Math.abs(left.vy)).toBeCloseTo(620 * boost, 5)
  })

  it('applyBarrierAntiLoop saneia entradas não-finitas', () => {
    const out = applyBarrierAntiLoop(
      { vx: Number.NaN, vy: Number.NaN },
      { ballX: 100, fieldWidth: 720 },
    )
    expect(out).toEqual({ vx: 0, vy: 0 })
    const inf = applyBarrierAntiLoop(
      { vx: Number.POSITIVE_INFINITY, vy: Number.NEGATIVE_INFINITY },
      { ballX: 100, fieldWidth: 720 },
    )
    expect(inf).toEqual({ vx: 0, vy: 0 })
  })

  it('fluxo completo: barrierBounce + anti-loop direciona a saída para o centro com boost', () => {
    const bounced = barrierBounce(0, 900, -1, { lift: 0, side: 0 })
    expect(bounced.vx).toBeLessThan(0)
    // Ball à esquerda do centro: mesmo com quique indo para a esquerda, anti-loop
    // manda para a direita e amplia o lift.
    const result = applyBarrierAntiLoop(bounced, { ballX: 120, fieldWidth: 720 })
    expect(result.vx).toBeGreaterThan(0)
    expect(result.vx).toBeCloseTo(Math.abs(bounced.vx), 5)
    expect(result.vy).toBeCloseTo(bounced.vy * (1 + o.barrierAntiLoopLiftBoost), 5)
    expect(result.vy).toBeLessThan(bounced.vy)
  })
})
