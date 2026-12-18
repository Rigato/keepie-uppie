# W3 — Missões rotativas, redesign Game Over e checkpoint (build 0.12.3-mvp1)

| | |
|---|---|
| **Build** | `0.12.3-mvp1` · `W3` |
| **Label esperado** | `W3 · 0.12.3-mvp1 · <sha>` (local sem `GITHUB_SHA`: `… · dev`) |
| **Pacote** | `package.json` `0.12.3-dev` → ZIP `keepie-uppie-v0.12.3-mvp1.zip` via `scripts/package.mjs` |
| **Data** | 18/12/2026 |
| **Onda** | Onda 3 de `docs/plano-evolucao-v2.md` (blocos B3.0–B3.4) |
| **Status** | Implementada, gates verdes; committing/push em `main` pelo subagente de fechamento |

## Resumo por bloco

- **B3.0 — Fade da linha/placa física `BEST` sob o scrim superior:**
  - `src/ui/best-line.ts`: a placa/label dourada `BEST <N> m` esmaece com `smoothstep` conforme o `screenY` da linha sobe para dentro do scrim superior — limiar `bestLine.tagFadeScreenY = 145 u`, faixa `bestLine.tagFadeRange = 45 u` (`[TESTE]` em `TUNING.bestLine`). Alpha 1 abaixo de 100 u, 0 em 145 u, interpolação suave no meio.
  - A linha tracejada em si permanece no mundo (acompanha o zoom); só a placa some para não atropelar o HUD.
- **B3.1 — Missões rotativas persistentes (`src/core/missions.ts`, novo módulo puro):**
  - Pool de **15 missões em inglês** (`MISSION_POOL`) com modos `run` (progresso só da run atual) e `total` (acumulado entre runs), métricas `meters`/`perfects`/`maxStreak`/`clutchKicks`/`volleys`/`bankShots`/`shatters`/`goals`/`coins`, alvos e recompensas em moedas. XP de rank = recompensa em moedas.
  - PRNG determinístico (mulberry32, sem `Math.random`): `createMissionsSave(seed)` e `sanitizeMissionsSave(raw)` garantem **3 slots rotativos sem duplicatas**; `nextSeed` persistido. Save aditivo `missions` em `src/platform/storage.ts`: `{ active, completedCount, rankXp, nextSeed }` (saves `0.12.2` sem o campo são migrados com campos zerados/padronizados — `active` sorteado, `rankXp` 0).
  - `evaluateMissions`/`newlyCompletedMissions`/`resolveMissions` puros: conclusão ao vivo dispara popup `MISSION CLEAR!` com contraste (`src/core/pop-contrast.ts` estendido) + SFX dedicado, pagamento de moedas via `addCoins(reward, false)` (sem multiplicador de Fever) e XP creditado no fim da run (`coinsDue`/`xpDue` evitam pagamento duplo). Missões concluídas são substituídas por novas do pool sem repetir as restantes.
  - `RANK` no título = `1 + floor(rankXp / TUNING.missions.xpPerRank)` (`rankForXp`/`rankProgressForXp`), `xpPerRank = 100` (`[TESTE]`, configurável). `completedCount` persistido.
- **B3.2 — Novo `GAME OVER` Golden Hour Pelada:**
  - Tela opaca (dim forte) por cima do HUD, com título `GAME OVER` e recorde, altitude atingida + delta, moedas da run + bônus de missão, micro-stats `MAX STREAK` / `PERFECTS` / `CLUTCH`, barra `NEXT GOAL` e mini-lista das 3 missões (check ✓ / `X-Y` / `+coins`).
  - Botões `PLAY AGAIN` e `SHOP` (com badge `!` quando `totalCoins >= 60`), atalhos `SPACE`/`ENTER` e clique central para jogar de novo.
- **B3.3 — Checkpoint de capítulo no título:**
  - `src/core/chapters.ts`: `unlockedStartChapters(chaptersSave)` — C1 sempre; C2 liberado com medalha válida em C1; C3 com medalha válida em C2.
  - `src/platform/storage.ts` persiste `startChapter` (sanitizado). Seletor `START: C1 · C2 · C3` no título (`TitleScene`) com as opções liberadas.
  - `PlayScene` inicia em C2 (250 m)/C3 (500 m) com paleta, scrim e dificuldade alinhados ao capítulo — **sem medalhas grátis e sem `CHAPTER COMPLETE`** ao iniciar acima do limite.
- **B3.4 — Versão, testes, verificação visual, release e publicação:**
  - `package.json` e `package-lock.json` em `0.12.3-dev`; `src/game/build-info.ts` em `BUILD_PHASE = 'W3'` / `BUILD_VERSION = '0.12.3-mvp1'` (label local `W3 · 0.12.3-mvp1 · dev`).
  - Novos `src/core/missions.ts`, `tests/missions.test.ts`, `tests/chapters.test.ts`; `tests/storage.test.ts` estendido para missões/`startChapter`. `scripts/smoke.mjs` atualizado (smoke 15/15).
  - Verificação visual 390×844 com `DebugOverlay` parado; release note criada.
  - Commit/push em `main` feitos por este subagente de fechamento (SHA reportado no resumo da sessão).

## Arquivos novos/alterados principais

