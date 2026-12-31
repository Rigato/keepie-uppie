# W6 — Pássaros, Ímã Turbinado & Início Único (build 0.15.0-mvp1)

| | |
|---|---|
| **Build** | `0.15.0-mvp1` · `W6` |
| **Label esperado** | `W6 · 0.15.0-mvp1 · <sha>` (local sem `GITHUB_SHA`: `W6 · 0.15.0-mvp1 · dev`; sha curto entra no commit/build publicado) |
| **Pacote** | `package.json` / `package-lock.json` `0.15.0-dev` → ZIP `keepie-uppie-v0.15.0-mvp1.zip` via `scripts/package.mjs` |
| **Data** | 31/12/2026 |
| **Escopo** | Onda 6 (`docs/plano-evolucao-v3.md`, `docs/prompts/onda-6-openchamber.md`): B6.1 feedback de pássaros, B6.2 Magnet com latch, B6.3 início único em C1 |
| **Status** | **Todos os gates verdes**, verificação visual aprovada em mobile e desktop; commit/push em `main` a cargo deste verificador |

## Resumo das mudanças

- **B6.1 — Feedback completo ao atingir pássaros:**
  - Novo `SfxId` `'birdHit'` em `src/fx/audio.ts` (`SFX_LEVEL.birdHit = 0.55`): dois chirps rápidos (`1400→920 Hz` triangle + `900→1620 Hz` sine) somados a um burst filtrado de ruído (`bandpass 2600→4200 Hz`) simulando batida de penas; duração ~150 ms, tom cômico/assustado e nunca de dano. `PlayScene.applyObstacleContact` toca `birdHit` quando `obstacle.kind === 'bird'`, preservando `birdDeflect` e o desvio leve da bola.
  - `src/objects/obstacles/birds.ts`: o pássaro atingido entra em estado `hit` (não colide de novo) e faz **squash rápido + cambalhota de `360°`** (`HIT_SPIN_DEG`, `420 ms`), fuga em arco curto (`HIT_BACK_SPEED = 280`, `HIT_LIFT = -260`, `HIT_GRAVITY = 640`) com batida acelerada das asas (`HIT_FLAP_MS = 55`, `HIT_FLUTTER_MS = 70`), até sair de cena.
  - **Penas `Golden Hour Pelada`:** 4–6 elipses estilizadas no ponto de contato em `#C4654A` (terracota), `#FF9A4D` (âmbar) e `#FFF4E0` (creme), com contorno `#13233A` (`alpha 0.55`), giro, queda suave de `38 px` e fade-out em `500 ms` (`FEATHER_FADE_MS = 320`), limpas em `destroy()`. Funciona tanto com `sparrow.png` quanto com o fallback procedural.
  - **Isolamento mantido:** entidades em `src/objects/` continuam sem conhecer áudio/score/HUD — `react()` cuida apenas da reação visual e das penas.
- **B6.2 — Magnet forte e confiável (latch / fisgada):**
  - Lógica pura em `src/core/magnet.ts` com `effectiveMagnetSpeed(ballSpeed)` = `max(magnetPullSpeed, ballSpeed × magnetSpeedMultiplier)` e `nextMagnetState()` para transição de latch/captura; cobertura em `tests/magnet.test.ts`.
  - `src/objects/interactives/types.ts` e `src/objects/interactives/coin.ts`: a moeda expõe `attract()`, `setLatched()` e `isLatched()`; quando fisgada dentro do raio, continua perseguindo a bola mesmo que esta dispare além do raio, até entrar no raio de captura ou até o Magnet expirar (quando `clearMagnetLatches()` limpa o estado).
  - `PlayScene.updateMagnet()` usa `magnetLeadSeconds` e a velocidade efetiva; a aura (`magnetAura`, `PALETTE.magnet`) agora acompanha o raio ampliado de `210 u` com preenchimento sutil (`alpha ≈ 0.09` + pulso) e contorno de `3 px`, sem poluir o centro.
