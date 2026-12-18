# W4 — Cosméticos, loja GEAR/BOOSTS e Desafio Diário (build 0.13.0-mvp1)

| | |
|---|---|
| **Build** | `0.13.0-mvp1` · `W4` |
| **Label esperado** | `W4 · 0.13.0-mvp1 · <sha>` (local sem `GITHUB_SHA`: `… · dev`) |
| **Pacote** | `package.json` `0.13.0-dev` → ZIP `keepie-uppie-v0.13.0-mvp1.zip` via `scripts/package.mjs` |
| **Data** | 18/12/2026 |
| **Onda** | Onda 4 de `docs/plano-evolucao-v2.md` (blocos B4.0–B4.5) |
| **Status** | Implementada, gates verdes e verificação visual aprovada; committing/push em `main` pelo subagente de fechamento |

## Resumo por bloco

- **B4.0 — Higiene pós-Onda 3:**
  - Missões de altitude (`reach_200m`, `reach_400m`, `reach_750m`) passam a medir **ganho dentro da run** (`meters − startOffset`), eliminando conclusão instantânea ao nascer em checkpoint C2/C3.
  - `"Score 1 Goal"` padronizada como `mode: 'run'` (equivalente a `total` para 1 gol, mais consistente ao lado de `"Score 3 Goals total"`). Testes atualizados em `tests/missions.test.ts`.
- **B4.1 — Loja em duas abas (`BOOSTS` / `GEAR`):**
  - `BOOSTS`: os 4 consumíveis (`SAFETY NET` 125, `MAGNET` 75, `POWER KICK` 100, `STREAK SAVER` 60) e o loadout de 3 slots.
  - `GEAR`: sink permanente de moedas com sub-abas `BALLS` (7 itens) e `TRAILS` (5 itens). Bolas: `CLASSIC` 0 (procedural), `STREET BEAT` 200, `GOLDEN SUNSET` 350, `FIREBALL` 500, `RETRO 70S` 650, `COSMIC ORB` 900, `LEGEND GOLD` 1500. Rastros: `CLASSIC` 0, `CHALK DUST` 150, `SPARKS` 300, `SUNSET RIBBON` 450, `STARDUST` 700.
  - Compra desbloqueia para sempre e **auto-equipa** o item; equipar aplica imediatamente no `TitleScene` e na `PlayScene`. Badge `!` do `SHOP` no `GAME OVER` considera o item comprável mais barato ainda não possuído (consumíveis ou `GEAR`).
  - Lógica pura de catálogo/preços em `src/core/cosmetics.ts` (`BALLS`, `TRAILS`, `canBuyCosmetic`, `unlockBall`, `unlockTrail`, sanitizadores) com testes em `tests/cosmetics.test.ts`.
- **B4.2 — Integração híbrida das 6 bolas PNG:**
  - `public/assets/balls/*.png`: 6 PNGs RGBA 192×192 em caminhos **relativos** `./assets/balls/<id>.png`, pré-carregados no boot (`preloadBallAssets`) com fallback automático para a bola procedural `classic` se a textura faltar.
  - `src/ui/ball.ts`: bola cosmética usa **uma única camada `pattern` com a arte PNG, sem o disco procedural atrás** — zero halo/franja nas bordas transparentes. O contêiner externo (glow/marcador de Ponto Doce) fica parado; só o padrão gira, preservando rotação livre, `touchMark`, Fever e `contentAnchor`.
  - `src/ui/trail.ts`: 5 estilos procedurais (`classic`, `chalk`, `sparks`, `sunset`, `stardust`) aplicados em `PlayScene.updateTrail`; no Fever o visual quente continua sobrepondo/ destácando-se do rastro equipado.
- **B4.3 — Desafio Diário:**
  - Novo módulo puro `src/core/daily.ts`: data local `YYYY-MM-DD` → seed determinística (FNV-1a) e modificador rotativo, **zero backend**, com testes em `tests/daily.test.ts`.
  - 5 modificadores: `LOW GRAVITY` (gravidade ×0,8), `GLASS WORLD` (chances 0,65/0,4 de breakables/vaults), `DOUBLE GOALS` (gap de gol ×0,5), `MEGA CLUTCH` (CLUTCH ×3 moedas), `TURBO FALLS` (teto de queda inicial 1050 u/s desde 0 m).
  - Card compacto `DAILY` no título com o modificador do dia e `BEST <n> m` local; clique inicia run sempre em 0 m, com seed do dia nos spawners e banner discreto `DAILY · <MODIFIER>` no HUD.
  - `GAME OVER` de run diária exibe `COPY SCORE`, copiando `Keepie-Uppie Daily YYYY-MM-DD · <N> m · <MODIFIER>` com fallback seguro de clipboard; em run normal o botão não aparece.
