# W1 — HUD com tema do capítulo, inglês 100%, Game Over limpo e fixes (build 0.12.1-mvp1)

| | |
|---|---|
| **Build** | `0.12.1-mvp1` · `W1` |
| **Label esperado** | `W1 · 0.12.1-mvp1 · <sha>` (local sem `GITHUB_SHA`: `… · dev`) |
| **Pacote** | `package.json` `0.12.1-dev` → ZIP `keepie-uppie-v0.12.1-mvp1.zip` via `scripts/package.mjs` |
| **Data** | 18/12/2026 |
| **Onda** | Onda 1 de `docs/plano-evolucao-v2.md` (blocos B1.1–B1.6) |
| **Status** | Implementada e verificada nos gates locais; pronto para commit/push em `main` pelo orquestrador |
| **Decisão pendente** | `[CONFIRMAR]` substituto de `"Chutão"`: **`BANGER`** (default proposto e aplicado na Onda 1) |

## Resumo por bloco

- **B1.1 — HUD e scrim adaptativos ao tema:**
  - `ChapterTheme` (`src/game/chapter-themes.ts`) ganhou os campos de UI `scrimColor`, `hudInk`, `hudInkDim`, `hudAccent`, `hudPlate`, `hudPlateStroke` e `hudDanger`, definidos para C1–C6 e interpolados em `blendThemes` junto com a transição de 60 m.
  - Temas claros (C1–C3) usam scrim claro e tinta escura; temas escuros (C4–C6, principalmente C5 `SPACE` e C6 `LEGEND`) usam scrim azul-escuro e tinta clara, sem faixa leitosa no topo.
  - Na travessia claro↔escuro (C3↔C4), `themeAt` mantém o `scrimColor` interpolado suave, mas não usa as cores de UI interpoladas através do cinza: escolhe a paleta inteira do regime ditado pela luminância do scrim misturado (limiar `0.18`) e só ajusta tinta/acentos/perigo em direção a preto ou branco o necessário para manter os alvos de contraste (4,5:1 tinta; 3:1 secundários, acento e perigo; placa/borda acompanham a paleta). `blendThemes` continua interpolando todos os campos (contrato dos testes puros).
  - `PlayScene` redesenha o scrim a cada mudança de tema e aplica as cores em `Hud`, `ChapterHud`, `StaminaBar`, `streakText`/barra de streak, `feverText`, `paceText`, `buildLabel`, `hint` e popups/labels de medalha. `isDarkScrim` (mesmo limiar WCAG de `themeAt`) substitui a checagem de luminância antiga em `PlayScene`; `StaminaBar.applyTheme` guarda o último estado e redesenha o `gfx` imediatamente (sem atraso de 1 frame).
- **B1.2 — Sem sobreposição do HUD até 99999 m:**
  - `altitudeValue` foi reduzido para 32px e o bloco central (`chapterHud` + `streakText` + barra de streak) foi reorganizado para manter folga mesmo com 5 dígitos e `STREAK 99 · ON FIRE · +5.0%`.
  - Streak sem tier (1–2) usa `hudInkDim` do tema atual (não mais a cor fixa do tema claro), legível em C4–C6 e no meio do blend.
  - Medido em 390×844 DPR 1: folga horizontal de **38,5 u (27,81 px CSS)** em `1720 m` + streak 11 e **19,5 u (14,08 px CSS)** em `12450 m` + streak 99, sem interseção dos bounds.
- **B1.3 — Game Over limpo:**
  - `die()` esconde `Hud`, `ChapterHud` (label/barra/banner e tweens), `streakText`/`streakBar`, `feverText`, `paceText`, `StaminaBar`, `PowerupHud`, barra de consumíveis, `buildLabel`, `hint`, pausa e anel de chute; a cena de morte (`showDeath()`) fica em `depth 120`, acima dos elementos visuais de HUD (depth 100–110).
  - `update()` retorna imediatamente se `this.dead` logo após `stepPhysics(dt)`, impedindo que o resto do frame real da morte (via `die()` dentro da física) reexiba barra/label de capítulo, streak ou anel de chute; `showDeath()` segue agendado por `delayedCall` (`deathDelayMs`).
  - Retry via `scene.restart()` restaura tudo normalmente (HUD visível, `0 m`, `CHAPTER 1 · STREET`, banner limpo).