- **B6.3 — Remoção do seletor de capítulo inicial:**
  - `TitleScene`: removida a UI e os handlers de `START: C1 · C2 · C3`; título mantém `KEEPIE UPPPIE`, card `DAILY`, `TAP TO PLAY`, `CHAPTER …`, `BEST`, `COINS`, `RANK`, `SHOP` e o build label, com toque fora da loja/card iniciando a run normal.
  - `src/core/start-run.ts` (`resolveStartRun`) + `PlayScene`: toda run (normal ou Desafio Diário) começa sempre em **C1 STREET (`0 m`)**, ignorando `save.startChapter`; cobertura em `tests/start-run.test.ts`. `src/platform/storage.ts` preserva `startChapter` em saves antigos por compatibilidade, sem perder moedas, bolas, missões ou recordes.
- **B6.5 — Versão e testes:** `0.15.0-dev`, `BUILD_PHASE = 'W6'`, `BUILD_VERSION = '0.15.0-mvp1'`; novos `tests/magnet.test.ts`, `tests/audio-bird-hit.test.ts`, `tests/start-run.test.ts`; `scripts/smoke.mjs` segue válido sem seletor `START`.

## Calibração do Magnet (`[TESTE]`)

| Parâmetro | Valor W6 | Antes | Papel |
|---|---|---|---|
| `magnetRadius` | **210** `[TESTE]` | 144 | Raio de atração/aura e entrada do latch |
| `magnetPullSpeed` | **1400** `[TESTE]` | 620 | Velocidade base de puxão (u/s) |
| `magnetCaptureRadius` | **72** `[TESTE]` | 52 | Distância de captura garantida com ímã ativo |
| `magnetSpeedMultiplier` | **1.2** `[TESTE]` | — | Piso dinâmico: `max(1400, ballSpeed × 1.2)`, para chutes de 1800–3000+ u/s não deixarem a moeda para trás |

Todos os números de gameplay seguem centralizados em `src/game/tuning.ts`.

## Gates (execução local em 31/12/2026)

| Gate | Resultado | Detalhe |
|---|---|---|
| `npm run typecheck` | **exit 0** | `tsc --noEmit`, limpo |
| `npm test` | **exit 0** | **33 arquivos, 474 testes**, todos verdes (Vitest 4.1.12) |
| `npm run build` | **exit 0** | 95 módulos; aviso apenas do chunk do Phaser (`1.447,14 kB` / gzip `407,03 kB`), pré-existente |
| `npm run package` | **exit 0** | validação OK; 16 arquivos; conteúdo 2.412,9 KiB; ZIP **1.426.608 bytes (1393,2 KiB ≈ 1,36 MiB)**; maior path 30; SHA-256 `dcaf610d632b9fd92491324ab4306221f7e7c3165172d7a95f024d31aa96d5f4` |
| `npm run test:e2e` | **exit 0** | `scripts/smoke.mjs` contra `npm run preview -- --port 4173 --host 127.0.0.1`: **PASS 16/16**, 0 erros de console/pageerror, 0 respostas HTTP ≥ 400 / `requestfailed`; 7 PNGs de props sem 404 |

O preview foi subido em background para o E2E e a captura visual, e encerrado ao final.

## Pacote final

- **Arquivo:** `release/keepie-uppie-v0.15.0-mvp1.zip` — **1.426.608 bytes (1393,2 KiB)**, conteúdo não comprimido 2.470.772 bytes (2412,9 KiB), 16 arquivos, maior path 30 caracteres — bem abaixo da meta de 5 MB.
- **SHA-256:** `dcaf610d632b9fd92491324ab4306221f7e7c3165172d7a95f024d31aa96d5f4` (conferido por `sha256sum`).
- **`unzip -l`:** `index.html`, `assets/index-CyMyljTW.js`, `assets/index-DwwvBRVy.css`, 6 PNGs de bolas e **7 PNGs de props**: `crate`, `kite`, `satellite`, `skyline_left`, `skyline_right`, `sparrow`, `water_tank`. Todos os caminhos são relativos, sem `/` inicial nem `..`; `index.html` e CSS sem recursos externos.
- **Fora do ZIP:** nenhuma entrada `store/` nem `cover`; `release/` e `dist/` permanecem gitignored.

