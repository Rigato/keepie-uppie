# W2 — Core feel e risco/recompensa (build 0.12.2-mvp1)

| | |
|---|---|
| **Build** | `0.12.2-mvp1` · `W2` |
| **Label esperado** | `W2 · 0.12.2-mvp1 · <sha>` (local sem `GITHUB_SHA`: `… · dev`) |
| **Pacote** | `package.json` `0.12.2-dev` → ZIP `keepie-uppie-v0.12.2-mvp1.zip` via `scripts/package.mjs` |
| **Data** | 18/12/2026 |
| **Onda** | Onda 2 de `docs/plano-evolucao-v2.md` (blocos B2.0–B2.8) |
| **Status** | Implementada, gates verdes; aguardando commit/push em `main` pelo orquestrador |

## Resumo por bloco

- **B2.0 — Bola some ao morrer:**
  - `die()` (`src/scenes/PlayScene.ts`) esconde imediatamente `ballView` (halo incluso), limpa/oculta todos os fantasmas de `trail`, destrói a marca de toque e oculta faixa `CLUTCH!`, vinheta de Fever e linha `BEST`.
  - Não sobra halo preso na borda inferior durante os `900 ms` até o `GAME OVER`; HUD, estamina e overlays de exaustão continuam limpos na morte.
- **B2.1 — Safeguard de emergência da estamina (Opção B):**
  - `TUNING.stamina.emergencySaveRatio = 0.7` (`[TESTE]`).
  - `src/core/stamina.ts`: `isEmergencySave(screenYRatio, threshold?)` (ignora valores inválidos/negativos) e `spendKick(screenYRatio = 0)` libera o chute na faixa `screenYRatio >= 0.70` mesmo em exaustão, marcando `emergencySave: true` **sem** resetar `recoverElapsed`/recuperação em andamento. Fora da faixa (`< 0.70`), o bloqueio anterior é mantido.
  - `PlayScene`: `handleTap`/`resolveBufferedTap` consultam o safeguard antes de bloquear; `applyKick` toca áudio `save` (pitch do streak, `volume 0.9`; `perfect` ainda entra mais baixo se houver) e exibe popup `SAVE!` com cores de alto contraste. O toque de emergência conta normalmente em streak/runStats e **não** é bloqueado.
- **B2.2 — `CLUTCH!` nos últimos 20% da tela:**
  - `src/core/clutch.ts`: `isClutchZone(screenYRatio, vy, zoneRatio?)` (somente `vy > 0` e `screenYRatio >= 0.80`) e `clutchZoneAlpha`; `src/ui/clutch-zone.ts` desenha gradiente `amber` → `coral` subindo `bandHeight = 140 u` da borda inferior com alpha pulsante (`pulseMaxAlpha = 0.34`).
  - `PlayScene`: SFX curto `clutchZone` ao entrar na zona (resetando quando a bola sobe ou sai, sem spam); chute na zona gera popup `CLUTCH!`, burst `gold`/`cream`, `+1` moeda (`×2` no Fever via `addCoins`), hit-stop extra de `25 ms`, `runStats.clutchKicks += 1`.
  - Ajuste da verificação visual: `ClutchZoneView` passou de `BlendMode.ADD` para mistura normal — em C1–C3 o ADD estourava para branco e apagava o tom coral/âmbar; agora a faixa tinge o céu claro e escuro.
- **B2.3 — `VOLLEY!` e `BANK!` (+ `runStats` em memória):**
  - Novo módulo puro `src/core/style-bonus.ts` (`StyleBonusTracker`): contato com obstáculo marca `obstacleAt`, quique em parede marca `wallAt`; `consumeKick(now)` devolve `'volley'` com prioridade sobre `'bank'` dentro de `windowMs`, consumindo o rebote (1 bônus por rebote; eventos expirados ignorados).
  - `PlayScene` chama `noteObstacleContact` em contatos de obstáculos (barreiras, bumpers, ramps, breakables refletidos, shutters, postes de gol, etc.; não conta em `shatter`/`damp`) e `noteWallBounce` nas paredes; `VOLLEY!` rende `volleyCoins = 2`, `BANK!` rende `bankCoins = 1` (ambos `×2` no Fever), com popups e SFX próprios (`volley`/`bank`).
  - `runStats` em memória na cena (`RunStats`: `maxStreak`, `perfects`, `clutchKicks`, `volleys`, `bankShots`, `shatters`, `goals`), sem alterar o Game Over atual.
