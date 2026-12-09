import { describe, expect, it } from 'vitest'
import {
  clampLine,
  computeLineKick,
  lineLength,
  sweepCircleSegment,
  type LineKickOptions,
  type LineKickResult,
  type LineSegment,
} from '../src/core/line-kick'
import { TUNING } from '../src/game/tuning'

const L = TUNING.line
const H = TUNING.world.height
/** Raio visual (30) + metade da espessura da linha. */
const R = 30 + L.thickness / 2

function horizontalLine(y: number, cx = 270, length = 140): LineSegment {
  return { ax: cx - length / 2, ay: y, bx: cx + length / 2, by: y }
}

/** Linha passando por `(cx, cy)` com `angleDeg` no sentido y-cresce-para-baixo. */
function angledLine(cx: number, cy: number, angleDeg: number, length = 200): LineSegment {
  const rad = (angleDeg * Math.PI) / 180
  const hx = (Math.cos(rad) * length) / 2
  const hy = (Math.sin(rad) * length) / 2
  return { ax: cx - hx, ay: cy - hy, bx: cx + hx, by: cy + hy }
}

function fallingOptions(overrides: Partial<LineKickOptions> = {}): LineKickOptions {
  return {
    prev: { x: 270, y: 500 },
    curr: { x: 270, y: 700 },
    radius: 30,
    incoming: { x: 0, y: 900 },
    ...overrides,
  }
}

/** Linha horizontal em `lineY`; com o raio efetivo `R`, o impacto ocorre em `lineY - R`. */
function kickAt(lineY: number, overrides: Partial<LineKickOptions> = {}): LineKickResult | null {
  return computeLineKick(
    horizontalLine(lineY),
    fallingOptions({
      prev: { x: 270, y: lineY - 200 },
      curr: { x: 270, y: lineY + 200 },
      ...overrides,
    }),
  )
}

function mustKick(result: LineKickResult | null): LineKickResult {
  if (!result) throw new Error('Esperava acerto da linha')
  return result
}

function speedOf(result: LineKickResult): number {
  return Math.hypot(result.vx, result.vy)
}

/** Espelho da fórmula do core, para conferir curva/boost/bônus sem duplicar suposição. */
function expectedSpeed(impactFrac: number, incoming = 900, multiplier = 1): number {
  const baseFrac = Math.max(0, Math.min(impactFrac / L.deepStartFrac, 1))
  const curve =
    L.minSpeed + (L.maxSpeed - L.minSpeed) * Math.pow(baseFrac, L.powerCurve)
  const deep = Math.max(
    0,
    Math.min((impactFrac - L.deepStartFrac) / (1 - L.deepStartFrac), 1),
  )
  const bonus =
    1 + L.incomingBonus * Math.max(0, Math.min(incoming / L.incomingRefSpeed, 1))
  return Math.min(
    (curve + L.deepBonus * Math.pow(deep, L.deepPowerCurve)) * multiplier * bonus,
    L.maxSpeedCap,
  )
}

describe('lineLength e clampLine', () => {
  it('mede o comprimento do segmento', () => {
    expect(lineLength({ ax: 0, ay: 0, bx: 3, by: 4 })).toBe(5)
    expect(lineLength({ ax: 10, ay: 20, bx: 10, by: 20 })).toBe(0)
  })

  it('limita o endpoint ao comprimento máximo', () => {
    const segment = clampLine(
      { x: 100, y: 100 },
      { x: 500, y: 100 },
      L.maxLength,
      { width: TUNING.world.width, height: H },
    )
    expect(lineLength(segment)).toBeCloseTo(L.maxLength, 5)
    expect(segment.ax).toBe(100)
    expect(segment.ay).toBe(100)
    expect(segment.bx).toBeCloseTo(100 + L.maxLength, 5)
    expect(segment.by).toBeCloseTo(100, 5)
  })

  it('mantém o endpoint dentro da tela', () => {
    const segment = clampLine(
      { x: 100, y: 100 },
      { x: 900, y: 2000 },
      2000,
      { width: TUNING.world.width, height: H },
    )
    expect(segment.bx).toBeCloseTo(TUNING.world.width, 5)
    expect(segment.by).toBeCloseTo(H, 5)
    expect(lineLength(segment)).toBeLessThanOrEqual(2000)
  })

  it('limita comprimento e tela juntos, sem esticar a linha', () => {
    const segment = clampLine(
      { x: 500, y: 1000 },
      { x: 900, y: 1400 },
      150,
      { width: TUNING.world.width, height: H },
    )
    expect(segment.bx).toBeLessThanOrEqual(TUNING.world.width)
    expect(segment.by).toBeLessThanOrEqual(H)
    expect(lineLength(segment)).toBeLessThanOrEqual(150)
  })

  it('dedo parado gera segmento degenerado na âncora', () => {
    const segment = clampLine(
      { x: 100, y: 200 },
      { x: 100, y: 200 },
      L.maxLength,
      { width: TUNING.world.width, height: H },
    )
    expect(segment).toEqual({ ax: 100, ay: 200, bx: 100, by: 200 })
  })
})

