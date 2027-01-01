/**
 * Contraste universal dos popups de gameplay (B2.7).
 *
 * Lógica pura: sem Phaser e sem DOM. Recebe a cor pedida pelo `popLabel`
 * (string CSS `#rrggbb`, `#rgb`, `0xrrggbb` ou número 0xRRGGBB — os mesmos
 * formatos de `CSS_PALETTE`/`PALETTE`/`theme.hudAccent`) e o regime de fundo
 * (`isDarkScrim(themeAt(meters).scrimColor)`), e devolve `{ fill, stroke }`
 * prontos para o `Phaser.GameObjects.Text`.
 *
 * Estratégia:
 * - A cor original é preservada quando já atinge `MIN_POP_CONTRAST` contra o
 *   fundo de referência do regime.
 * - Caso contrário, a luminosidade HSL é movida até o mínimo necessário para
 *   atingir o alvo (escurecendo no regime claro, clareando no escuro), mantendo
 *   o matiz/identidade (ouro continua ouro, bronze continua bronze...).
 * - O stroke é sempre de luminância oposta ao preenchimento: escuro no regime
 *   escuro (texto claro) e creme no regime claro (texto escuro).
 * - Entradas inválidas caem para creme (fundo escuro) ou tinta (fundo claro).
 *
 * Uso único no Lote 4:
 *   const { fill, stroke } = popColors(color, isDarkScrim(theme.scrimColor))
 * ou, para classes nomeadas:
 *   popupFillFor('clutch', dark) / popupColorsFor('gold', dark)
 */

export type PopColor = string | number

export interface PopColors {
  fill: string
  stroke: string
}

/** Tinta azul-marinho da direção de arte. */
export const POP_INK = '#13233a'
/** Creme de alto contraste para fundos escuros. */
export const POP_CREAM = '#fff4e0'
/** Contorno escuro para preenchimentos claros (regime escuro). */
export const POP_STROKE_DARK = '#050a14'
/** Contorno creme para preenchimentos escuros (regime claro). */
export const POP_STROKE_LIGHT = '#fff4e0'

export const MIN_POP_CONTRAST = 4.5

/**
 * Fundos de referência conservadores de cada regime. No claro usamos o céu
 * mais escuro de C1–C3 (`PALETTE.bg` = C3 skyTop); no escuro, o topo de C4
 * (o céu mais claro em que o scrim já é escuro).
 */
export const POP_LIGHT_BACKGROUND = '#b7d4e8'
export const POP_DARK_BACKGROUND = '#2c3e66'

/** Cores-base das classes de popup (identidade preservada pelo ajuste de contraste). */
export const POPUP_BASE_COLORS = {
  bronze: '#c47a3e',
  silver: '#c0c8d4',
  gold: '#f5c542',
  clutch: '#ff5a4e',
  volley: '#ff9a4d',
  bank: '#f5c542',
  banger: '#ff8c42',
  save: '#ffb05c',
  newBest: '#f5c542',
  perfect: '#0b7a70',
  goal: '#0b7a70',
  fever: '#c25612',
  bounceFloor: '#2e86de',
  sweet: '#a33279',
  feather: '#2f7f6b',
  coin: '#9a5c0a',
  /** Popup MISSION CLEAR! (Onda 3 / B3.1): dourado quente de recompensa. */
  missionClear: '#ffc83d',
  /** Novos powerups da W9.2 / B9.2.2: identidade própria ajustada por contraste. */
  coinTrail: '#f5b335',
  wreckingBall: '#ff5a3c',
  adrenaline: '#2fd07a',
  giantBall: '#2fb8c6',
} as const

export type PopupKind = keyof typeof POPUP_BASE_COLORS

/** Normaliza `#rrggbb`, `#rgb`, `0xrrggbb` ou número 0xRRGGBB; inválido → null. */
export function parsePopColor(value: PopColor): string | null {
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) return null
    const n = Math.trunc(value) & 0xffffff
    return `#${n.toString(16).padStart(6, '0')}`
  }
  if (typeof value !== 'string') return null
  const raw = value.trim().toLowerCase()
  if (/^#[0-9a-f]{6}$/.test(raw)) return raw
  if (/^#[0-9a-f]{3}$/.test(raw)) {
    const r = raw.charAt(1)
    const g = raw.charAt(2)
    const b = raw.charAt(3)
    return `#${r}${r}${g}${g}${b}${b}`
  }
  if (/^0x[0-9a-f]{6}$/.test(raw)) return `#${raw.slice(2)}`
  return null
}

function rgbOf(hex: string): [number, number, number] {
  const n = Number.parseInt(hex.slice(1), 16)
  return [(n >> 16) & 0xff, (n >> 8) & 0xff, n & 0xff]
}

function hexOf(r: number, g: number, b: number): string {
  const c = (v: number): string => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')
  return `#${c(r)}${c(g)}${c(b)}`
}

function linearChannel(channel: number): number {
  const c = channel / 255
  return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
}

/** Luminância relativa WCAG 2.x de uma cor (string ou inteiro 0xRRGGBB). */
export function relativeLuminance(color: PopColor): number {
  const hex = parsePopColor(color)
  if (!hex) return 0
  const [r, g, b] = rgbOf(hex)
  return (
    0.2126 * linearChannel(r) +
    0.7152 * linearChannel(g) +
    0.0722 * linearChannel(b)
  )
}

