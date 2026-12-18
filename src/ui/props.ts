import type Phaser from 'phaser'
import { PROP_IDS, propAssetPath, propTextureKey } from '../core/props'

/**
 * Pré-carrega os PNGs de cenário/props (Onda 5 / B5.1) com caminhos relativos.
 * Chamado no `preload` do BootScene; se alguma imagem falhar, o TextureManager
 * não tem a chave e cada consumidor (pássaros/paralaxe) cai no fallback
 * procedural sem interromper o boot.
 */
export function preloadPropAssets(scene: Phaser.Scene): void {
  for (const id of PROP_IDS) {
    const key = propTextureKey(id)
    if (scene.textures.exists(key)) continue
    scene.load.image(key, propAssetPath(id))
  }
}

/** Chave carregada do prop, ou `null` para acionar o fallback procedural. */
export function loadedPropTextureKey(scene: Phaser.Scene, id: (typeof PROP_IDS)[number]): string | null {
  const key = propTextureKey(id)
  return scene.textures.exists(key) ? key : null
}