- **B2.4 — Fever espetacular (`ON FIRE!`) + escala musical pentatônica:**
  - Novo `src/ui/fever-fx.ts`: tons do rastro (`FEVER_TRAIL_TONES` em cream → gold → amber → coral), `feverTrailTone`, pulso `feverAuraPulse` e `FeverVignette` lateral âmbar/coral (`alpha` ~0,12–0,18 pulsante). Ajuste de verificação visual: vinheta também saiu de `ADD` para mistura normal para aparecer como tinta âmbar sutil em C1–C3.
  - `PlayScene`: aura dupla pulsante (externa âmbar com contorno coral, interna dourada/creme), rastro quente de 4 tons no Fever, `feverText` com contagem regressiva já existente; `breakables` normais e `vault` quebram com qualquer velocidade durante o Fever — `obstacle.contact(..., { feverActive: isFever() })` e nova regra pura `src/core/break-rule.ts` (`shouldShatterBreakable`, `breakThresholdFor`, `resolveBreakableVariant`); `reinforced` continua exigindo `reinforcedBreakSpeed = 2400`.
  - Novo `src/core/music-scale.ts`: `PENTATONIC_MAJOR = [1, 9/8, 5/4, 3/2, 5/3, 2]`, `CoinChainPitch` (moedas dentro de `coinChainWindowMs = 1200 ms` sobem de degrau até +1 oitava, reset ao parar) e `kickPitchForStreak` (pitch dos chutes sobe `kickPitchStep = 0.02` até `kickPitchMax = 0.12` no `onFireAt`).
  - `src/fx/audio.ts`: novos SFX procedurais/variações (`save`, `clutchZone`, `volley`, `bank`, `newBest` e suporte de pitch na coleta/chute) sem requests externos.
- **B2.5 — Marca visual de "onde chutei" na bola:**
  - Novo `src/ui/touch-mark.ts` (`TouchMarkView` + `clampTouchPoint`): anel dourado + halo creme + núcleo no ponto do toque, clampado ao raio visual `ball.r` quando o toque cai na área generosa de 75 u, com fade-out em `touchMark.durationMs = 180 ms`.
  - `PlayScene` dispara `touchMark.show(ball.x, ball.y, tapX, tapY, ball.r)` em `applyKick` e `fireAim`; `angleRadius` e física do chute não foram alterados.
- **B2.6 — Linha física de `BEST` no mundo + `NEW BEST!`:**
  - Novo `src/ui/best-line.ts` (`BestLine`): linha horizontal dourada tracejada (`dashLength = 16`, `gapLength = 10`, sombra discreta) em `startY - bestMeters * pxPerMeter` dentro de `contentBack` (acompanha o zoom), com placa azul-marinho, bandeirinha dourada e tag compacta `BEST <N> m`.
  - `PlayScene`: mostra a linha quando `save.bestMeters > 0`; ao cruzar o recorde do início da run pela primeira vez (`newBestShown`), dispara `NEW BEST!` com burst `gold`/`cream` e SFX `newBest` (1× por run). `bestAtRunStart`/alvo da linha são mantidos no retry.
- **B2.7 — Higiene pós-Onda 1:**
  - Novo `src/core/pop-contrast.ts`: `popColors(color, dark)` preserva a identidade quando o contraste já é suficiente e ajusta luminosidade HSL para `>= 4.5:1` contra o regime (`POP_LIGHT_BACKGROUND`/`POP_DARK_BACKGROUND`), com stroke sempre de luminância oposta; `POPUP_BASE_COLORS` cobre `BRONZE!`, `SILVER!`, `GOLD!`, `CLUTCH!`, `VOLLEY!`, `BANK!`, `BANGER!`, `SAVE!`, `NEW BEST!`, `PERFECT`, `GOAL!`, `FEVER!`, `SHIELD!`, `SWEET SPOT!`, `FEATHER!` e moedas.
  - `PlayScene.popLabel` usa `popColors` com `isDarkScrim(themeAt(meters).scrimColor)`; medalhas de capítulo usam cores ajustadas ao regime escuro/claro.
  - Campos órfãos `startStepMeters`, `minStepMeters` e `stepAtMeters` removidos de `TUNING.spawn` (nenhuma referência restante em `src/` ou `tests/`).