## Verificação visual (Playwright/Chromium no build servido)

Método: `scripts/smoke.mjs` / script temporário em `/tmp/opencode/w6-visual/` (não versionado) contra o build servido em `http://localhost:4173/`; `DebugOverlay` oculto nas capturas de gameplay; contato com pássaro e Magnet ativo forçados via `window.keepie.game.scene.getScene('Play')`, com `audio.play` instrumentado para confirmar `'birdHit'`. Screenshots salvos em `/tmp/opencode/w6-visual/`. **0 erros de console/pageerror/404** em todas as sessões. Label visível em todas as telas: `W6 · 0.15.0-mvp1 · dev`.

### Mobile — 390×844 @2x

| Screenshot | Achado |
|---|---|
| `title-mobile.png` | Título limpo e equilibrado: sem `START: C1 · C2 · C3`; `DAILY` / `MEGA CLUTCH` / `BEST —`, `TAP TO PLAY`, `CHAPTER 1 · STREET`, `BEST 0 m`, `COINS 0  RANK 1`, `SHOP` e label no topo alinhados, sem espaços estranhos nem sobreposição. Textos coletados da cena confirmam ausência de `START`. |
| `bird-hit-mobile.png` | Impacto em `sparrow`: pássaro visivelmente assustado em cambalhota/inclinação e desviado para fora da formação, com **4 penas Golden Hour** em terracota/âmbar/creme e contorno escuro logo atrás do ponto de contato; `birdHit` disparado no áudio, `birdAngle ≈ -41°` em curso de giro de `360°`. HUD e skyline intactos. |
| `magnet-mobile.png` | `MAGNET 15s` no HUD com barra de duração; aura roxa ampliada de raio `210 u` visível e sutil (preenchimento baixo, sem poluir a bola/centro); moedas `latched=true` convergindo para a bola, coleta funcionando. |

### Desktop — 1280×720 @1x

| Screenshot | Achado |
|---|---|
| `title-desktop.png` | Painel vertical central com laterais temáticas (`KEEPIE · UPPPIE`, `ONE INPUT`, `VERTICAL ARCADE`, `TAP THE BALL`); mesmo título limpo do mobile, sem seletor de capítulo, tudo alinhado e legível. |
| `play-desktop.png` | Gameplay com `MAGNET 15s`, aura de `210 u` centrada na bola e fileira de moedas sendo puxadas em direção ao centro; sem cortes, sobreposições ou regressão no skyline/HUD. |

Nenhum artefato de corte, halo excessivo ou desalinhamento encontrado. Todos os textos in-game permanecem **100% em inglês**.

## Observações

- `docs/gdd-keepie-uppie.md` **congelado** — não alterado nesta onda (regra do `AGENTS.md`).
- Branch `experiment/controle-linha` (`4cbe7bc`) **intacto** — não tocado, não mesclado, não apagado.
- **Sem tag e sem GitHub Release** antes de aprovação humana explícita.
- `save.startChapter` permanece no storage por compatibilidade com saves antigos, mas é **ignorado** pelo `PlayScene` / `resolveStartRun`: toda run começa em C1 (`0 m`).
- Modelo de verificação: apenas `hy4-flash`; nenhum `glm-5.3` nem modelo da Meta.

## Pendência de teste humano

- `[TESTE]` Recarga forçada no celular e no GitHub Pages (`https://rigato.github.io/keepie-uppie/`) para evitar cache da versão anterior; conferir o label (`W6 · 0.15.0-mvp1 · <sha>`).
- `[TESTE]` Validar no aparelho o som `birdHit`, a cambalhota/penas do pardal e a sensação do Magnet ao coletar moedas em chutes rápidos; calibrar `magnetRadius`, `magnetPullSpeed`, `magnetCaptureRadius` e `magnetSpeedMultiplier` em `src/game/tuning.ts` se necessário.
- `[CONFIRMAR]` Os valores `[TESTE]` do Magnet (`210 / 1400 / 72 / 1.2`) e a remoção definitiva do seletor de capítulo inicial atendem ao ajuste desejado?