describe('sweepCircleSegment', () => {
  it('não faz tunneling com bola a 1200 u/s', () => {
    const hit = sweepCircleSegment(
      { x: 270, y: 300 },
      { x: 270, y: 1500 },
      30,
      horizontalLine(900),
      L.thickness,
    )
    expect(hit).not.toBeNull()
    expect(hit?.y).toBeCloseTo(900 - R, 5)
    expect(hit?.t).toBeCloseTo((900 - R - 300) / 1200, 5)
    expect(hit?.along).toBeCloseTo(70, 5)
  })

  it('acerta a extremidade da linha e limita `along`', () => {
    const hit = sweepCircleSegment(
      { x: 330, y: 500 },
      { x: 330, y: 700 },
      30,
      horizontalLine(600, 250, 100),
      L.thickness,
    )
    expect(hit).not.toBeNull()
    expect(hit?.along).toBeCloseTo(100, 5)
    expect(hit?.y).toBeLessThan(600)
    expect(hit?.y).toBeGreaterThan(580)
  })

  it('não acerta quando a trajetória passa fora da extremidade', () => {
    expect(
      sweepCircleSegment(
        { x: 336, y: 500 },
        { x: 336, y: 700 },
        30,
        horizontalLine(600, 250, 100),
        L.thickness,
      ),
    ).toBeNull()
  })

  it('bola parada em cima da linha acerta em t = 0', () => {
    const hit = sweepCircleSegment(
      { x: 270, y: 600 - R },
      { x: 270, y: 600 - R },
      30,
      horizontalLine(600),
      L.thickness,
    )
    expect(hit?.t).toBe(0)
  })

  it('bola parada longe da linha não acerta', () => {
    expect(
      sweepCircleSegment(
        { x: 270, y: 500 },
        { x: 270, y: 500 },
        30,
        horizontalLine(600),
        L.thickness,
      ),
    ).toBeNull()
  })

  it('devolve o primeiro contato quando a bola já começou sobreposta', () => {
    const hit = sweepCircleSegment(
      { x: 270, y: 590 },
      { x: 270, y: 300 },
      30,
      horizontalLine(600),
      L.thickness,
    )
    expect(hit?.t).toBe(0)
    expect(hit?.y).toBe(590)
  })

  it('trajetória longe não acerta', () => {
    expect(
      sweepCircleSegment(
        { x: 270, y: 200 },
        { x: 270, y: 400 },
        30,
        horizontalLine(600),
        L.thickness,
      ),
    ).toBeNull()
  })
})

describe('direção do chute de linha', () => {
  it('linha horizontal espelha a queda para cima', () => {
    const result = mustKick(kickAt(600))
    expect(result.dirX).toBeCloseTo(0, 5)
    expect(result.dirY).toBeCloseTo(-1, 5)
    expect(result.vy).toBeLessThan(0)
  })

  it('espelha mantendo o sinal horizontal da entrada', () => {
    const right = mustKick(kickAt(600, { incoming: { x: 300, y: 900 } }))
    const left = mustKick(kickAt(600, { incoming: { x: -300, y: 900 } }))
    expect(right.dirX).toBeGreaterThan(0)
    expect(left.dirX).toBeLessThan(0)
    expect(right.dirX).toBeCloseTo(300 / Math.hypot(300, 900), 5)
    expect(right.dirY).toBeCloseTo(-900 / Math.hypot(300, 900), 5)
  })

  it('reflete em 45° quando a linha está a 22,5°', () => {
    const result = mustKick(
      computeLineKick(
        angledLine(270, 600, 22.5),
        fallingOptions({ prev: { x: 270, y: 500 }, curr: { x: 270, y: 700 } }),
      ),
    )
    expect(result.dirX).toBeGreaterThan(0)
    expect(result.dirY).toBeLessThan(0)
    expect(result.dirY / result.dirX).toBeCloseTo(-1, 3)
  })

  it('clampa o cone mínimo mantendo o lado horizontal', () => {
    const sin = Math.sin((L.upwardMinDeg * Math.PI) / 180)
    const cos = Math.cos((L.upwardMinDeg * Math.PI) / 180)
    const right = mustKick(
      computeLineKick(
        angledLine(270, 600, 45),
        fallingOptions({ prev: { x: 270, y: 500 }, curr: { x: 270, y: 700 } }),
      ),
    )
    const left = mustKick(
      computeLineKick(
        angledLine(270, 600, -45),
        fallingOptions({ prev: { x: 270, y: 500 }, curr: { x: 270, y: 700 } }),
      ),
    )
    expect(right.dirX).toBeCloseTo(cos, 5)
    expect(right.dirY).toBeCloseTo(-sin, 5)
    expect(left.dirX).toBeCloseTo(-cos, 5)
    expect(left.dirY).toBeCloseTo(-sin, 5)
  })

  it('sem componente horizontal sai reto para cima', () => {
    const vertical: LineSegment = { ax: 270, ay: 500, bx: 270, by: 700 }
    const result = mustKick(
      computeLineKick(
        vertical,
        fallingOptions({ prev: { x: 270, y: 400 }, curr: { x: 270, y: 800 } }),
      ),
    )
    expect(result.dirX).toBeCloseTo(0, 5)
    expect(result.dirY).toBeCloseTo(-1, 5)
  })
})