- **B1.4 — 100% Inglês in-game:**
  - Capítulos em `TUNING.chapters`: `STREET`, `ROOFS`, `SKY`, `STRATOSPHERE`, `SPACE`, `LEGEND`.
  - `ChapterHud` usa `LEGEND` (não `LENDA`); `TitleScene` monta o capítulo fallback a partir de `CHAPTERS` (sem `'CHAPTER 1 · RUA'` hardcoded).
  - `CONSUMABLES.chutao.description` passou a dizer `full-power Banger.` e o popup de `showChutao()` virou `BANGER!` (nome da loja mantido como `POWER KICK`).
  - Varredura dos textos visíveis em Título, Loja, Play (C1/C5/C6) e Game Over não encontrou strings em português.
- **B1.5 — Passo de interativos unificado:**
  - `src/core/interactive-spawner.ts` passou a chamar `interactiveStepAt(meters)` de `src/core/chapters.ts`, removendo a curva duplicada com `startStepMeters`/`minStepMeters`.
  - Os campos órfãos `startStepMeters`, `minStepMeters` e `stepAtMeters` de `TUNING.interactive` em `src/game/tuning.ts` foram removidos; o comentário aponta para `interactiveStepAt(meters)`.
  - Testes em `tests/interactive-spawner.test.ts` cobrem a curva unificada e a igualdade com o passo agendado pelo spawner.
- **B1.6 — Versão, smoke, build e publicação:**
  - `package.json` atualizado para `0.12.1-dev`; `package-lock.json` (que estava defasado em `0.5.0-dev`) alinhado para `0.12.1-dev`.
  - `src/game/build-info.ts` atualizado para `BUILD_PHASE = 'W1'` e `BUILD_VERSION = '0.12.1-mvp1'`, preservando `BUILD_SHA`/`BUILD_LABEL`. `scripts/package.mjs` continua compatível: converte `0.12.1-dev` em `0.12.1-mvp1` no ZIP e no manifest.
  - `scripts/smoke.mjs` não precisou de alteração nesta onda (já passou 14/14 com os textos atuais).
  - Nova verificação unitária de contraste WCAG dos temas em `tests/chapter-themes.test.ts`, incluindo varredura fina (passo de 0,25 m) de toda a faixa de blend C1↔C2, C2↔C3, C3↔C4, C4↔C5 e C5↔C6 para `hudInk`/`hudInkDim`/`hudAccent`/`hudDanger` contra o scrim e `hudInk` contra `hudPlate`.

## Decisão `[CONFIRMAR]` — `BANGER`

- A Onda 1 aplicou o default proposto no plano para substituir `"Chutão"`: **`BANGER`** na descrição do Power Kick (`full-power Banger.`) e no popup (`BANGER!`).
- O nome do item na loja permanece **`POWER KICK`**; apenas a gíria do efeito/descrição/popup foi trocada.
- Alternativas sugeridas para o usuário opinar após testar: **`BIG BOOT`**, **`ROCKET KICK`** e **`THUNDERBOOT`**.
- Status: **`[CONFIRMAR]`** — se o usuário escolher outra alternativa, trocar a descrição em `src/core/consumables.ts` e o popup em `src/scenes/PlayScene.ts`.

## Arquivos principais alterados

- Código: `src/game/chapter-themes.ts`, `src/game/tuning.ts`, `src/scenes/PlayScene.ts`, `src/scenes/TitleScene.ts`, `src/ui/hud.ts`, `src/ui/chapter-hud.ts`, `src/ui/stamina-bar.ts`, `src/core/consumables.ts`, `src/core/interactive-spawner.ts`.
- Versão/build: `package.json`, `package-lock.json`, `src/game/build-info.ts`.
- Testes: `tests/chapter-themes.test.ts`, `tests/interactive-spawner.test.ts`.
- Governança/documentação: `AGENTS.md`, `GEMINI.md`, `docs/plano-evolucao-v2.md`, `docs/prompts/onda-1-opencode.md`, `docs/release/w1-hud-tema-ingles-e-fixes.md` (esta nota).

## Gates (execução local em 18/12/2026)

- `npx vitest run tests/chapter-themes.test.ts tests/interactive-spawner.test.ts`: **55 testes em 2 arquivos**, todos verdes (inclui os novos testes de contraste ao longo dos blends).
- `npm run typecheck`: limpo (`tsc --noEmit`, exit 0).
- `npm test`: **266 testes em 17 arquivos**, todos verdes (Vitest 4.1.12, duração 1,40 s).
- `npm run build`: ok — 73 módulos; `dist/index.html` 1,47 kB (gzip 0,68 kB), CSS 1,89 kB (gzip 0,92 kB), JS 1.377,54 kB (gzip 383,21 kB). Aviso de chunk > 500 kB pré-existente.
- Smoke E2E (`npm run test:e2e` contra `npm run preview` em `http://localhost:4173/`): **PASS 14/14**, viewport 390×844 @2x, Chromium `/usr/bin/chromium`, URL `?debug=1&resetSave=1`, **0 erros de console/pageerror**. Cobre boot, loja/BACK, toque, chute, morte/save/retry, estamina, barra de ativáveis, pause, rotação da bola, barreira e console limpo. Preview encerrado ao final (porta 4173 liberada).

