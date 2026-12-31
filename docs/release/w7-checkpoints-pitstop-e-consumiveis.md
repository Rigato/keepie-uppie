# W7 — Checkpoints, Pit-Stop & 7 Consumíveis (build 0.16.0-mvp1)

| | |
|---|---|
| **Build** | `0.16.0-mvp1` · `W7` |
| **Label esperado** | `W7 · 0.16.0-mvp1 · <sha>` (local sem `GITHUB_SHA`: `W7 · 0.16.0-mvp1 · dev`; sha curto entra no commit/build publicado) |
| **Pacote** | `package.json` / `package-lock.json` `0.16.0-dev` → ZIP `keepie-uppie-v0.16.0-mvp1.zip` via `scripts/package.mjs` |
| **Data** | 31/12/2026 |
| **Escopo** | Onda 7 (`docs/plano-evolucao-v3.md`, `docs/prompts/onda-7-openchamber.md`): B7.1 espaçamento dos cenários e skyline, B7.2 7 consumíveis (passivos × ativáveis), B7.3 Pit-Stop a cada 1000 m, B7.4 7 ícones PNG, B7.5 versão/gates/visual |
| **Status** | **Todos os gates verdes**, verificação visual aprovada em mobile e desktop; commit/push em `main` a cargo deste verificador |

## Resumo das mudanças

