# Prompt de Handoff — Onda 8.1 (`W8.1` · Sprites Golden Hour Pelada — Leva 1 · OpenChamber)

Copie o bloco abaixo e cole em uma **sessão nova do OpenChamber** (papel `orchestrator`):

```text
Você é o **ORQUESTRADOR** (`orchestrator`) da **Onda 8.1 (`W8.1`)** do projeto **Keepie-Uppie**, no repositório `/mnt/SSD-Secundario/Nextcloud/5-GameProjects/5-keepie-uppie` (base: `main` em `4c37a7d`, `W7 · 0.16.0-mvp1`).

## Divisão de papéis (agentes pré-definidos na plataforma)
- **`orchestrator` (você):** planeja lotes, delega, revisa diffs/resumos e garante entrega final. Não implemente código nem rode baterias de testes diretamente.
- **`explorer` / `verifier`:** leitura/mapeamento, execução de gates, empacotamento, git e **verificação visual (screenshots)**.
- **`coder`:** implementação de código, testes unitários e atualização do smoke E2E.
- **`debugger`:** reserva apenas para falhas difíceis ou regressões complexas.

## Onboarding mínimo (`explorer`)
Leia antes de planejar os lotes:
1. `AGENTS.md` e `docs/plano-evolucao-v3.md` (seção `W8.1`)
2. `src/core/props.ts`, `src/ui/props.ts` e `src/scenes/BootScene.ts` (padrão de catálogo + preload relativo)
3. `src/objects/interactives/coin.ts`
4. `src/objects/obstacles/barrier.ts`
5. `src/objects/obstacles/bumper.ts`
6. `src/objects/interactives/spring.ts`
7. `src/game/tuning.ts` (dimensões/hitboxes de `coin`, `barrier`, `bumper`, `spring`)

## Regras obrigatórias
- Todo texto in-game é **100% em inglês**; docs e release notes em **português**.
- **NÃO edite `docs/gdd-keepie-uppie.md`** (permanece congelado até aprovação final).
- **NÃO toque** no branch remoto `experiment/controle-linha` (`4cbe7bc`).
- Entidades em `src/objects/` **não** conhecem áudio/score/HUD.
- **Hitboxes exatas preservadas:** os sprites PNG nunca alteram `bounds`, raios de colisão ou física — apenas substituem o desenho vetorial com fallback procedural automático caso alguma textura falhe.
- Caminhos de assets **estritamente relativos** (`./assets/sprites/<id>.png`), zero requests externos.
- **Sem tag nem GitHub Release** — apenas commit e `git push origin main` ao final com todos os gates verdes.

## Novos assets PNG já prontos e aprovados em `public/assets/sprites/` (~83 KB total, QA limpo)
- `./assets/sprites/coin.png` (`96×96` RGBA) — moeda comum (`1×`)
- `./assets/sprites/coin_special.png` (`96×96` RGBA) — moeda especial estrela (`5×`)
- `./assets/sprites/barrier_player_a.png` (`96×112` RGBA) — jogador de barreira (variação A)
- `./assets/sprites/barrier_player_b.png` (`96×112` RGBA) — jogador de barreira (variação B)
- `./assets/sprites/bumper.png` (`128×128` RGBA) — almofada circular (`Bumper`)
- `./assets/sprites/spring.png` (`144×72` RGBA) — mola/trampolim (`Spring`)

## Escopo fechado: Onda 8.1 (`W8.1` · `0.17.0-dev` → label `W8.1 · 0.17.0-mvp1 · <sha>`)

### B8.1.1 — Catálogo puro e preload de sprites (`src/core/sprites.ts` + `src/ui/sprites.ts`)
- Criar módulo puro `src/core/sprites.ts` (seguindo exatamente o padrão de `src/core/props.ts`), com:
  - `SPRITE_IDS` (`coin`, `coin_special`, `barrier_player_a`, `barrier_player_b`, `bumper`, `spring`)
  - `spriteAssetPath(id)` → `./assets/sprites/<id>.png`
  - `spriteTextureKey(id)` → `keepie-sprite-<id>`
  - Helpers puros de dimensionamento visual (sem Phaser) para manter cada sprite fiel à proporção da textura sem achatar e coerente com a hitbox.
- Criar `src/ui/sprites.ts` (`preloadSpriteAssets`, `loadedSpriteTextureKey`) e chamar `preloadSpriteAssets(this)` no `BootScene` (mesmo fluxo de `balls`, `icons` e `props`).

### B8.1.2 — Moedas (`src/objects/interactives/coin.ts`)
- Substituir o `Graphics` da moeda comum por `coin.png` e da moeda especial por `coin_special.png` (com fallback procedural automático).
- Ajustar `setDisplaySize(radius * 2.15, radius * 2.15)` (leve folga para o contorno sem inflar visualmente fora da hitbox; ajustar se precisar para ficar nítido!).
- Preservar integralmente: shimmer em `scaleX`, halo pulsante na moeda especial, `attract()`/`setLatched()`, e os fragmentos de pop na coleta.

### B8.1.3 — Barreira de jogadores (`src/objects/obstacles/barrier.ts`)
- Para cada jogador da barreira (`2`, `3`, `4` ou `5` corpos distribuídos em `spec.width`):
  - Alternar deterministicamente entre `barrier_player_a.png` e `barrier_player_b.png` (com variação leve de `y` já existente em `PLAYER_Y` e possível `flipX` sutil para dar vida ao grupo sem perder coesão).
  - Dimensionar preservando a proporção `96×112` (ex.: altura visual `~46–52 u` `[TESTE]`, largura `~39–44 u` para os ombros ficarem próximos/encostados dentro do passo `barrierUnitWidth = 38`, centrados verticalmente na hitbox `barrierHeight = 32` — **sem achatar os personagens!**).
  - Preservar integralmente: `bounds` fixo, animação de flinch (`SQUASH_SCALE_Y` / `SQUASH_SCALE_X`), poeirinha de impacto e fallback procedural caso falte textura.

### B8.1.4 — Bumper (`src/objects/obstacles/bumper.ts`)
- Substituir o `Graphics` do corpo por `bumper.png`, com `setDisplaySize(radius * 2.08, radius * 2.08)` centrado em `(0, 0)`.
- Preservar integralmente: `bounds` circular de `bumperRadius`, oscilação da variante móvel, squash (`SQUASH_SCALE_X` / `SQUASH_SCALE_Y`) e flash branco de impacto (sobre o sprite). Fallback procedural mantido.

### B8.1.5 — Spring (`src/objects/interactives/spring.ts`)
- Substituir o `Graphics` de base+mola+placa por `spring.png`, preservando a proporção `144×72` (largura visual `~width * 1.08`, altura visual `~width * 0.54`, alinhado pela base para que a superfície superior coincida com a hitbox `springWidth × springHeight` — **sem achatar a mola!**).
- Preservar integralmente: `bounds` fixo, inclinação da variante `diagonal` (`tiltDeg`), brilho sutil atrás, animação de compressão (`COMPRESS_SCALE_Y` ancorada na base), seta/flash de impulso e fallback procedural.

### B8.1.6 — Fora do escopo da W8.1 (NÃO mexer nesta onda)
- NÃO alterar `breakable.ts`, `pickup.ts`, `goal.ts`, `Shield`, `crate.png` ou `water_tank.png` (ficam para a `W8.2`).
- NÃO editar `docs/gdd-keepie-uppie.md`.

### B8.1.7 — Versão, testes, verificação visual, release note e push
- Atualizar `package.json` / `package-lock.json` para `0.17.0-dev` e `src/game/build-info.ts` para `BUILD_PHASE = 'W8.1'`, `BUILD_VERSION = '0.17.0-mvp1'`.
- Adicionar testes unitários em `tests/sprites.test.ts` (catálogo, caminhos relativos, keys, métricas de proporção sem achatamento).
- Atualizar `scripts/smoke.mjs` para validar o carregamento dos **6 PNGs de `./assets/sprites/` sem 404**.
- Rodar todos os gates (via `verifier`):
  - `npm run typecheck`
  - `npm test`
  - `npm run build`
  - `npm run package` (ZIP bem abaixo de `5 MB`, caminhos relativos, zero `store/`)
  - `npm run test:e2e`
- **Verificação visual (via `verifier`, `DebugOverlay` parado)** em **`390×844`** e **`1280×720`**:
  - Cena com **moedas comum e especial** PNG nítidas e legíveis (em `C1` claro e `C5` escuro).
  - **Barreira de jogadores** (4 jogadores alternando A/B, sem achatar, ombros coesos).
  - **Bumper** e **Spring** (normal e diagonal) nítidos, sem achatar e com boa leitura sobre o fundo.
- Criar nota de release em `docs/release/w8.1-sprites-golden-hour-leva1.md`.
- Fazer `git add` (incluindo `public/assets/sprites/*.png`, `docs/plano-evolucao-v3.md`, `docs/prompts/onda-8.1-openchamber.md` e a release note), `git commit` (`feat(w8.1): sprites Golden Hour para moedas, barreira, bumper e spring`) e **`git push origin main`**.

## Relatório final
Entregue um resumo curto em português com:
- Resultado de todos os gates + tamanho/SHA-256 do ZIP
- Confirmação visual (mobile + desktop) de moedas, barreira modular, bumper e spring sem achatamento nem halo
- SHA do commit publicado em `main`
```