## Verificação visual (390×844, DPR 1, preview local)

Método: Playwright/Chromium com `?debug=1&resetSave=1`; a cena `DebugOverlay` foi encerrada (`game.scene.stop('DebugOverlay')`, confirmado inativo) antes de cada screenshot para refletir o jogo normal. Cenários de Play foram posicionados via `window.keepie` com física/spawners congelados e `hint` ocultado (estado posterior ao primeiro chute).

Screenshots em `/tmp/opencode/w1-visual/`:

- `01-title.png` — Título em inglês (`KEEPIE`, `UPPIE`, `ENDLESS VERTICAL ARCADE`, `TAP TO PLAY`, `CHAPTER 1 · STREET`, `BEST 0 m`, `COINS 0`, `SHOP`), label `W1 · 0.12.1-mvp1 · dev`.
- `02-shop.png` — Loja em inglês (`SAFETY NET`, `MAGNET`, `POWER KICK`, `STREAK SAVER`, descrições EN, `LOADOUT 0/3`, `BACK`), contraste legível; botões `BUY`/`EQUIP` aparecem esmaecidos por serem estado desabilitado sem moedas.
- `03-c1-street-140m.png` — C1 `STREET`, 140 m, HUD e capítulo legíveis sobre scrim claro.
- `04-c5-space-1720m-streak11.png` — C5 `SPACE`, 1720 m, `STREAK 11 · ON FIRE · +5.0%`, scrim azul-escuro sem faixa leitosa.
- `05-c6-legend-12450m-streak99.png` — C6 `LEGEND`, 12450 m, `STREAK 99 · ON FIRE · +5.0%`, 5 dígitos sem tocar o bloco central.
- `06-gameover.png` — Game Over limpo, sem HUD, banner ou label vazando.
- `07-blend-c3-c4.png` — meio da transição C3↔C4 (`1000 m`, streak 2 sem tier): scrim cinza-azulado `#7c8ba0` (luminância 0,2529), UI na paleta clara ajustada (`hudInk` `#13233a` 4,56:1; `hudInkDim` `#334152` 3,00:1; `hudAccent` `#064842` 3,01:1; `hudDanger` `#762121` 3,01:1; `hudInk`/`hudPlate` 14,91:1). HUD, capítulo, streak e `STAMINA` legíveis, sem texto sumindo no cinza.
- `08-blend-c3-c4-dark-side.png` — lado escuro da mesma transição (`1045 m`, streak 12): já na paleta escura (`hudInk` `#f2f6ff` 11,95:1, `hudInkDim` 7,51:1, `hudAccent` 7,06:1, `hudDanger` 5,70:1), scrim suave.

### Checagens programáticas

- **Bounds `altitudeValue` × `streakText` (unidades de UI 540×1080):**
  - C5 (`1720 m`, streak 11): altitude `left 26 · right 142 · top 36 · bottom 75`; streak `left 180,5 · right 359,5 · top 57,5 · bottom 70,5`; folga horizontal **38,5 u (27,81 px CSS)**, sem interseção.
  - C6 (`12450 m`, streak 99): altitude `left 26 · right 161 · top 36 · bottom 75`; streak `left 180,5 · right 359,5 · top 57,5 · bottom 70,5`; folga horizontal **19,5 u (14,08 px CSS)**, sem interseção.
  - (As faixas verticais se sobrepõem porque os blocos ficam lado a lado no topo; os retângulos não se cruzam.)