- **B2.8 — Versão, testes, verificação visual, release e publicação:**
  - `package.json` e `package-lock.json` em `0.12.2-dev`; `src/game/build-info.ts` em `BUILD_PHASE = 'W2'` / `BUILD_VERSION = '0.12.2-mvp1'` (label local `W2 · 0.12.2-mvp1 · dev`).
  - Testes unitários novos/atualizados: `tests/stamina.test.ts` (safeguard), `tests/clutch.test.ts`, `tests/style-bonus.test.ts`, `tests/music-scale.test.ts`, `tests/break-rule.test.ts`, `tests/pop-contrast.test.ts`.
  - `scripts/smoke.mjs` atualizado para cobrir o safeguard de emergência da estamina (ver abaixo).
  - Verificação visual 390×844 DPR 1 com `DebugOverlay` parado; release note criada.
  - **Commit/push em `main` não foram feitos por este subagente**: ficam para o orquestrador ao final do pacote (não há SHA inventado nesta nota).

## Arquivos novos/alterados principais

- **Novos:** `src/core/break-rule.ts`, `src/core/clutch.ts`, `src/core/music-scale.ts`, `src/core/pop-contrast.ts`, `src/core/style-bonus.ts`, `src/ui/best-line.ts`, `src/ui/clutch-zone.ts`, `src/ui/fever-fx.ts`, `src/ui/touch-mark.ts`.
- **Alterados:** `src/game/tuning.ts`, `src/game/palette.ts`, `src/game/build-info.ts`, `src/core/stamina.ts`, `src/fx/audio.ts`, `src/objects/obstacles/breakable.ts`, `src/objects/obstacles/types.ts`, `src/scenes/PlayScene.ts`.
- **Testes:** `tests/stamina.test.ts`, `tests/clutch.test.ts`, `tests/style-bonus.test.ts`, `tests/music-scale.test.ts`, `tests/break-rule.test.ts`, `tests/pop-contrast.test.ts`.
- **Versão/smoke:** `package.json`, `package-lock.json`, `scripts/smoke.mjs`.
- **Documentação:** `docs/release/w2-core-feel-e-risco-recompensa.md` (esta nota). (`docs/gdd-keepie-uppie.md` permanece congelado e inalterado.)

### Smoke E2E — safeguard de emergência

- No passo de estamina existente, os 4 cliques em `(270, 600)` continuam esgotando a barra (`600/1080 ≈ 0.556 < 0.70`) e o 5º clique em `(270, 600)` continua bloqueado (sem streak/vy).
- Ainda dentro de `recoverMs`, a bola é reposicionada em `(270, 820)` (`820/1080 ≈ 0.759 >= 0.70`, `cameraY = 0`) e um clique real é disparado via input do jogo: o teste asserta chute liberado (`vy < 0`), `exhausted` mantido (recuperação não resetada: `recoverElapsed`/`value` não regridem), streak contabilizado e popup `SAVE!` presente. Depois o teste aguarda a recarga normal e chama `stamina.reset()`/`streak.reset()` como antes.

## Itens `[TESTE]` calibráveis no celular

- Estamina: `stamina.emergencySaveRatio = 0.7` (limiar do safeguard de emergência; `0.70` = 70% da altura da tela para baixo).
- Clutch: `clutch.zoneRatio = 0.80`, `clutch.bonusCoins = 1`, `clutch.extraHitStopMs = 25`, `clutch.bandHeight = 140`, `clutch.pulseMaxAlpha = 0.34`.
- Estilo: `style.windowMs = 900`, `style.volleyCoins = 2`, `style.bankCoins = 1`.
- Música: `music.coinChainWindowMs = 1200`, `music.kickPitchStep = 0.02`, `music.kickPitchMax = 0.12`.
- Extras introduzidos: `touchMark.durationMs = 180`; `bestLine.dashLength = 16`, `bestLine.gapLength = 10`.

