# Prompt de Handoff — Hotfix W8.1.1 (Barreira Coesa, Aimed Shot 100% Força, Goal Pós-Pontuação & Resumo de Moedas · OpenChamber)

Copie o bloco abaixo e cole em uma **sessão nova do OpenChamber** (papel `orchestrator`):

```text
Você é o **ORQUESTRADOR** (`orchestrator`) do hotfix **W8.1.1** do projeto **Keepie-Uppie**, no repositório `/mnt/SSD-Secundario/Nextcloud/5-GameProjects/5-keepie-uppie` (base: `main` em `fc8ffb3`, `W8.1 · 0.17.0-mvp1`).

## Divisão de papéis (agentes pré-definidos na plataforma)
- **`orchestrator` (você):** planeja lotes, delega, revisa diffs/resumos e garante entrega final. Não implemente código nem rode baterias de testes diretamente.
- **`explorer` / `verifier`:** leitura/mapeamento, execução de gates, empacotamento, git e **verificação visual (screenshots)**.
- **`coder`:** implementação de código, testes unitários e atualização do smoke E2E.
- **`debugger`:** reserva apenas para falhas difíceis ou regressões complexas.

## Onboarding mínimo (`explorer`)
Leia antes de planejar os lotes:
1. `AGENTS.md`
2. `src/core/sprites.ts`, `src/objects/obstacles/barrier.ts`, `tests/sprites.test.ts`
3. `src/core/aim.ts`, `src/ui/aim.ts`, `tests/aim.test.ts`
4. `src/objects/goal.ts` e testes de `goal` em `tests/`
5. `src/core/checkpoint-shop.ts`, `src/scenes/PitStopScene.ts` e `src/scenes/PlayScene.ts` (`openPitStop`, retorno do Pit-Stop, `die()`, `showDeath()`)

## Regras obrigatórias
- Todo texto in-game é **100% em inglês**; docs e release notes em **português**.
- **NÃO edite `docs/gdd-keepie-uppie.md`** (permanece congelado até aprovação final).
- **NÃO toque** no branch remoto `experiment/controle-linha` (`4cbe7bc`).
- Entidades em `src/objects/` **não** conhecem áudio/score/HUD.
- Números de gameplay em `src/game/tuning.ts`; lógica pura em `src/core/` com testes em `tests/`.
- **Sem tag nem GitHub Release** — apenas commit e `git push origin main` ao final com todos os gates verdes.

## Assets atualizados em `public/assets/sprites/`
- `barrier_player_a.png` e `barrier_player_b.png` foram recortados com **tight trim lateral** e padronizados em **`52×108` RGBA** (eliminando ~50% de margem transparente lateral que deixava a barreira "banguela").

## Escopo fechado: Hotfix `W8.1.1` (`0.17.1-dev` → label `W8.1.1 · 0.17.1-mvp1 · <sha>`)

### B1 — Barreira de jogadores coesa (ombro a ombro, sem alterar tamanho total da barreira)
- **`src/core/sprites.ts`:** atualizar dimensões nativas de `barrier_player_a` e `barrier_player_b` para `width: 52, height: 108`.
- **`src/objects/obstacles/barrier.ts`:** ajustar a escala visual dos sprites para que fiquem **ombro a ombro** dentro do passo `barrierUnitWidth = 38` **sem alterar `spec.width` nem `bounds`** (`152×32` para 4 jogadores):
  - Usar largura visual próxima de `~38 u` (o que, na proporção `52×108`, corresponde a `height ≈ 76–79 u` `[TESTE]`, ou `spriteSizeForWidth('barrier_player_a', 38)`), centralizado em `(player.x, player.y)` — mantendo a silhueta natural sem achatar e com os jogadores encostados lado a lado (zero barreira "banguela").
  - Preservar `bounds` fixo, flinch, ripple e fallback procedural.

### B2 — `Aimed Shot`: gesto estilingue preservado, mas SEMPRE em força máxima (`100%`)
- **Problema:** quando o jogador aciona `Aimed Shot` perto da borda inferior da tela, não há espaço suficiente abaixo da bola para puxar `220 u` e atingir força máxima — e não há motivo para querer um `Aimed Shot` fraco.
- **`src/core/aim.ts`:**
  - Manter o **gesto estilingue** (o dedo puxa para o lado oposto da direção de lançamento).
  - Qualquer arrasto além de `aimDeadZone` (`24 u`) — e também tap curto / timeout — dispara **sempre em força máxima**: `ratio = 1` e `speed = TUNING.powerup.aimMaxSpeed` (`3300 u/s`).
  - Manter a proteção `MIN_UP = 0.12` (nunca mirar para baixo).
- **`src/ui/aim.ts`:**
  - Remover a barra de força (já que a força é sempre máxima `100%`).
  - Desenhar a seta de direção em tamanho fixo/cheio (claro e legível, comunicando potência máxima) + anel de timer + botão `FIRE` + hint curto (`DRAG TO AIM · TAP FIRE`).
- Atualizar `tests/aim.test.ts` (e qualquer teste que esperava força variável no `resolveAim`).

### B3 — `Goal`: desligar colisão e esmaecer completamente após marcar o gol
- **Bug encontrado:** em `src/objects/goal.ts`, `contact(ball)` não verificava `if (isScored) return null`, fazendo os postes continuarem sólidos e quicando a bola mesmo depois do gol marcado!
- **`src/objects/goal.ts`:**
  - Em `contact(ball)`: retornar `null` imediatamente quando `isScored === true` (**nenhuma superfície do gol serve de contato após o gol**).
  - Em `celebrateScore()`: além de apagar `netRoot` e `mouthGlow`, **esmaecer o frame inteiro** (`frame`, `panel` e `narrowHalo`, se existir) suavemente para `alpha ~0.26–0.30` em `SCORE_FADE_MS` (`420 ms`), deixando visualmente imediato que o gol já foi concluído e virou apenas fundo.
  - Antes do gol (`isScored === false`), manter o comportamento atual (dois postes sólidos + travessão/vão aberto).
  - Adicionar teste unitário cobrindo que `contact()` retorna `null` após `tryScore()` marcar o gol (ou extrair/testar a regra pura).

### B4 — Resumo claro de moedas no `GAME OVER` (Ganhas / Gastas no Pit-Stop / Saldo Líquido / Banco)
- **Contexto:** a contabilização em `checkpoint-shop.ts` (`bankRunCoins` / `runCoinsToSettle`) está matematicamente correta, mas o `GAME OVER` exibia apenas `+this.coins coins` (bruto), confundindo quem gastou moedas nos Pit-Stops.
- **Lógica pura (`src/core/checkpoint-shop.ts` + `tests/checkpoint-shop.test.ts`):**
  - Adicionar helper puro `summarizeRunCoins(earned, spent, finalBank)` retornando `{ earned, spent, net: earned - spent, finalBank }` e formatação limpa em inglês para o `GAME OVER`.
- **`src/scenes/PitStopScene.ts` + `src/scenes/PlayScene.ts`:**
  - Rastrear `this.pitStopSpentCoins` acumulados em todas as compras de Pit-Stop durante a run (resetado em `create()`).
  - No `GAME OVER` (`showDeath()`):
    - **Quando `pitStopSpentCoins > 0`:** exibir claramente:
      - Linha principal: **`+<earned> EARNED · -<spent> SPENT`**
      - Sublinha (cor dourada/âmbar, ou neutra/coral se `net < 0`): **`NET +<net> · BANK <finalBank>`** *(ou `NET -<abs>` se negativo; se houve bônus de missão, manter visível sem sobrepor os cards de micro-stats!).*
    - **Quando `pitStopSpentCoins === 0`:** manter layout enxuto com transparência do banco: **`+<earned> COINS`** + sublinha discreta **`BANK <finalBank>`** (ou combinar com bônus de missão sem overlap).
  - Garantir zero sobreposição vertical em `540×1080` (`390×844` e `1280×720`) entre moedas, bônus de missão e os 3 cards de micro-stats (`MAX STREAK · PERFECTS · CLUTCH`).

### B5 — Versão, testes, verificação visual, release note e push
- Atualizar `package.json` / `package-lock.json` para `0.17.1-dev` e `src/game/build-info.ts` para `BUILD_PHASE = 'W8.1.1'`, `BUILD_VERSION = '0.17.1-mvp1'`.
- Atualizar `scripts/smoke.mjs` se algum texto/dimensão nativa de `barrier_player_a`/`b` (`52×108`) for validado no smoke.
- Rodar todos os gates (via `verifier`):
  - `npm run typecheck`
  - `npm test`
  - `npm run build`
  - `npm run package` (ZIP leve, caminhos relativos, zero `store/`)
  - `npm run test:e2e`
- **Verificação visual (via `verifier`, `DebugOverlay` parado)** em **`390×844`** e **`1280×720`**:
  - **Barreira de 4 jogadores** ombro a ombro (sem buracos, largura total preservada).
  - **`Aimed Shot`** aberto perto da borda inferior (seta de direção sem barra de força, `FIRE` legível).
  - **`Goal`** depois de pontuado (esmaecido em `alpha ~0.28`, rede apagada).
  - **`GAME OVER`** após compra no Pit-Stop (exibindo `EARNED / SPENT / NET / BANK` limpo, sem sobrepor os 3 cards de stats).
- Criar nota de release em `docs/release/w8.1.1-barreira-aimed-goal-e-moedas.md`.
- Fazer `git add` (incluindo os PNGs atualizados `public/assets/sprites/barrier_player_*.png`, `docs/prompts/onda-8.1.1-openchamber.md` e a release note), `git commit` (`fix(w8.1.1): barreira coesa, aimed shot 100%, goal pos-gol e resumo de moedas`) e **`git push origin main`**.

## Relatório final
Entregue um resumo curto em português com:
- Resultado de todos os gates + tamanho/SHA-256 do ZIP
- Confirmação visual (mobile + desktop) da barreira ombro a ombro, Aimed Shot sem barra de força, Goal esmaecido pós-gol e resumo financeiro do GAME OVER
- SHA do commit publicado em `main`
```