describe('força do chute de linha', () => {
  it('cresce monotonicamente com a altura do impacto', () => {
    const speeds = [100, 300, 500, 700, 900, 1060].map((y) =>
      speedOf(mustKick(kickAt(y))),
    )
    for (let i = 1; i < speeds.length; i += 1) {
      expect(speeds[i] ?? 0).toBeGreaterThan(speeds[i - 1] ?? 0)
    }
  })

  it('segue a curva de altura e aplica o boost profundo crescente', () => {
    const at = (frac: number): number => speedOf(mustKick(kickAt(frac * H + R)))
    const s80 = at(0.8)
    const s90 = at(0.9)
    const s99 = at(0.99)

    expect(s80).toBeCloseTo(expectedSpeed(0.8), 5)
    expect(s90 - s80).toBeGreaterThan(0)
    expect(s99 - s90).toBeGreaterThan(s90 - s80)
    expect(s99).toBeLessThanOrEqual(L.maxSpeedCap)
  })

  it('dá bônus pela velocidade de entrada e satura no ref', () => {
    const slow = mustKick(kickAt(600, { incoming: { x: 0, y: 0 } }))
    const fast = mustKick(kickAt(600, { incoming: { x: 0, y: L.incomingRefSpeed } }))
    const faster = mustKick(kickAt(600, { incoming: { x: 0, y: L.incomingRefSpeed * 2 } }))
    const frac = (600 - R) / H

    expect(speedOf(fast) / speedOf(slow)).toBeCloseTo(1 + L.incomingBonus, 5)
    expect(speedOf(slow)).toBeCloseTo(expectedSpeed(frac, 0), 5)
    expect(speedOf(faster)).toBeCloseTo(speedOf(fast), 5)
  })

  it('multiplicador altera a base; override ignora multiplicador e bônus', () => {
    const base = mustKick(kickAt(600, { incoming: { x: 0, y: 0 } }))
    const boosted = mustKick(
      kickAt(600, { incoming: { x: 0, y: 0 }, speedMultiplier: 1.1 }),
    )
    expect(speedOf(boosted) / speedOf(base)).toBeCloseTo(1.1, 5)

    const override = mustKick(
      kickAt(200, {
        incoming: { x: 0, y: L.incomingRefSpeed },
        overrideSpeed: 1234,
        speedMultiplier: 1.1,
      }),
    )
    expect(speedOf(override)).toBeCloseTo(1234, 5)
  })

  it('cap final limita override e curva multiplicada', () => {
    const override = mustKick(kickAt(600, { overrideSpeed: L.maxSpeedCap * 2 }))
    const multiplied = mustKick(kickAt(1060, { speedMultiplier: 10 }))
    expect(speedOf(override)).toBeCloseTo(L.maxSpeedCap, 5)
    expect(speedOf(multiplied)).toBeCloseTo(L.maxSpeedCap, 5)
  })

  it('normaliza power para o zoom e deriva o arcTime da gravidade', () => {
    const result = mustKick(kickAt(1060, { incoming: { x: 0, y: 0 } }))
    expect(result.power).toBeGreaterThan(0)
    expect(result.power).toBeLessThanOrEqual(1)
    expect(result.arcTime).toBeCloseTo((2 * speedOf(result)) / TUNING.physics.gravity, 5)
  })

})

