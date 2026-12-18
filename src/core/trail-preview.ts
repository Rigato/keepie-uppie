import { contrastRatio } from './pop-contrast'

/**
 * Regra pura de contraste das prévias de rastros na loja (Onda 5 / B5.0).
 *
 * As prévias ficam sobre um tile azul-marinho (`inkNavy`). Rastros claros
 * (chalk, sparks, sunset, stardust) ganham destaque natural; um rastro escuro
 * como o `classic` precisa de um contorno claro para continuar legível.
 */
export const TRAIL_PREVIEW_BACKDROP = 0x13233a
export const TRAIL_PREVIEW_MIN_CONTRAST = 2.2

/** `true` se alguma cor do rastro tem contraste baixo sobre o tile navy. */
export function trailPreviewNeedsLightOutline(
  colors: readonly number[],
  backdrop: number = TRAIL_PREVIEW_BACKDROP,
  minContrast: number = TRAIL_PREVIEW_MIN_CONTRAST,
): boolean {
  if (!Array.isArray(colors) || colors.length === 0) return true
  for (const color of colors) {
    if (!Number.isFinite(color)) return true
    if (contrastRatio(color, backdrop) < minContrast) return true
  }
  return false
}
