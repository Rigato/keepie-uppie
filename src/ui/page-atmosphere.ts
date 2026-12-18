/**
 * Clima do fundo externo da página (desktop 16:9): `golden` acompanha C1–C3
 * (Golden Hour) e `night` acompanha C4–C6 / GAME OVER. O CSS usa
 * `:root[data-atmosphere='night']` para trocar as cores e fazer crossfade
 * suave das camadas. No mobile o mesmo clima apenas emoldura o canvas.
 */
export type PageAtmosphere = 'golden' | 'night'

export const PAGE_ATMOSPHERE_ATTRIBUTE = 'data-atmosphere'

export function setPageAtmosphere(atmosphere: PageAtmosphere): void {
  if (typeof document === 'undefined') return
  const root = document.documentElement
  if (!root) return
  if (root.dataset.atmosphere !== atmosphere) {
    root.dataset.atmosphere = atmosphere
  }
}
