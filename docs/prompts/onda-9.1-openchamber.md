# Prompt de Handoff — Onda 9.1 (`W9.1` · Sessão Contínua OpenChamber)

> **Uso:** cole diretamente na sessão ativa do `orchestrator` no OpenChamber *(se for abrir sessão nova, cole primeiro `docs/prompts/pre-prompt-sessao-nova-openchamber.md` e depois o bloco abaixo)*.

```text
## Nova tarefa: Onda 9.1 (`W9.1` · `0.19.0-dev` → `W9.1 · 0.19.0-mvp1 · <sha>`)

**Base:** `main` em `809a007` (`W8.2`).
**Working tree atual:** já contém o GDD consolidado v2.0 (`docs/gdd-keepie-uppie.md`), atualizações em `docs/plano-evolucao-v3.md` e `docs/direcao-de-arte.md`, o catálogo standalone `docs/review-powerups-consumiveis.html`, este prompt e **8 PNGs otimizados para potência de 2 (POT)** com downscale premultiplied-alpha:
- `public/assets/sprites/coin.png` e `coin_special.png` (`96×96` → `64×64` POT)
- `public/assets/balls/*.png` (6 bolas: `192×192` → `128×128` POT)
**Preservar tudo e incluir no commit final da `W9.1`.**

### Escopo fechado (`B9.1.1–B9.1.4`)

1. **`B9.1.1` — Transição suave no Checkpoint (`Pit-Stop`):**
   - Em `PlayScene.ts` (`checkCheckpoint` / `openPitStop`): substituir o corte seco de `scene.pause()` no mesmo frame por uma sequência curta e fluida (`~550 ms`, valores em `TUNING.checkpoint`):
     - Ao cruzar o marco de `1000 m`, entrar em estado `checkpointTransition` (impedir morte/dano/novo input de chute, manter a bola desacelerando suavemente via `timeScale` progressivo até `~0.18` ou damping suave).
     - Exibir banner celebratório `CHECKPOINT <N>m · PIT STOP` com flash dourado sutil e SFX leve de marco.
     - Ao concluir os `~550 ms`, pausar `Play` e lançar `PitStop`.
   - Em `PitStopScene.ts` / `PitStopShop`: adicionar *fade-in* rápido do overlay (`~200 ms`, `alpha 0 → 1`) ao abrir.
   - Manter `openPitStop(milestone)` chamável diretamente (para não quebrar o `smoke.mjs`) e preservar integralmente a retomada segura `TAP TO RESUME` (`serveMode`).
   - Extrair helper puro (se aplicável, ex.: fator de desaceleração da transição) com teste unitário em `tests/`.

2. **`B9.1.2` — Anti-serrilhado nos sprites arredondados (PC e mobile):**
   - Em `src/game/config.ts`: habilitar `mipmapFilter: 'LINEAR_MIPMAP_LINEAR'` dentro de `render` (mantendo `antialias: true`, `roundPixels: false`), garantindo filtragem trilinear WebGL em todos os sprites POT (`coin`, `coin_special`, 6 bolas, `bumper`, 5 pickups, 7 ícones).
   - Em `src/core/sprites.ts`: atualizar as dimensões nativas de `coin` e `coin_special` de `96×96` para `64×64`.
   - Atualizar `tests/sprites.test.ts`, comentários em `src/ui/ball.ts` e validações de dimensão no `scripts/smoke.mjs` (se houver).

3. **`B9.1.3` — Barreira de jogadores mais junta + impulso sutil anti-loop:**
   - **Aproximação dos jogadores (`src/game/tuning.ts` + `src/objects/obstacles/barrier.ts`):**
     - Reduzir `TUNING.obstacle.barrierUnitWidth` de `38` para **`31`** `[TESTE]` (e `barrierWidth` para `124` = `4 × 31`), aproximando os corpos na barreira.
     - Manter o tamanho visual do sprite em `PLAYER_SPRITE_WIDTH = 38` (constante desacoplada do passo, ou `TUNING.obstacle.barrierSpriteWidth: 38` `[TESTE]`) — assim os jogadores **não diminuem**, apenas se aproximam até ficarem realmente ombro a ombro sem fresta. Hitbox continua acompanhando `spec.width` (`count × barrierUnitWidth`).
   - **Impulso com aleatoriedade sutil e anti-loop (`src/core/collision.ts` + `src/game/tuning.ts` + `src/scenes/PlayScene.ts`):**
     - Em `TUNING.obstacle`: adicionar `barrierLiftJitter: 0.07` (`±7%`), `barrierSideJitter: 0.12` (`±12%`) e `barrierAntiLoopWindowMs: 1800` `[TESTE]`.
     - Em `src/core/collision.ts`: estender `barrierBounce(vx, vy, side, jitter?)` aceitando variação opcional `jitter?: { lift?: number; side?: number }` (cada valor em `[-1, 1]`, default `0` — mantendo 100% determinístico quando omitido) que aplica `1 + lift * barrierLiftJitter` no `lift` e `1 + side * barrierSideJitter` na componente lateral (respeitando `barrierMaxSide`).
     - Incluir helper puro anti-loop (ex.: se a bola bater **2+ vezes seguidas** na mesma barreira dentro de `barrierAntiLoopWindowMs`, direcionar a saída lateral para o lado do centro do campo `x < width / 2 ? 1 : -1` com leve boost vertical `+12%` para romper imediatamente o loop parede ↔ barreira).
     - Conectar na `PlayScene.ts` passando jitter sutil a cada contato e rastreando a última barreira atingida + timestamp. Cobrir em `tests/collision.test.ts`.

4. **`B9.1.4` — Versão, gates, verificação visual e push:**
   - `package.json` / `package-lock.json` → `0.19.0-dev`; `src/game/build-info.ts` → `W9.1` / `0.19.0-mvp1`.
   - Gates verdes: `typecheck`, `test`, `build`, `package`, `test:e2e`.
   - Verificação visual (`390×844` e `1280×720`, `DebugOverlay` parado):
     - Moedas (`coin`/`coin_special`) e bola PNG sem serrilhado perceptível no desktop `1280×720`.
     - Barreira de jogadores com corpos encostados ombro a ombro (sem buraco).
     - Transição suave do checkpoint + overlay do Pit-Stop com fade-in limpo.
   - Nota em `docs/release/w9.1-polimentos-checkpoint-antialias-e-barreira.md`.
   - `git add` (incluindo GDD v2.0, docs atualizados, HTML standalone, 8 PNGs POT e código), commit `feat(w9.1): transicao suave checkpoint, mipmap POT anti-serrilhado e ajuste da barreira` e **`git push origin main`**.

**Retorno:** resumo curto (gates, ZIP/SHA-256, confirmação visual PC/mobile e SHA em `main`).
```