- **B7.1 — Novo espaçamento dos cenários e calibração do skyline:**
  - `TUNING.chapters` (`src/game/tuning.ts`): marcos **`0 / 800 / 1600 / 2400 / 3500 / 5000`** (`C1 STREET`, `C2 ROOFS`, `C3 SKY`, `C4 STRATOSPHERE`, `C5 SPACE`, `C6 LEGEND`), com `coinGoal` e `perfectGoal` recalibrados proporcionalmente (`35/5`, `70/10`, `100/15`, `140/22`, `200/30`).
  - `TUNING.difficulty.stageMeters = 800` `[TESTE]` (antes 500): degraus de +75 u/s no teto de queda acompanham a nova escala sem saturar no primeiro cenário.
  - `src/core/parallax-decor.ts`: `SKYLINE_SCROLL_RATE = 0.0167` `[TESTE]` (antes `0.05`) e `SKYLINE_FADE_DISTANCE = 60` `[TESTE]` — o skyline e as pipas seguem presentes em `C1 STREET` e `C2 ROOFS` (`1100 m` com telhados/caixas d'água visíveis), entram no fade suave por volta de `1420–1600 m` e já desapareceram em `1750 m` (`C3 SKY`), sem salto brusco.
  - `src/core/missions.ts`: missões de altitude recalibradas para a nova escala — `Reach 400 m` (+30), `Reach 1000 m` (+50), `Reach 2000 m` (+80), mantendo o ganho na run (`metersGained`).

- **B7.2 — 7 consumíveis, separação Passivos vs. Ativáveis:**
  - Catálogo em `src/core/consumables.ts`: **passivos** (`SAFETY NET` `125`, `COIN DOUBLER` `110` `[TESTE]`) nunca ocupam os 3 slots do loadout — entram automaticamente na run quando possuídos; **ativáveis** (`MAGNET` `75` / 45 s, `POWER KICK` `100` / próximo chute `BANGER`, `STREAK SAVER` `60` / 1 whiff, `FEVER SHOT` `140` `[TESTE]` / 8 s `ON FIRE!`, `SLOW FALL` `70` `[TESTE]` / 15 s a `0.7×` do teto de queda).
  - `src/ui/consumable-bar.ts`, `src/ui/consumable-icons.ts`, `src/ui/powerup-hud.ts`, `src/ui/shop-card.ts`, `src/ui/shop-loadout.ts`, `src/scenes/ShopScene.ts`: aba `BOOSTS` com seções `PASSIVES (AUTO)` (selo `AUTO`, sem botão `EQUIP`) e `ACTIVATABLES · 3 SLOTS`, `LoadoutPanel` exclusivo de ativáveis, e barra in-game com anel de estado legível sobre qualquer capítulo.
  - `src/platform/storage.ts`: sanitização retrocompatível — saves antigos com `'net'` no `loadout` perdem apenas essa entrada sem perder `inventory.net`; inventário always com as 7 chaves.

- **B7.3 — Checkpoints com Pit-Stop Shop a cada `1000 m`:**
  - Novo módulo puro `src/core/checkpoint-shop.ts` (+ `tests/checkpoint-shop.test.ts`): `nextCheckpointMeters` (`1000, 2000, 3000, …`), `checkpointMultiplier` (`1.0` fora da run; CP1 `1.25`, CP2 `1.5`, CP3 `1.8`, CP4 `2.1`, CP5 `2.5`, CP6+ `2.5 + (cp - 5) * 0.4`), `checkpointPrice` arredondado para múltiplos de 5, `isPitStopEnabled` (desabilitado no `DAILY`) e ledger `bankRunCoins` / `runCoinsToSettle` (sem duplicar nem perder moedas no `GAME OVER`).
  - Novo `src/ui/pitstop-shop.ts` e `src/scenes/PitStopScene.ts`: overlay opaco `PIT STOP · <m> m` com `COINS`, `PRICES ×1.25`, 7 cards com ícones PNG e preços inflacionados, estado dos passivos (`ACTIVE`/`EMPTY`/`INACTIVE`), ativáveis (`READY`/`USED — REFILL`/`BUY & EQUIP`) e botão grande `CONTINUE`.
  - `PlayScene`: pausa física/spawners/timers ao abrir, sincroniza carteira (`bankedRunCoins`), desloca deadlines absolutos pelo tempo pausado (`shiftDeadlines`) e retoma com bola em `cameraY + 260`, `serveMode` + `serveGravityScale` e prompt `TAP TO RESUME` — sem morte surpresa ao sair da loja.
  - `src/game/events.ts` ampliado para os novos eventos/consumíveis.

- **B7.4 — 7 ícones PNG `Golden Hour Pelada`:**
  - `public/assets/icons/{net,magnet,chutao,streak,fever,slow_fall,coin_doubler}.png` (128×128), carregados por `./assets/icons/<id>.png` com fallback procedural automático caso a textura não exista; renderizados em `ShopScene`, `PitStopShop` e `ConsumableBar`.

- **B7.5 — Versão e testes:** `0.16.0-dev`, `BUILD_PHASE = 'W7'`, `BUILD_VERSION = '0.16.0-mvp1'`; `tests/checkpoint-shop.test.ts` novo e 11 arquivos de teste atualizados; `scripts/smoke.mjs` ampliado (7 PNGs de ícones, loja BOOSTS, Pit-Stop em `1000 m` com compra e `CONTINUE`).

## Gates (execução local em 31/12/2026)

| Gate | Resultado | Detalhe |
|---|---|---|
| `npm run typecheck` | **exit 0** | `tsc --noEmit`, limpo |
| `npm test` | **exit 0** | **34 arquivos, 501 testes**, todos verdes (Vitest 4.1.12) |
| `npm run build` | **exit 0** | 98 módulos; aviso apenas do chunk do Phaser (`1.469,79 kB` / gzip `413,18 kB`), pré-existente |
| `npm run package` | **exit 0** | validação OK; 23 arquivos; conteúdo 2.569,0 KiB; ZIP **1.570.946 bytes (1534,1 KiB ≈ 1,50 MiB)**; maior path 30; SHA-256 `bf162fc56d1f38aabd9da955c15db6eac0af5f7ecf0d9e9a4bb648843462b6bc` |
| `npm run test:e2e` | **exit 0** | `scripts/smoke.mjs` contra `npm run preview -- --port 4173`: **PASS 18/18**, 0 erros de console/pageerror, 0 respostas HTTP ≥ 400 / `requestfailed`; 6 PNGs de bolas, 7 de ícones e 7 de props sem 404 |

O preview foi subido em background para o E2E e a captura visual, e encerrado ao final.

## Pacote final

- **Arquivo:** `release/keepie-uppie-v0.16.0-mvp1.zip` — **1.570.946 bytes (1534,1 KiB)**, conteúdo não comprimido 2.630.664 bytes (2569,0 KiB), 23 arquivos, maior path 30 caracteres — bem abaixo da meta de 5 MB.
- **SHA-256:** `bf162fc56d1f38aabd9da955c15db6eac0af5f7ecf0d9e9a4bb648843462b6bc` (conferido por `sha256sum`).
- **Conteúdo:** `index.html`, `assets/index-B9AeToCS.js`, `assets/index-DwwvBRVy.css`, 6 PNGs de bolas, **7 PNGs de ícones** (`chutao`, `coin_doubler`, `fever`, `magnet`, `net`, `slow_fall`, `streak`) e 7 PNGs de props. Todos os caminhos são relativos, sem `/` inicial nem `..`; `index.html` e CSS sem recursos externos.
- **Fora do ZIP:** nenhuma entrada `store/` nem `cover`; `release/` e `dist/` permanecem gitignored.

## Verificação visual (Playwright/Chromium no build servido)

Método: script temporário em `/tmp/opencode/w7-visual/` (não versionado) usando `playwright-core` e o mesmo Chromium do `scripts/smoke.mjs`, contra o build servido em `http://localhost:4173/`; `DebugOverlay` parado (`scene.stop('DebugOverlay')`) em todas as capturas; estado semeado via `window.keepie.game.registry` e altitude posicionada via `cameraY`/`minY`/`cameras.main.setScroll`. Screenshots em `/tmp/opencode/w7-visual/`. **0 erros de console/pageerror/404** em todas as sessões. Label visível em todas as telas: `W7 · 0.16.0-mvp1 · dev`. Todos os textos in-game permanecem **100% em inglês**.

### 1. `ShopScene` aba `BOOSTS` — mobile 390×844 @2x e desktop 1280×720 @1x

| Screenshot | Achado |
|---|---|
| `mobile-shop-boosts.png` | 7 cards com ícones PNG nítidos (`SAFETY NET`, `COIN DOUBLER`, `MAGNET`, `POWER KICK`, `STREAK SAVER`, `FEVER SHOT`, `SLOW FALL`), seções `PASSIVES (AUTO)` (selo `AUTO`, sem botão `EQUIP`) e `ACTIVATABLES · 3 SLOTS`, `LOADOUT 3/3`, `BACK` e label `W7 · 0.16.0-mvp1 · dev` legíveis; sem cortes nem sobreposição. |
| `desktop-shop-boosts.png` | Mesmo painel vertical central com laterais temáticas Golden Hour (`KEEPIE · UPPPIE`, `ONE INPUT`, `VERTICAL ARCADE`, `TAP THE BALL`); 7 ícones, seções, loadout, `BACK` e label legíveis, sem corte ou overlap. |

### 2. `PlayScene` com barra de consumíveis (`MAGNET`, `FEVER SHOT`, `SLOW FALL`)

| Screenshot | Achado |
|---|---|
| `mobile-play-consumables.png` | Barra inferior esquerda com os 3 PNGs nítidos e anéis de estado coloridos (roxo `MAGNET`, vermelho `FEVER`, azul `SLOW`), labels legíveis; HUD/skyline/kites intactos, sem corte nem overlap. |
| `desktop-play-consumables.png` | Mesma barra no painel vertical central; ícones e anéis legíveis, sem regressão no HUD ou na paralaxe. |

### 3. `PlayScene` em `C2 ROOFS` (`1100 m`) e `C3 SKY` (`1750 m`)

| Screenshot | Achado |
|---|---|
| `mobile-c2-roofs-1100m.png` / `settled-1100m.png` | `CHAPTER 2 · ROOFS`, `1100 m`: skyline lateral com telhados e caixas d'água presente na base, 2 pipas com linha curva visíveis; sem corte ou overlap no estado estabilizado. |
| `desktop-c2-roofs-1100m.png` | Mesma confirmação no desktop: skyline e pipas presentes em `C2 ROOFS`, cor quente do capítulo aplicada. |
| `mobile-c3-sky-1750m.png` / `settled-1750m.png` | `CHAPTER 3 · SKY`, `1750 m`: skyline e pipas já saíram suavemente por baixo, céu azul limpo com nuvens em camadas, sem resíduo nem salto visual. |
| `desktop-c3-sky-1750m.png` | Confirmação no desktop: `C3 SKY` sem skyline/pipas, transição limpa. |
| `settled-1500m.png` | Zona de fade (~1420–1600 m): resta só a ponta de uma caixa d'água/antena na borda inferior e as pipas esmaecendo — saída progressiva, sem desaparecimento abrupto. |

*Observação objetiva:* ao teleportar a altitude entre capítulos no harness, os popups transitórios de medalha (`BRONZE!`, depth 110) e o banner de entrada do capítulo (`CHAPTER 2 / ROOFS`, `CHAPTER 3 / SKY`) coincidem por ~1,6 s. Esse comportamento é **pré-existente do W6** (`PlayScene.onChapterComplete` + `onChapterEnter`, inalterado nesta onda) e desaparece no estado estabilizado (`settled-*.png`); não é regressão do layout W7.

### 4. Overlay `PIT STOP · 1000 m` aberto

| Screenshot | Achado |
|---|---|
| `mobile-pitstop.png` | Scrim escuro opaco (nenhum HUD vazando atrás), título `PIT STOP · 1000 m`, `COINS 1060` sincronizado, aviso `PRICES ×1.25`, 7 cards com ícones PNG e preços inflacionados (`155 / 140 / 95 / 125 / 75 / 175 / 90`), passivos em `EMPTY` / `INACTIVE`, `EQUIPPED 0/3`, botão `CONTINUE` grande e legível; sem cortes nem overlap. |
| `desktop-pitstop.png` | Mesmo overlay no painel vertical central, todos os 7 cards, preços, saldo e `CONTINUE` legíveis, sem corte ou sobreposição. |

## Observações

- `docs/gdd-keepie-uppie.md` **congelado** — não alterado nesta onda (regra do `AGENTS.md`).
- Branch `experiment/controle-linha` (`4cbe7bc`) **intacto** — não tocado, não mesclado, não apagado.
- **Sem tag e sem GitHub Release** antes de aprovação humana explícita.
- `[A DEFINIR]` Revisão/substituição do pickup `Shield` do mundo antes da arte da W8 (`docs/plano-evolucao-v3.md`).
- `[CONFIRMAR]` Calibração `[TESTE]` dos novos marcos (`800/1600/2400/3500/5000`), `stageMeters 800`, `SKYLINE_SCROLL_RATE 0.0167` / `SKYLINE_FADE_DISTANCE 60`, preços/durações de `FEVER SHOT 140` / `SLOW FALL 70` / `COIN DOUBLER 110` e inflação do Pit-Stop (`1.25/1.5/1.8/2.1/2.5`), além da percepção visual do fade do skyline rumo a `~1600 m`.
- Modelo de verificação: apenas `hy4-flash`; nenhum `glm-5.3` nem modelo da Meta.

## Pendência de teste humano

- `[TESTE]` Recarga forçada no celular e no GitHub Pages (`https://rigato.github.io/keepie-uppie/`) para evitar cache da versão anterior; conferir o label (`W7 · 0.16.0-mvp1 · <sha>`).
- `[TESTE]` Validar no aparelho o Pit-Stop em `1000 m` (compra, inflação de preços, `CONTINUE` e retomada segura com `TAP TO RESUME`), a barra com os novos ícones e a saída suave do skyline entre `C2 ROOFS` e `C3 SKY`; calibrar `src/game/tuning.ts` se necessário.