## Itens `[CONFIRMAR]` — sentir no celular

- **Safeguard `SAVE!`:** a sensação de liberar o chute no susto perto da morte sem resetar a recuperação; o som `save` abafado/distinto e o popup `SAVE!` estão legíveis e não atrapalham o toque seguinte?
- **Pulso `CLUTCH!`:** força/altura do gradiente coral/âmbar nos últimos 20% (alpha ~0,34 no limite) e o hit-stop extra de 25 ms — ajuda a leitura de perigo ou pesa demais?
- **Fever:** volume/brilho da aura dupla, rastro quente de 4 tons e vinheta lateral âmbar (`alpha` ~0,12–0,18) — está com energia de "ON FIRE!" sem poluir a leitura da bola/obstáculos?
- **Pitch pentatônico:** subida por moedas em sequência (`1200 ms`) e pitch dos chutes no streak (`+0.12` no ON FIRE) — soa recompensador ou cansativo?
- **Linha `BEST`:** posição/legibilidade da linha dourada tracejada e da tag `BEST <N> m` sobre o cenário claro/escuro, e o timing do `NEW BEST!`.
- **Popup em C5 `SPACE`:** contraste de `CLUTCH!`/`BRONZE!` e demais popups no céu escuro (ajuste automático de cor + stroke escuro) — confirma que nada some no fundo escuro.

## Gates (execução local em 18/12/2026)

- `npm run typecheck`: limpo (`tsc --noEmit`, exit 0).
- `npm test`: **327 testes em 22 arquivos**, todos verdes (Vitest 4.1.12, duração 2,19 s).
- `npm run build`: ok — 82 módulos; `dist/index.html` 1,47 kB (gzip 0,68 kB), CSS 1,89 kB (gzip 0,92 kB), JS 1.392,68 kB (gzip 387,89 kB). Aviso de chunk > 500 kB pré-existente.
- Smoke E2E (`npm run test:e2e` contra `npm run preview` em `http://localhost:4173/`): **PASS 14/14**, viewport 390×844 @2x, Chromium `/usr/bin/chromium`, URL `?debug=1&resetSave=1`, **0 erros de console/pageerror**. Passo de estamina: `4 chutes → 0/100 · streak 4 · cinza α 0,36 · 5º toque sem streak/vy · emergência y=820→chute vy -570 + SAVE! sem resetar recarga · recarga 1200ms`. Preview encerrado ao final (porta 4173 liberada).

## Verificação visual (390×844, DPR 1, preview local)

Método: Playwright/Chromium (`playwright-core`) com `?debug=1&resetSave=1`; `game.scene.stop('DebugOverlay')` confirmado inativo antes de cada captura (e após entrar em Play). Cena `Play` real com spawners/obstáculos/gols/morte congelados e `hint` ocultado; câmera congelada para props estáveis. `save.bestMeters = 120` semeado no registry antes do `create()` da cena para exercitar a linha `BEST`. Zero erros de console/pageerror nas capturas.

Screenshots em `/tmp/opencode/w2-visual/`:

- **a) `a-clutch-zone.png` — Zona `CLUTCH!`:** cena C1 `STREET` a 40 m, bola em queda (`vy = 300`, `screenYRatio = 972/1080 = 0.90`), `cameraY = 0`. Estado lido: `clutchZone.gfx` visível (`alpha ≈ 0,14`, depth 9.5). Na imagem, a faixa inferior sobe ~140 u como um gradiente quente coral/âmbar sobre o céu claro (mais perceptível perto da borda; comparação por pixels contra o mesmo cenário sem a faixa mostra R/G/B subindo ~+10 a +17 no terço inferior). A bola e o HUD continuam legíveis.
- **b) `b-fever-active.png` — Fever ativo:** C1 a 80 m, Fever ligado por `startFever()`, bola em movimento horizontal rápido. Estado lido: `feverActive = true`, `feverText = "FEVER x2 8s"`, aura externa visível (`alpha ≈ 0,36`, escala ~1,03), aura interna visível (`alpha ≈ 0,12`), vinheta lateral visível (`alpha ≈ 0,165`), 6 fantasmas de rastro visíveis com tons `fff4e0`, `f5c542`, `ff9a4d`, `ff5a4e` (cream/gold/amber/coral). Na imagem vê-se o halo laranja com contorno coral ao redor da bola, os círculos quentes do rastro atrás dela e as laterais tingidas de âmbar/coral; o rótulo `FEVER x2 8s` aparece no topo.
- **c) `c-touch-mark.png` — Marca de toque na bola:** C1 a 50 m, chute válido real via `handleTap` no ponto `(ball.x + 20, ball.y - 14)` (sobre o corpo da bola), capturado ~70 ms depois (`tweens.timeScale = 0.04` para congelar o fade de 180 ms na captura). Estado lido: `vy` após chute `≈ -489`, `touchMark.gfx` visível (`alpha ≈ 0,97`, escala ~0,71, depth 12). Na imagem, anel dourado com halo creme e núcleo no alto à direita da bola, exatamente onde o toque ocorreu; a seta de direção do chute aparece saindo da bola. Checagem programática de clamp: toque em `(+60, 0)` com `ball.r = 30` foi desenhado em `(300, 650)` (borda direita da bola).
- **d) `d-best-line.png` — Linha física `BEST 120 m`:** C1 a 102,5 m, câmera posicionada com a linha em `screenY = 350` e a bola em `screenY = 700`; `save.bestMeters = 120`. Estado lido: `bestLine.label.text = "BEST 120 m"`, label e graphics visíveis, linha em mundo `y = -2180`, label em `(38, -2204)`. Na imagem, linha horizontal dourada tracejada de parede a parede com sombra discreta e, à esquerda acima dela, placa azul-marinho com bandeirinha dourada e texto `BEST 120 m` nítido; o HUD mostra `BEST 120 m` e o label de build `W2 · 0.12.2-mvp1 · dev`.
- **e) `e-c5-space-popup.png` — C5 `SPACE` com popup de alto contraste:** 1720 m (`CHAPTER 5 · SPACE`, scrim `#0a1024`, capítulo escuro), bola em queda na zona `CLUTCH!` (`screenYRatio = 0.833`) e chute real via `handleTap` no centro. Estado lido: `runStats.clutchKicks = 1`, `coins = 1`, popup `CLUTCH!` presente com preenchimento `#ff867d`, stroke `#050a14` (5 px), alpha ~0,95, em `screenY ≈ 697`; `BRONZE!` e `PERFECT` também aparecem empilhados. Na imagem, o popup coral claro com contorno escuro destaca-se fortemente contra o céu azul-noite estrelado de C5 (nada some no fundo escuro); o banner de capítulo e o HUD claro continuam legíveis.

### Checagens programáticas

- `DebugOverlay`: parado com sucesso antes do Play e inativo durante todas as capturas (`game.scene.isActive('DebugOverlay') === false`).
- Nenhum erro de console/pageerror durante a verificação visual (0).
- `touchMark` clamp fora do raio visual: `(270+60, 650)` → `(300, 650)` com raio 30.
- Ajuste de src encontrado na verificação: `ClutchZoneView` e `FeverVignette` usavam `BlendMode.ADD`, que em C1–C3 estourava para branco/creme e escondia o tom quente; trocado para mistura normal (mínimo, sem alterar física nem API). Screenshots a/b rerodados depois do rebuild.

## Observações e riscos

- O label local do build mostra `W2 · 0.12.2-mvp1 · dev` (Vite usa `GITHUB_SHA` quando presente; no CI/Pages vira `W2 · 0.12.2-mvp1 · <sha curto>`). `package.json`, `package-lock.json`, `build-info.ts` e `scripts/package.mjs` estão coerentes (`0.12.2-dev` → `0.12.2-mvp1` no ZIP/manifest).
- `runStats` existe apenas em memória na `PlayScene` nesta onda (base para a Onda 3; Game Over inalterado).
- O `Fever` também altera a regra de quebra de obstáculos apenas para `normal`/`vault`; `reinforced` mantém `2400 u/s`.
- `docs/gdd-keepie-uppie.md` inalterado; sem tag/GitHub Release; commit/push em `main` pendente do orquestrador (o branch `experiment/controle-linha` não foi tocado).