- **Novos:** `src/core/missions.ts`, `tests/missions.test.ts`, `tests/chapters.test.ts`, `docs/release/w3-missoes-gameover-e-checkpoint.md` (esta nota), `docs/prompts/onda-3-openchamber.md`.
- **Alterados (código/config):** `src/game/tuning.ts`, `src/game/build-info.ts`, `src/core/chapters.ts`, `src/core/pop-contrast.ts`, `src/platform/storage.ts`, `src/ui/best-line.ts`, `src/scenes/PlayScene.ts`, `src/scenes/TitleScene.ts`, `package.json`, `package-lock.json`, `scripts/smoke.mjs`.
- **Testes:** `tests/missions.test.ts` (novo), `tests/chapters.test.ts` (novo), `tests/storage.test.ts` (missões/`startChapter`).
- **Documentação de coordenação (não reverta):** `AGENTS.md`, `GEMINI.md`, `docs/plano-evolucao-v2.md`, `docs/prompts/onda-3-openchamber.md`.
- **`docs/gdd-keepie-uppie.md` inalterado** (congelado). Branch `experiment/controle-linha` não tocado.

## Gates (execução local em 18/12/2026)

- `npm run typecheck`: limpo (`tsc --noEmit`, exit 0).
- `npm test`: **374 testes em 24 arquivos**, todos verdes.
- `npm run build`: ok — aviso apenas do chunk do Phaser (~1,41 MB) pré-existente.
- `npm run test:e2e` (`scripts/smoke.mjs` contra `npm run preview`): **PASS 15/15**, **0 erros de console/pageerror**.

## Verificação visual (390×844, DPR 1, preview local)

Método: Playwright/Chromium com viewport 390×844 e `DebugOverlay` parado (`game.scene.stop('DebugOverlay')` confirmado inativo antes de cada captura e após entrar em Play). Screenshots em `/tmp/opencode/w3-visual/` (**não versionados**):

- **`01-title.png` — Título:** `RANK` visível e seletor `START: C1 · C2 · C3` com as opções liberadas.
- **`02-play-c2-roofs.png` — Play em C2:** `ROOFS` a 250 m, paleta quente, sem medalha grátis.
- **`03a-bestline-fade.png` / `03b-bestline-hidden.png` — Linha `BEST` física:** alpha `≈ 0,741` em `screenY = 130` e `0` em `screenY = 75`; fade sob o scrim sem atropelar o HUD.
- **`04-gameover-new-best.png` — GAME OVER novo:** recorde, bônus de missão, micro-stats e badge `!` no `SHOP` presentes.
- **`04b-gameover-normal.png` — GAME OVER normal:** sem badge de loja.
- **`05-shop.png` / `05-back-title.png`:** navegação `SHOP` / `BACK` / `PLAY AGAIN` / `ENTER` conferida.

### Checagens programáticas

- `DebugOverlay` inativo em todas as capturas; 0 erros de console/pageerror.
- Fade da placa `BEST` medido por alpha em screenY 130 (≈0,741) e 75 (0).

## Itens `[TESTE]` / `[CONFIRMAR]` para o usuário (GitHub Pages / celular)

### `[CONFIRMAR]` — decisões de design pendentes

- **Missões de altitude em checkpoint:** ao iniciar em C2/C3, `reach_200m`/`reach_400m` podem concluir **imediatamente** porque a métrica usa **metros absolutos**. Avaliar se deve considerar apenas os metros da run ou manter o absoluto (`[CONFIRMAR]`).
- **Missão "Score 1 Goal":** modelada como `total` (o texto não diz "in one run"); confirmar se deve acumular entre runs (`[CONFIRMAR]`).
- **XP e RANK:** XP por missão = reward em moedas; `RANK = 1 + floor(rankXp/100)` com `xpPerRank` configurável em `TUNING.missions` (`[CONFIRMAR]`/`[TESTE]`).

### `[TESTE]` — verificar no jogo

- Moedas de missão pagas ao vivo via `addCoins(reward, false)` (**sem** multiplicador de Fever) e contabilizadas nas moedas da run/`chapterStats.coins`; XP creditado no fim da run.
- Em checkpoint, `bestMeters` global continua contando normalmente; a linha `BEST` só aparece se o best prévio for maior que o offset do checkpoint; `NEW BEST!` **não** dispara só por iniciar acima do recorde antigo.
- Layout/contraste do novo `GAME OVER` e do seletor `START` em telas reais (incluindo o badge `!` do `SHOP` com `totalCoins >= 60`).
- Observação visual menor: posição artificial da linha `BEST` sob a barra de stamina (não ocorre no fluxo real, mas monitorar recordes nessa faixa).

**Lembrete:** recarregar forçado no celular para pegar a nova versão no GitHub Pages.

## Observações e riscos

- O label local do build mostra `W3 · 0.12.3-mvp1 · dev` (Vite usa `GITHUB_SHA` quando presente; no CI/Pages vira `W3 · 0.12.3-mvp1 · <sha curto>`). `package.json`, `package-lock.json`, `build-info.ts` e `scripts/package.mjs` coerentes (`0.12.3-dev` → `0.12.3-mvp1` no ZIP/manifest).
- Save de missões é **aditivo**: saves antigos (`0.12.2`) recebem `missions` com 3 missões sorteadas e `startChapter` opcional sem perder progresso existente.
- Checkpoint em C2/C3 não concede medalhas nem dispara `CHAPTER COMPLETE`; a dificuldade/paleta acompanham o capítulo de entrada.
- `docs/gdd-keepie-uppie.md` inalterado; sem tag/GitHub Release; branch `experiment/controle-linha` não tocado.