/** Razão de contraste WCAG 2.x entre duas cores (1..21; inválidas → 1). */
export function contrastRatio(a: PopColor, b: PopColor): number {
  if (parsePopColor(a) === null || parsePopColor(b) === null) return 1
  const la = relativeLuminance(a)
  const lb = relativeLuminance(b)
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05)
}

interface Hsl {
  h: number
  s: number
  l: number
}

function rgbToHsl(r: number, g: number, b: number): Hsl {
  const rn = r / 255
  const gn = g / 255
  const bn = b / 255
  const max = Math.max(rn, gn, bn)
  const min = Math.min(rn, gn, bn)
  const l = (max + min) / 2
  if (max === min) return { h: 0, s: 0, l }

  const d = max - min
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min)
  let h: number
  if (max === rn) h = (gn - bn) / d + (gn < bn ? 6 : 0)
  else if (max === gn) h = (bn - rn) / d + 2
  else h = (rn - gn) / d + 4
  return { h: h * 60, s, l }
}

function hslToHex(h: number, s: number, l: number): string {
  const c = (1 - Math.abs(2 * l - 1)) * s
  const hp = (((h % 360) + 360) % 360) / 60
  const x = c * (1 - Math.abs((hp % 2) - 1))
  let r1 = 0
  let g1 = 0
  let b1 = 0
  if (hp < 1) [r1, g1, b1] = [c, x, 0]
  else if (hp < 2) [r1, g1, b1] = [x, c, 0]
  else if (hp < 3) [r1, g1, b1] = [0, c, x]
  else if (hp < 4) [r1, g1, b1] = [0, x, c]
  else if (hp < 5) [r1, g1, b1] = [x, 0, c]
  else [r1, g1, b1] = [c, 0, x]
  const m = l - c / 2
  return hexOf((r1 + m) * 255, (g1 + m) * 255, (b1 + m) * 255)
}

/**
 * Move a luminosidade HSL em direção ao extremo do regime (preto no claro,
 * branco no escuro) até atingir o contraste alvo, mantendo matiz/saturação.
 */
function adjustLightness(
  original: string,
  background: string,
  backgroundIsDark: boolean,
  target: number,
): string {
  if (contrastRatio(original, background) >= target) return original

  const extreme = backgroundIsDark ? '#ffffff' : '#000000'
  const fallback = backgroundIsDark ? POP_CREAM : POP_INK
  if (contrastRatio(extreme, background) < target) {
    return contrastRatio(fallback, background) >= target ? fallback : extreme
  }

  const [r, g, b] = rgbOf(original)
  const hsl = rgbToHsl(r, g, b)
  const extremeL = backgroundIsDark ? 1 : 0
  let lo = 0
  let hi = 1
  let best = extreme
  for (let i = 0; i < 24; i += 1) {
    const mid = (lo + hi) / 2
    const l = hsl.l + (extremeL - hsl.l) * mid
    const candidate = hslToHex(hsl.h, hsl.s, l)
    if (contrastRatio(candidate, background) >= target) {
      best = candidate
      hi = mid
    } else {
      lo = mid
    }
  }
  return contrastRatio(best, background) >= target ? best : fallback
}

/** Contorno de luminância oposta ao regime/preenchimento resultante. */
export function popStrokeFor(_fill: PopColor, backgroundIsDark: boolean): string {
  return backgroundIsDark ? POP_STROKE_DARK : POP_STROKE_LIGHT
}

/**
 * Função única para o `popLabel`: garante contraste >= `target` (padrão 4.5)
 * contra o regime do tema, preservando a cor original quando possível.
 *
 * @param color cor do popup (string CSS ou número 0xRRGGBB)
 * @param backgroundIsDark regime do scrim/tema atual
 * @param target contraste WCAG mínimo desejado (padrão 4.5)
 */
export function popColors(
  color: PopColor,
  backgroundIsDark: boolean,
  target: number = MIN_POP_CONTRAST,
): PopColors {
  const parsed = parsePopColor(color) ?? (backgroundIsDark ? POP_CREAM : POP_INK)
  const background = backgroundIsDark ? POP_DARK_BACKGROUND : POP_LIGHT_BACKGROUND
  const goal = Number.isFinite(target) ? Math.min(21, Math.max(1, target)) : MIN_POP_CONTRAST
  const fill = adjustLightness(parsed, background, backgroundIsDark, goal)
  return { fill, stroke: popStrokeFor(fill, backgroundIsDark) }
}

/** Cor-base de uma classe nomeada de popup. */
export function popupBaseColor(kind: PopupKind): string {
  return POPUP_BASE_COLORS[kind]
}

/** Preenchimento com contraste garantido para uma classe nomeada de popup. */
export function popupFillFor(kind: PopupKind, backgroundIsDark: boolean): string {
  return popColors(POPUP_BASE_COLORS[kind], backgroundIsDark).fill
}

/** `{ fill, stroke }` com contraste garantido para uma classe nomeada de popup. */
export function popupColorsFor(kind: PopupKind, backgroundIsDark: boolean): PopColors {
  return popColors(POPUP_BASE_COLORS[kind], backgroundIsDark)
}
