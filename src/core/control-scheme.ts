/**
 * Esquema de controle do Keepie-Uppie. Puro, sem Phaser e sem storage:
 * toda decisão de origem (URL, save, default) passa por `resolveControlScheme`.
 */
export type ControlScheme = 'tap' | 'line'

/** Experimento F9: o build abre em linha; o modo toque segue disponível no toggle. */
export const DEFAULT_CONTROL_SCHEME: ControlScheme = 'line'

/** Rótulos curtos para HUD, toggle e rótulo de build. */
export const CONTROL_LABELS: Record<ControlScheme, string> = {
  tap: 'TOQUE',
  line: 'LINHA',
}

/** Reconhece apenas os dois valores válidos, vindo de onde vier. */
export function isControlScheme(value: unknown): value is ControlScheme {
  return value === 'tap' || value === 'line'
}

/**
 * Prioridade: URL > save > default. Um valor inválido é ignorado e a
 * resolução segue para a próxima origem; se nenhuma for válida, volta o
 * default do build. Assim `?control=lixo` não apaga uma preferência salva.
 */
export function resolveControlScheme(
  saved: unknown,
  urlParam?: string | null,
): ControlScheme {
  if (isControlScheme(urlParam)) return urlParam
  if (isControlScheme(saved)) return saved
  return DEFAULT_CONTROL_SCHEME
}

/** Texto exibido para o modo vigente (LINHA / TOQUE). */
export function controlLabel(scheme: ControlScheme): string {
  return CONTROL_LABELS[scheme]
}
