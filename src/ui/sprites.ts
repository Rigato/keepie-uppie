import type Phaser from 'phaser'
import { SPRITE_IDS, spriteAssetPath, spriteTextureKey, type SpriteId } from '../core/sprites'

/**
 * Pré-carrega os PNGs de sprites de entidades/coletáveis (Onda 8.1 / B8.1.1)
 * com caminhos relativos. Chamado no `preload` do BootScene; se alguma imagem
 * falhar, o TextureManager não tem a chave e cada consumidor cai no fallback
 * procedural sem interromper o boot.
 */
export function preloadSpriteAssets(scene: Phaser.Scene): void {
  for (const id of SPRITE_IDS) {
    const key = spriteTextureKey(id)
    if (scene.textures.exists(key)) continue
    scene.load.image(key, spriteAssetPath(id))
  }
}

/** Chave carregada do sprite, ou `null` para acionar o fallback procedural. */
export function loadedSpriteTextureKey(scene: Phaser.Scene, id: SpriteId): string | null {
  const key = spriteTextureKey(id)
  return scene.textures.exists(key) ? key : null
}