- **B4.4 — Save aditivo (`SaveV1`):**
  - Novos campos `unlockedBalls`, `equippedBall`, `unlockedTrails`, `equippedTrail` e `dailyBest: { date, meters, modifierId } | null`, todos sanitizados em `sanitizeSave` com defaults seguros. Saves `0.12.x` migram sem perder progresso; `dailyBest` exige data válida, metros finitos e modificador conhecido.
- **B4.5 — Versão, gates e entrega:**
  - `package.json` / `package-lock.json` em `0.13.0-dev`; `src/game/build-info.ts` em `BUILD_PHASE = 'W4'` / `BUILD_VERSION = '0.13.0-mvp1'` (label local `W4 · 0.13.0-mvp1 · dev`).
  - `scripts/smoke.mjs` atualizado: valida as 6 texturas 192×192, o fluxo `BOOSTS → GEAR/BALLS → GEAR/TRAILS → BACK` e o reset de `settings.data` da cena Play.

## Decisões técnicas do Lote B

- **Bola PNG sem base procedural atrás:** a textura transparente é desenhada como camada única para não vazar cor nas bordas — zero halo em qualquer fundo (verificado em C1 e C5). A bola `classic` permanece integralmente procedural.
- **Compra auto-equipa:** `unlockBall`/`unlockTrail` já gravam o id em `equippedBall`/`equippedTrail`; o "EQUIP" manual continua disponível para itens já possuídos.
- **`dailyBest`:** persistido por data local; o título e o banner só exibem `BEST` quando a data do recorde é a de hoje.
- **Seed diária nos spawners:** a seed da data alimenta `spawner.reset`, `interactiveSpawner` e `goalSpawner`; a run normal continua sortiando seed.
- **`settings.data` do Phaser resetado com `{}`:** o `TitleScene` inicia `Play`/`Shop` com objeto explícito para que o payload `daily` da run anterior não vaze para a run normal seguinte.

## Gates (execução local em 18/12/2026)

- `npm run typecheck`: limpo (`tsc --noEmit`, exit 0).
- `npm test`: **408 testes em 26 arquivos**, todos verdes.
- `npm run build`: ok — aviso apenas do chunk do Phaser (~1,43 MB) pré-existente; 6 PNGs copiados para `dist/assets/balls/`, referências `./assets/balls/...` relativas.
- `npm run package`: OK — `release/keepie-uppie-v0.13.0-mvp1.zip`, **711,6 KiB (~0,70 MB)** (conteúdo 1722,5 KiB, 9 arquivos). `release/manifest.json` com `paths` relativos (`assets/balls/...`, `assets/index-*.js`, `assets/index-*.css`, `index.html`) e sem referências absolutas/externas; os 6 PNGs presentes no ZIP.
- `npm run test:e2e` (`scripts/smoke.mjs` contra `npm run preview`): **PASS 15/15**, **0 erros de console/pageerror/asset/HTTP**.

## Verificação visual (390×844, DPR 2, preview local)

Método: Playwright/Chromium com viewport 390×844 @2x, `DebugOverlay` parado (`game.scene.stop('DebugOverlay')` confirmado inativo antes de cada captura). Screenshots em `/tmp/opencode/w4-visual/` (**não versionados**).