describe('offset visual (convenção do Aimed)', () => {
  const dropOnAngle = (angleDeg: number): LineKickResult =>
    mustKick(
      computeLineKick(
        angledLine(270, 600, angleDeg),
        fallingOptions({ prev: { x: 270, y: 500 }, curr: { x: 270, y: 700 } }),
      ),
    )

  it('linha horizontal com queda vertical: direção reta e offset zero', () => {
    const result = mustKick(kickAt(600))
    expect(result.dirX).toBeCloseTo(0, 5)
    expect(result.offset).toBeCloseTo(0, 5)
  })

  it('linha inclinada: offset oposto ao dirX, como no Aimed', () => {
    const shallow = dropOnAngle(22.5)
    expect(shallow.dirX).toBeGreaterThan(0)
    expect(shallow.offset).toBeLessThan(0)
    expect(shallow.offset).toBeCloseTo(-shallow.dirX / TUNING.kick.maxLateral, 5)

    const steep = dropOnAngle(45)
    const mirrored = dropOnAngle(-45)
    expect(steep.dirX).toBeGreaterThan(0)
    expect(steep.offset).toBeLessThan(0)
    expect(mirrored.dirX).toBeLessThan(0)
    expect(mirrored.offset).toBeGreaterThan(0)
  })

  it('offset limitado a [-1, 1] e sem efeito na física', () => {
    for (const angle of [-75, -45, -22.5, 0, 22.5, 45, 75]) {
      const result = dropOnAngle(angle)
      expect(result.offset).toBeGreaterThanOrEqual(-1)
      expect(result.offset).toBeLessThanOrEqual(1)
    }

    // Mesma altura e mesma magnitude de entrada: velocidades iguais mesmo com
    // offsets opostos (o offset só alimenta o giro visual).
    const right = mustKick(kickAt(600, { incoming: { x: 600, y: 900 } }))
    const left = mustKick(kickAt(600, { incoming: { x: -600, y: 900 } }))
    expect(right.offset).toBeCloseTo(-left.offset, 5)
    expect(speedOf(right)).toBeCloseTo(speedOf(left), 5)
  })
})

describe('centro e Perfect', () => {
  it('impacto no centro devolve distância zero e conta como centro', () => {
    const result = mustKick(kickAt(600))
    expect(result.hit.along).toBeCloseTo(70, 5)
    expect(result.hit.centerDistance).toBeCloseTo(0, 5)
    expect(result.hit.centerHit).toBe(true)
    expect(result.centerHit).toBe(true)
  })

  it('centro usa a janela fracionada da metade da linha', () => {
    const inside = mustKick(
      kickAt(600, { prev: { x: 280, y: 400 }, curr: { x: 280, y: 800 } }),
    )
    const outside = mustKick(
      kickAt(600, { prev: { x: 295, y: 400 }, curr: { x: 295, y: 800 } }),
    )
    expect(inside.hit.centerDistance).toBeCloseTo(10, 5)
    expect(inside.centerHit).toBe(true)
    expect(outside.hit.centerDistance).toBeCloseTo(25, 5)
    expect(outside.centerHit).toBe(false)
  })

  it('nunca gera Perfect, mesmo no centro', () => {
    const result = mustKick(kickAt(600))
    expect(result.perfect).toBe(false)
    expect(result.kind).toBe('kick')
    expect(result.reason).toBeNull()
  })
})

describe('validade do acerto', () => {
  it('bola subindo atravessa a linha; ápice dentro da tolerância colide', () => {
    const rising = kickAt(600, {
      incoming: { x: 0, y: -400 },
      prev: { x: 270, y: 800 },
      curr: { x: 270, y: 400 },
    })
    expect(rising).toBeNull()

    const tolerated = kickAt(600, {
      incoming: { x: 0, y: -TUNING.kick.apexTolerance },
      prev: { x: 270, y: 800 },
      curr: { x: 270, y: 400 },
    })
    expect(tolerated).not.toBeNull()
  })

  it('linha curta demais não colide; na mínima colide', () => {
    const opts = fallingOptions({ prev: { x: 265, y: 500 }, curr: { x: 265, y: 700 } })
    expect(
      computeLineKick({ ax: 260, ay: 600, bx: 270, by: 600 }, opts),
    ).toBeNull()
    expect(
      computeLineKick({ ax: 260, ay: 600, bx: 260 + L.minLength, by: 600 }, opts),
    ).not.toBeNull()
  })

  it('sem contato devolve null (o core não consome a linha)', () => {
    expect(
      kickAt(600, { prev: { x: 270, y: 100 }, curr: { x: 270, y: 300 } }),
    ).toBeNull()
  })
})
