import { controlLabel, DEFAULT_CONTROL_SCHEME, type ControlScheme } from '../core/control-scheme'

declare const __BUILD_SHA__: string

/** Fase do plano técnico que este build contém. Atualizar no início de cada fase. */
export const BUILD_PHASE = 'F9'
export const BUILD_VERSION = '0.13.1-exp'
export const BUILD_SHA = typeof __BUILD_SHA__ === 'undefined' ? 'dev' : __BUILD_SHA__
export const BUILD_LABEL = `${BUILD_PHASE} · ${BUILD_VERSION} · ${BUILD_SHA}`

/** Rótulo completo: fase, versão, sha e modo de controle vigente. */
export function buildLabel(scheme: ControlScheme = DEFAULT_CONTROL_SCHEME): string {
  return `${BUILD_LABEL} · ${controlLabel(scheme)}`
}
