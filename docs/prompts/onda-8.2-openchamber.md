# Prompt de Handoff — Onda 8.2 (`W8.2` · Sessão Contínua OpenChamber)

> **Uso:** cole diretamente na sessão ativa do `orchestrator` no OpenChamber *(se for abrir sessão nova, cole primeiro `docs/prompts/pre-prompt-sessao-nova-openchamber.md` e depois o bloco abaixo)*.

```text
## Nova tarefa: Onda 8.2 (`W8.2` · `0.18.0-dev` → `W8.2 · 0.18.0-mvp1 · <sha>`)

**Base:** `main` em `28f4f2e` (`W8.1.1`).
**Working tree atual:** já contém a organização de docs pronta (`README.md`, `AGENTS.md`, `GEMINI.md`, `docs/direcao-de-arte.md`, `docs/plano-evolucao-v3.md`, `docs/prompts/pre-prompt-sessao-nova-openchamber.md`, `docs/prompts/onda-8.2-openchamber.md` e `git mv` de docs/prompts antigos para `docs/old/`). **Preservar tudo e incluir no commit final da `W8.2`.**

### 8 novos PNGs aprovados em `public/assets/sprites/` (~161 KB total)
- `breakable_wood.png` (`256×52`), `breakable_metal.png` (`256×43`), `breakable_vault.png` (`256×49`)
- `pickup_magnet.png`, `pickup_aimed.png`, `pickup_sweet.png`, `pickup_feather.png`, `pickup_bounce_floor.png` (todos `128×128`)

### Escopo fechado (`B8.2.1–B8.2.6`)

1. **`B8.2.1` — Catálogo de sprites (`src/core/sprites.ts`):**
   - Registrar os 8 novos IDs acima (total **14 sprites** em `public/assets/sprites/`) com dimensões nativas exatas; `BootScene` já chama `preloadSpriteAssets`.

2. **`B8.2.2` — Breakables PNG 5:1 (`src/objects/obstacles/breakable.ts`):**
   - Mapear `normal → breakable_wood`, `reinforced → breakable_metal`, `vault → breakable_vault`.
   - Largura visual `width * 1.04` preservando proporção nativa (`spriteSizeForWidth`, sem achatar), centrado sobre a hitbox `106×21`.
   - Manter `bounds`, `crackLayer` por cima no toque lento, tremor, estilhaços e fallback procedural.

3. **`B8.2.3` — Trocar `Shield` por `BOUNCE FLOOR` + Medalhões PNG nos 5 pickups:**
   - **`TUNING.powerup`:** `bounceFloorDurationMs: 8000` `[TESTE]`, `bounceFloorLaunchSpeed: 1850` `[TESTE]`.
   - **`src/objects/interactives/types.ts`, `src/core/interactive-spawner.ts`, `src/objects/interactives/pickup.ts`:** trocar `pickupShield` / `'shield'` por `pickupBounceFloor` / `'bounceFloor'` (mesmo peso no spawner).
   - **`PlayScene.ts` + `PowerupHud`:**
     - Coletar ativa `bounceFloorUntil = now + 8000`, popup **`BOUNCE FLOOR!`**, chip azul-cobalto (`#2E86DE`/ouro) no HUD (pausando timer corretamente em `Pause` e `Pit-Stop`).
     - Enquanto ativo, desenhar barra/piso elástico luminoso pulsante na borda inferior (acima da linha de morte, sem cobrir a barra de consumíveis), piscando nos últimos `2 s`.
     - Se a bola atingir a linha de morte (`b.y + b.r >= cameraY + height`) com `BOUNCE FLOOR` ativo: **não morre**, **não gasta `SAFETY NET`**, reposiciona rente acima (`cameraY + height - b.r - 2`), lança com `vy = -1850`, toca `audio.play('spring')`, popup **`BOUNCE!`**, flash no piso e **mantém o buff ativo** até o fim dos `8 s`.
     - Extrair helper puro (com teste unitário) para prioridade `BOUNCE FLOOR > SAFETY NET > morte`.
   - **Pickups PNG (`pickup.ts`):** renderizar os 5 medalhões (`pickup_magnet`, `pickup_aimed`, `pickup_sweet`, `pickup_feather`, `pickup_bounce_floor`) em `PICKUP_RADIUS * 2.15`, mantendo halo pulsante atrás, flutuação, partículas e fallback procedural.

4. **`B8.2.4` — Limpeza de props sem uso:**
   - `git rm public/assets/props/crate.png public/assets/props/water_tank.png`.
   - Remover `crate` e `water_tank` de `src/core/props.ts` (ficam **5 props ativos**); atualizar `tests/props.test.ts`.

5. **`B8.2.5` — Higiene de CI (`scripts/smoke.mjs`):**
   - Dar folga extra ao `waitFor` do fechamento de zoom (`> 0.99`) no passo `Barra: ativáveis gastam a carga` (eliminando o flake de CI `0.9856` vs `0.99`).
   - Validar carregamento sem 404 dos **14 sprites** (dimensões nativas) e **5 props**.

6. **`B8.2.6` — Versão, gates, verificação visual e push:**
   - `package.json` / `package-lock.json` → `0.18.0-dev`; `build-info.ts` → `W8.2` / `0.18.0-mvp1`.
   - Gates verdes (`typecheck`, `test`, `build`, `package`, `test:e2e`).
   - Verificação visual (`390×844` e `1280×720`, `DebugOverlay` parado): 3 breakables `~5:1`, 5 medalhões de pickups em `C1` e `C5`, e `BOUNCE FLOOR` ativo na borda inferior + chip no HUD.
   - Nota em `docs/release/w8.2-breakables-pickups-e-bounce-floor.md`.
   - `git add` (incluindo organização de docs + novos sprites + remoções), commit `feat(w8.2): breakables 5:1, medalhoes de pickups, bounce floor e limpeza de docs/props` e **`git push origin main`**.

**Retorno:** resumo curto (gates, ZIP/SHA-256, confirmação visual, confirmação da limpeza de docs/props e SHA em `main`).
```