- **Scrim e contraste:**
  - C1: scrim `#d9e8f3` (luminância 0,7894; claro), `hudInk` `#13233a` com contraste **12,63:1** sobre o scrim e **14,78:1** sobre a placa.
  - C5: scrim `#0a1024` (luminância 0,0056; escuro), `hudInk` `#f1f5ff` **17,3:1**, `hudInkDim` `#b4c0e0` **10,39:1**, `hudAccent` `#9fb2ff` **9,25:1**; streak `#ffb05c` **10,44:1**.
  - C6: scrim `#070b18` (luminância 0,0035; escuro), `hudInk` `#f7f8ff` **18,53:1**, `hudInkDim` `#c0c5da` **11,44:1**, `hudAccent` `#f5c542` **12,1:1**; streak `#ffb05c` **10,86:1**.
  - Amostragem de pixels na faixa superior do canvas (y≈42 CSS): C5 média RGB `(10, 15, 35)` e C6 `(6, 10, 22)`, contra `(214, 230, 242)` em C1 — confirma scrim escuro nos capítulos C5/C6.
  - **Blend C3↔C4 (940–1060 m, amostragem de 0,05 m):** mínimo `hudInk`/scrim **4,50:1**, `hudInkDim`/scrim **3,00:1**, `hudAccent`/scrim **3,00:1**, `hudDanger`/scrim **3,00:1**, `hudInk`/`hudPlate` **14,78:1**. A troca de paleta cai em ~1008,3 m (luminância do scrim ~0,18); antes dela a tinta é `#020407`, depois `#fbfdff`. Sem o ajuste, o blend linear daria ~1,03:1 no meio.
  - **Demais blends (passo de 0,05 m):** C1↔C2 mínimo 12,62 / 5,72 / 4,90 / 4,81 (ink/dim/accent/danger); C2↔C3 12,89 / 5,44 / 5,00 / 4,93; C4↔C5 13,34 / 8,38 / 7,88 / 6,36; C5↔C6 17,30 / 10,39 / 9,23 / 8,09.
- **Morte no frame real:** com a bola forçada abaixo da tela em `140 m` e streak 5, logo após `stepPhysics` chamar `die()` (antes de `showDeath()`), ficam imediatamente invisíveis: `Hud`, `ChapterHud` (label/barra/banner), `streakText`, `streakBar` (0 comandos), `kickRing`, `paceText`, `StaminaBar` (label/gfx), pausa, `buildLabel` e `hint`; depois de `deathDelayMs` o overlay de Game Over aparece e `retryReady` fica `true`.
- **Game Over:**
  - Overlay de morte encontrado em `depth 120`; estão invisíveis: todos os campos do `Hud` (`altitudeLabel`, `altitudeValue`, `bestLabel`, `coinIcon`, `coinValue`), `ChapterHud` (`label`, `bar`, `banner`), `paceText`, `streakText`, `feverText`, `StaminaBar` (`label` e gfx), `PowerupHud` (`aimedGfx`/`aimedText`), slots e zones da barra de consumíveis, `buildLabel`, `pauseZone`, `pauseIcon` e `hint`.
  - Fora do overlay só restam: `streakBar` (Graphics depth 100 com 0 comandos após `clear()`, invisível na prática) e a Zone interativa invisível do botão `SHOP` em depth 121 (necessária para o toque no botão). Nenhum pixel de HUD vaza.
  - Retry pelo toque em `TAP TO RETRY`: `dead=false`, `retryReady=false`, HUD/capítulo/estamina/botão de pausa/hint restaurados, altitude `0 m`, label `CHAPTER 1 · STREET`, banner oculto.
- **Console:** 0 erros de console/pageerror durante toda a verificação visual.

## Observações e riscos

- O label local do build mostra `W1 · 0.12.1-mvp1 · dev` (Vite usa `GITHUB_SHA` quando presente; no CI/Pages vira `W1 · 0.12.1-mvp1 · <sha curto>`). Não há discrepância entre `build-info.ts`, `package.json` e `scripts/package.mjs`.
- `package-lock.json` estava com versão `0.5.0-dev`; foi apenas alinhado para `0.12.1-dev` (sem mudar dependências).
- O overlay de Game Over usa `dim` com alpha 0,98: pode haver vazamento mínimo (~2%) do cenário de fundo, sem HUD/banner legível.
- Na Loja, os botões `BUY`/`EQUIP` desabilitados continuam com contraste baixo por estilo de estado desabilitado pré-existente; não faz parte do escopo da Onda 1.
- `TUNING.spawn` ainda mantém `startStepMeters`, `minStepMeters` e `stepAtMeters` sem referências em `src/`/`tests/` (a curva de obstáculos já vem de `obstacleStepAt`); foram apenas reportados, sem remoção nesta onda.
- GDD inalterado (`docs/gdd-keepie-uppie.md`); governança atualizada/incluída no pacote (`AGENTS.md`, `GEMINI.md`, `docs/plano-evolucao-v2.md`, `docs/prompts/onda-1-opencode.md`); sem tag/GitHub Release.