- **`01-title-daily.png` — Título:** bola PNG equipada (`GOLDEN SUNSET`) nítida; card `DAILY · LOW GRAVITY` com `BEST 128 m`, sem sobreposição com `RANK`/`COINS`/`TAP TO PLAY`/`SHOP`; todo o texto em inglês e legível.
- **`02-shop-boosts.png` / `10-shop-boosts-5000coins.png` — `BOOSTS`:** 4 consumíveis com preços/descrições e `LOADOUT 0/3`; abas `BOOSTS`/`GEAR` visíveis; com moedas os botões `BUY` aparecem habilitados.
- **`03-shop-gear-balls.png` / `11-shop-gear-balls-5000coins.png` — `GEAR/BALLS`:** 7 bolas, 6 com PNGs reais nítidos e `CLASSIC` procedural; preços e estados `BUY`/`EQUIP`/`EQUIPPED` corretos, sem cortes ou sobreposição em 390×844.
- **`04-shop-gear-trails.png` / `12-shop-gear-trails-5000coins.png` — `GEAR/TRAILS`:** 5 rastros com prévias visíveis, preços e estados coerentes; sub-abas `BALLS`/`TRAILS` visíveis.
- **`05-play-c1-fireball.png` / `06-play-c5-space.png` — Play `FIREBALL` + `STARDUST`:** bola PNG nítida e girando em C1 (fundo claro) e C5/`SPACE` (fundo escuro, 1500 m); rastro customizado visível em movimento (`15-c1-stardust-trail.png`).
- **`13-c1-noglow-crop.png` / `16-c5-noglow-crop.png` — zero halo:** com o `glow` intencional do jogo oculto via debug, as bordas transparentes da PNG ficam limpas nos dois fundos — **zero halo/anel/franja colorida** confirmado em C1 e C5. O círculo suave visto nas capturas normais é o glow pré-existente (`PALETTE.ball`, alpha 0,09), não vazamento da textura.
- **`07-play-daily-banner.png` — banner diário:** `DAILY · LOW GRAVITY` legível no HUD, sem atropelar `ALTITUDE`/`STAMINA`.
- **`08-gameover-daily-copy.png` — GAME OVER diário:** `COPY SCORE` visível e separado de `PLAY AGAIN`/`SHOP`, sem colisão; **`09-gameover-normal.png`** confirma ausência do botão em run normal.
- **Checagens programáticas:** `DebugOverlay` inativo em todas as capturas; 0 erros de console/pageerror/HTTP; `dailyBest` do dia e seed/modificador coerentes.

## Itens `[TESTE]` / `[CONFIRMAR]` para o usuário (GitHub Pages / celular)

### `[CONFIRMAR]` — decisões de design pendentes

- **Nomes e preços dos rastros** (`CHALK DUST` 150, `SPARKS` 300, `SUNSET RIBBON` 450, `STARDUST` 700) e das bolas (200–1500 moedas) — calibrar economia após o playtest (`[CONFIRMAR]`).
- **Modificadores diários** e a rotação por data — confirmar se a ordem cíclica e os 5 efeitos atendem ao esperado (`[CONFIRMAR]`).
- Opcional: **brilho estático extra nas bolas PNG** se a direção de arte pedir (hoje o acabamento é o glow suave pré-existente).

### `[TESTE]` — verificar no jogo

- Valores em `TUNING.daily`: `turboFallSpeedLimit = 1050`, `glassWorldConvertChance = 0.65`, `glassWorldVaultChance = 0.4`, gravidade `LOW GRAVITY ×0,8`, gap `DOUBLE GOALS ×0,5` e `MEGA CLUTCH ×3`.
- **Missões de altitude** com ganho relativo: recalibrar distâncias se parecerem fáceis/fáceis demais em checkpoint.
- `COPY SCORE` no celular: permissão de clipboard e fallback; texto/share com a data e o modificador corretos.
- Contraste das **prévias dos rastros claros** (`CHALK DUST`, `SUNSET RIBBON`) no cartão de fundo claro da loja — observação menor, não bloqueante; no jogo os rastros aparecem corretamente.
- Recarregar forçado no celular para pegar a nova versão no GitHub Pages.

**Lembrete:** `docs/gdd-keepie-uppie.md` permanece **congelado** até a implementação, os testes no navegador/celular e a confirmação explícita do usuário.

## Observações e riscos

- O label local do build mostra `W4 · 0.13.0-mvp1 · dev` (Vite usa `GITHUB_SHA` quando presente; no CI/Pages vira `W4 · 0.13.0-mvp1 · <sha curto>`). `package.json`, `package-lock.json`, `build-info.ts` e `scripts/package.mjs` coerentes (`0.13.0-dev` → `0.13.0-mvp1` no ZIP/manifest).
- Save é **aditivo**: saves `0.12.x` recebem os novos campos cosméticos/`dailyBest` sem perder progresso, missões ou checkpoint.
- Nenhum request externo em runtime; os 6 PNGs são locais e relativos — compatíveis com GitHub Pages e com o ZIP de portais.
- `docs/gdd-keepie-uppie.md` inalterado; sem tag/GitHub Release; branch `experiment/controle-linha` (`4cbe7bc`) não tocado.
