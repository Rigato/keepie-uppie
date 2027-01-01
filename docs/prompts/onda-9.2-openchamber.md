# Prompt de Handoff — Onda 9.2 (`W9.2` · Sessão Contínua OpenChamber)

> **Uso:** cole diretamente na sessão ativa do `orchestrator` no OpenChamber *(para sessão nova, cole primeiro `docs/prompts/pre-prompt-sessao-nova-openchamber.md` e depois o bloco abaixo)*.

```text
## Nova tarefa: Onda 9.2 (`W9.2` · `0.20.0-dev` → `W9.2 · 0.20.0-mvp1 · <sha>`)

**Base:** `main` em `52aaaac` (`W9.1`).
**Working tree atual:** já contém **4 novos medalhões hexagonais PNG `128×128` POT** aprovados em `public/assets/sprites/` (~85 KB total):
- `pickup_coin_trail.png` (`128×128`)
- `pickup_wrecking_ball.png` (`128×128`)
- `pickup_adrenaline.png` (`128×128`)
- `pickup_giant_ball.png` (`128×128`)
Além das atualizações em `docs/direcao-de-arte.md`, `docs/prompts/pre-prompt-sessao-nova-openchamber.md` e este prompt. **Preservar tudo e incluir no commit final da `W9.2`.**

### Escopo fechado (`B9.2.1–B9.2.6`)

1. **`B9.2.1` — Reajuste do consumível `COIN DOUBLER` (`src/core/consumables.ts`):**
   - Alterar `CONSUMABLES.coin_doubler.price` de `110` para **`200`** moedas (preço base; continua aplicando a tabela de inflação do Pit-Stop normalmente).
   - Atualizar testes unitários de consumíveis/loja/pit-stop que referenciem o preço antigo.

2. **`B9.2.2` — Catálogo de sprites e registro dos 4 novos pickups:**
   - **`src/core/sprites.ts`:** registrar `pickup_coin_trail`, `pickup_wrecking_ball`, `pickup_adrenaline` e `pickup_giant_ball` (`128×128` cada; total **18 sprites** em `public/assets/sprites/`).
   - **`src/objects/interactives/types.ts`, `src/objects/interactives/pickup.ts`, `src/game/palette.ts`:** adicionar os 4 novos kinds (`pickupCoinTrail`, `pickupWreckingBall`, `pickupAdrenaline`, `pickupGiantBall`) e IDs (`'coinTrail'`, `'wreckingBall'`, `'adrenaline'`, `'giantBall'`), cores temáticas próprias em `PALETTE`, mapeamento para os novos medalhões PNG (com fallback procedural hexagonal).
   - **`src/core/interactive-spawner.ts` + `src/game/tuning.ts`:** incluir os 4 novos pickups no vetor de pesos dos não-moedas (total 10 entradas: `spring` + 9 pickups), mantendo os pesos equilibrados e somando `50` (ex.: `[10, 8, 6, 5, 5, 4, 4, 3, 3, 2]` `[TESTE]` para `[spring, magnet, aimed, bounceFloor, sweet, feather, coinTrail, wreckingBall, adrenaline, giantBall]`). Atualizar `tests/interactive-spawner.test.ts` e `tests/sprites.test.ts`.

3. **`B9.2.3` — Lógica pura dos 4 novos powerups (`src/core/` + `src/game/tuning.ts`):**
   Criar/estender módulos puros (sem Phaser/DOM) com testes unitários em `tests/`:
   - **`COIN TRAIL` (`coinTrailDurationMs: 4000`, `coinTrailIntervalMs: 140`, `coinTrailAheadOffset: 110`, `coinTrailSpecialChance: 0.12` `[TESTE]`):**
     - Enquanto ativo, a cada `~140 ms` (quando a bola estiver em movimento), spawna uma moeda extra à frente/ao longo da trajetória da bola (clampada dentro das paredes do campo, evitando fora de tela), com pequena chance de ser moeda especial (`coin_special`).
   - **`WRECKING BALL` (`wreckingBallDurationMs: 7000` `[TESTE]`):**
     - Enquanto ativo, a bola **estilhaça qualquer breakable** (`wood`, `metal` reforçado e `vault`) em **qualquer velocidade** (estender `src/core/break-rule.ts`), e **atravessa barreiras e pássaros sem ser desviada nem perder velocidade** (disparando ainda o feedback visual/sonoro de impacto/penas/flinch no obstáculo!).
   - **`ADRENALINE` (`adrenalineDurationMs: 9000`, `adrenalineStreakStep: 2` `[TESTE]`):**
     - Enquanto ativo, a estamina **não drena** (mantém/enche em `100` e limpa exaustão) e cada chute válido soma **`+2` no streak** em vez de `+1` (acelerando o caminho até `ON FIRE!`).
   - **`GIANT BALL` (`giantBallDurationMs: 8000`, `giantBallScale: 1.35` `[TESTE]`):**
     - Enquanto ativo, aumenta o raio efetivo e visual da bola em **`1.35×`** (facilitando coleta de moedas, pickups, gols e toque na bola), com transição suave de escala (`tween` ao entrar e ao sair) e mantendo o clamp dentro das paredes laterais.

4. **`B9.2.4` — Integração na `PlayScene.ts` e `PowerupHud`:**
   - Coletar cada novo pickup ativa seu timer (pausável corretamente em `Pause` e `Pit-Stop`, renovando se pego novamente sem encurtar), dispara popup legível (`COIN TRAIL!`, `WRECKING BALL!`, `ADRENALINE!`, `GIANT BALL!`), SFX e feedback visual claro na bola (aura dourada/faíscas no `COIN TRAIL`, aura incandescente vermelha-laranja no `WRECKING BALL`, brilho elétrico verde no `ADRENALINE`, bola ampliada `1.35×` no `GIANT BALL`).
   - Adicionar os 4 chips no `PowerupHud` (garantindo layout limpo caso 2+ buffs estejam ativos ao mesmo tempo — prepara o terreno para os combos da `W9.3`).
   - Expor estado dos novos buffs no snapshot de debug/smoke se aplicável para validação no `smoke.mjs`.

5. **`B9.2.5` — Testes unitários e `scripts/smoke.mjs`:**
   - Testes unitários cobrindo: preço `200` do `COIN DOUBLER`, 18 sprites no catálogo, pesos/spawn dos 9 pickups, regra de quebra do `WRECKING BALL`, `+2` streak + estamina infinita do `ADRENALINE`, escala `1.35×` do `GIANT BALL`, e cálculo de posição/spawn do `COIN TRAIL`.
   - Atualizar `scripts/smoke.mjs` para validar os **18 sprites** sem 404 (incluindo os 4 novos `128×128`) e o preço `200` do `COIN DOUBLER`.

6. **`B9.2.6` — Versão, gates, verificação visual e push:**
   - `package.json` / `package-lock.json` → `0.20.0-dev`; `src/game/build-info.ts` → `W9.2` / `0.20.0-mvp1`.
   - Gates verdes: `typecheck`, `test`, `build`, `package`, `test:e2e`.
   - Verificação visual (`390×844` e `1280×720`, `DebugOverlay` parado):
     - Os 4 novos medalhões renderizados no mundo (sem corte/distorção, coerentes com os 5 antigos);
     - `COIN DOUBLER` exibindo preço `200` na loja;
     - Visual ativo dos novos buffs (bola gigante `1.35×`, trilha de moedas spawnando, chips no HUD).
   - Nota em `docs/release/w9.2-novos-powerups-e-reajuste-doubler.md` e atualização do `README.md`.
   - `git add` (incluindo os 4 novos PNGs, docs atualizados e código), commit `feat(w9.2): 4 novos powerups (coin trail, wrecking ball, adrenaline, giant ball) e coin doubler 200` e **`git push origin main`**.

**Retorno:** resumo curto (gates, ZIP/SHA-256, confirmação visual PC/mobile e SHA em `main`).
```
