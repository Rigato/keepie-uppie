# Plano de Evolução v3 — Keepie-Uppie

| | |
|---|---|
| **Status** | Em andamento — `W6`, `W7`, `W8.1`, `W8.1.1`, `W8.2`, `W9.1` e `W9.2` concluídas; GDD consolidado (`v2.0`); próxima entrega: **`W9.3`** (`0.21.0-mvp1`) |
| **Data** | 01/01/2027 (criado em 31/12/2026) |
| **Base atual** | `0.20.0-mvp1` (`W9.2`, commit `f9d21e1` em `main`, GitHub Pages publicado) |
| **Fluxo duplo** | **Antigravity (Gemini):** Planejador Master & Diretor/Criador de Arte · **OpenChamber (sobre OpenCode):** Orquestrador + subagentes pré-definidos (`orchestrator`, `explorer`, `coder`, `debugger`, `verifier`) |
| **Idioma** | Documentos/prompts: **português** · Texto in-game: **100% inglês** |
| **GDD** | `docs/gdd-keepie-uppie.md` permanece **congelado** até as novas ondas serem testadas e confirmadas pelo usuário |

> **Nota sobre agentes do OpenChamber:** os modelos de cada papel já estão configurados diretamente na plataforma. Os prompts da v3 passam a referenciar apenas os papéis (`orchestrator`, `explorer`, `coder`, `debugger`, `verifier`), sem fixar nomes de modelos.

---

## 1. Diagnóstico Técnico dos Pontos Levantados

Análise feita diretamente sobre o código da `W5.1` (`9e52b3d`):

1. **Feedback nos pássaros (`src/objects/obstacles/birds.ts` + `src/fx/audio.ts`):**
   - Hoje `birds.ts` faz apenas um tremor tímido de `±7°` e `alpha: 0.55` por `55 ms`, quase imperceptível em velocidade de jogo, e não há SFX próprio para o contato com pássaros.
   - **Solução:** novo SFX `birdHit` (pio/gorjeio assustado + leve ruído de penas, tom cômico/cartoon respeitando o pilar "perturbar, nunca matar") + animação evidente no pássaro atingido (squash + cambalhota/desvio assustado saindo da formação) + burst de 4–6 penas `Golden Hour` flutuando.

2. **Ímã (`MAGNET`) fraco (`src/game/tuning.ts` + `src/scenes/PlayScene.ts`):**
   - Causa raiz encontrada no código: a bola sobe a `1800–3000+ u/s`, enquanto `magnetRadius` é só `144 u`, `magnetPullSpeed` é `620 u/s` e `magnetCaptureRadius` é `52 u`. Além disso, `PlayScene.ts` só chama `attract()` enquanto a moeda está dentro dos `144 u` — em um chute forte a bola atravessa esse raio em `~0,12 s`, a moeda anda `~74 u` e é abandonada para trás.
   - **Solução:** aumentar `magnetRadius` (`144 → 210 u`), `magnetPullSpeed` (`620 → 1400 u/s` + piso dinâmico acima da velocidade da bola, ex. `max(pullSpeed, ballSpeed * 1.15)`), `magnetCaptureRadius` (`52 → 72 u`) e adicionar **latch (fisgada)**: qualquer moeda que entrar no raio do ímã ativo fica "fisgada" e acelera até ser coletada, nunca sendo deixada para trás.

3. **Remoção da seleção de Start Checkpoint (`src/scenes/TitleScene.ts` + `src/scenes/PlayScene.ts`):**
   - Remover o seletor `START: C1 · C2 · C3` do título; toda run começa obrigatoriamente em **`C1 STREET` (`0 m`)**.
   - Manter sanitização retrocompatível no `SaveV1` (ignorar `startChapter` antigo sem quebrar saves existentes).

4. **Checkpoints de Cenário com Loja Mid-Run (`PIT STOP`) + Espaçamento + Inflação:**
   - Ao completar cada cenário (`C1 → C2 → C3 → C4 → C5`), o jogo pausa com segurança e abre a loja de **Pit-Stop** para comprar/reabastecer consumíveis (principalmente `SAFETY NET` e os novos itens) usando as moedas disponíveis.
   - **Espaçamento maior dos cenários** para dar peso real a cada etapa antes do Pit-Stop (e ajustar `SKYLINE_SCROLL_RATE`, metas de medalha e missões de altitude para acompanhar a nova escala).
   - **Inflação progressiva por checkpoint** dentro da run (preço base na loja pré-run; multiplicador crescente a cada checkpoint atingido na run).
   - **Retomada segura:** ao sair da loja, breve contagem/queda suave (`serveGravityScale`) para o jogador nunca morrer de surpresa.
   - *Alternativa anotada para teste futuro `[A DEFINIR]` (sugestão de colega):* "Second Chance / Emergency Save" na hora da morte pagando moedas da run ou do banco — registrada para comparação posterior, sem implementar agora.

5. **Expansão dos Consumíveis da Loja (`src/core/consumables.ts`):**
   - Hoje existem apenas 4 itens (`SAFETY NET`, `MAGNET`, `POWER KICK`, `STREAK SAVER`). Com a loja aparecendo várias vezes durante a run, expandir para **6–8 consumíveis** cria decisões táticas ricas entre segurança, economia e combo.

6. **Auditoria de Artes Vetoriais (`Phaser.Graphics`) → PNG `Golden Hour Pelada`:**
   - Já são PNG: **6 bolas** (`public/assets/balls/`) e **7 props** (`sparrow`, `kite`, `satellite`, `skyline_left`, `skyline_right`, `water_tank` sem uso, `crate` incompatível com proporção 5:1).
   - Ainda são vetoriais (`Graphics`) e devem virar **PNG `Golden Hour Pelada`** (com fallback procedural):
     - **Prioridade Alta (visibilidade constante):**
       1. **Ícones dos consumíveis** (`src/ui/consumable-icons.ts`) — 4 atuais + novos da v3 (`128×128` RGBA).
       2. **Moedas** (`src/objects/interactives/coin.ts`) — moeda comum + moeda especial estrela (`96×96` RGBA).
       3. **Pickups de powerup no mundo** (`src/objects/interactives/pickup.ts`) — `magnet`, `aimed`, `shield`, `sweet`, `feather` (`128×128` RGBA).
     - **Prioridade Média-Alta (obstáculos icônicos):**
       4. **Barreira de jogadores** (`src/objects/obstacles/barrier.ts`) — 2 variações modulares de jogador de falta replicadas em 2/3/4/5 corpos (hitbox exata preservada).
       5. **Breakables na proporção correta ~5:1** (`src/objects/obstacles/breakable.ts`) — `normal` (madeira/caixote largo), `reinforced` (viga metálica/concreto), `vault` (baú/piñata dourada), aposentando `crate.png`.
       6. **Bumper** (`src/objects/obstacles/bumper.ts`) — almofada/pneu elástico estilizado (`128×128` RGBA).
       7. **Spring** (`src/objects/interactives/spring.ts`) — mola/trampolim estilizado (`140×48` RGBA).
     - **Manter procedural (melhor resultado dinâmico):** partículas, penas, estilhaços, rastros, auras, linha de morte, `CLUTCH!`, nuvens pré-renderizadas, `goal` (2 larguras variáveis — pode receber refino visual), `ramp`/`rampDouble`, `wind`, `well` e `shutter`.

---

## 2. Visão Geral das Ondas da v3

| Onda | Versão | Tema | Status |
|---|---|---|---|
| **Onda 6 (`W6`)** | `0.15.0-mvp1` | **Game Feel, Pássaros, Ímã Turbinado & Início Único** | **Concluída** (`57b80e2`) |
| **Onda 7 (`W7`)** | `0.16.0-mvp1` | **Checkpoints (Pit-Stop `1000 m`), Novo Espaçamento, 3 Novos Consumíveis & Ícones PNG** | **Concluída** (`4c37a7d`) |
| **Onda 8.1 (`W8.1`)** | `0.17.0-mvp1` | **Sprites `Golden Hour Pelada` — Leva 1** (moedas, barreira, bumper, spring) | **Concluída** (`fc8ffb3`) |
| **Hotfix `W8.1.1`** | `0.17.1-mvp1` | **Barreira ombro a ombro (`52×108`), `Aimed Shot` 100%, `Goal` pós-gol e resumo financeiro no `GAME OVER`** | **Concluída** (`28f4f2e`) |
| **Onda 8.2 (`W8.2`)** | `0.18.0-mvp1` | **Sprites `Golden Hour Pelada` — Leva 2** (`breakable_*` 5:1 + medalhões dos pickups + `BOUNCE FLOOR` + limpeza de docs/props + fix flake `smoke.mjs`) | **Concluída** (`809a007`) |
| **Onda 9.1 (`W9.1`)** | `0.19.0-mvp1` | **Consolidação GDD v2.0, Transição Suave Checkpoint, Mipmap POT Anti-Serrilhado & Ajuste Barreira** | **Concluída** (`52aaaac`) |
| **Onda 9.2 (`W9.2`)** | `0.20.0-mvp1` | **4 Novos Powerups (`COIN TRAIL`, `WRECKING BALL`, `ADRENALINE`, `GIANT BALL`) + 4 Medalhões PNG + `COIN DOUBLER` a `200`** | **Concluída** (`f9d21e1`) |
| **Onda 9.3 (`W9.3`)** | `0.21.0-mvp1` | **Sistema de Combos (8 pares, incl. `GUIDED MISSILE`), Redesign `TitleScene`, `DAILY ×2 COINS` & Overlay `GUIDE` (4 abas)** | **Próxima** |
| **Onda 10 (`W10`)** | `0.22.0-mvp1` | **Trilha de Portais** (`itch.io`, `GameFlare`, `PlatformService` + Playgama Bridge local + CrazyGames Data Module) | Pendente |

---

## 3. Especificação por Onda

### Onda 6 (`W6`) — Game Feel, Pássaros, Ímã Turbinado & Início Único
**Versão alvo:** `0.15.0-dev` (`0.15.0-mvp1`, label `W6 · 0.15.0-mvp1 · <sha>`).
**Sem assets PNG novos** — entrega rápida para validar já no celular e desktop.

- **B6.1 — Feedback completo ao atingir pássaros:**
  - `src/fx/audio.ts`: novo `SfxId` `'birdHit'` (pio/gorjeio curto + leve ruído de penas, `< 220 ms`).
  - `src/objects/obstacles/birds.ts`: ao ser atingido, o pássaro específico entra em estado `hit` (squash + cambalhota/giro rápido + desvio para fora da linha do bando com batida acelerada) e solta **4–6 penas estilizadas** (`Golden Hour`: marrom quente, âmbar, creme) que flutuam e somem em `~500 ms`.
  - `src/scenes/PlayScene.ts`: tocar `audio.play('birdHit', ...)` especificamente quando `obstacle.kind === 'bird'`, mantendo o desvio leve da bola intacto.
- **B6.2 — Ímã (`MAGNET`) realmente forte e confiável:**
  - `src/game/tuning.ts`: `magnetRadius: 210` `[TESTE]`, `magnetPullSpeed: 1400` `[TESTE]`, `magnetCaptureRadius: 72` `[TESTE]`, `magnetSpeedMultiplier: 1.2` `[TESTE]`.
  - `src/objects/interactives/coin.ts` + `src/scenes/PlayScene.ts`: implementar **latch (fisgada)** — uma moeda que entra no raio com Magnet ativo fica magnetizada e persegue a bola com `Math.max(magnetPullSpeed, ballSpeed * magnetSpeedMultiplier)` até ser coletada (ou até o Magnet acabar).
  - Aumentar a visibilidade da aura do Magnet na bola para refletir o novo raio.
- **B6.3 — Desativar seleção de cenário inicial (sempre começar do início):**
  - `src/scenes/TitleScene.ts`: remover o seletor `START: C1 · C2 · C3`.
  - `src/scenes/PlayScene.ts`: toda run inicia sempre em `C1 STREET` (`0 m`), ignorando `save.startChapter`.
  - Manter `SaveV1` compatível com saves antigos (sem apagar dados do jogador).
- **B6.4 — Limpeza menor & Gates:**
  - Remover `public/assets/props/water_tank.png` apenas se confirmado que não será reutilizado `[CONFIRMAR]`.
  - Atualizar testes unitários (`tests/`) e `scripts/smoke.mjs`.
  - Nota em `docs/release/w6-passaros-ima-e-inicio-unico.md`, gates verdes, commit e push em `main`.

---

### Onda 7 (`W7`) — Checkpoints de Cenário (Pit-Stop Shop), Espaçamento & Novos Consumíveis
**Versão alvo:** `0.16.0-dev` (`0.16.0-mvp1`, label `W7 · 0.16.0-mvp1 · <sha>`).
**Assets do Antigravity antes da onda:** ícones PNG `128×128` RGBA (`Golden Hour Pelada`) para todos os consumíveis em `public/assets/icons/`.

- **B7.1 — Novo espaçamento dos cenários (aprovado em 31/12/2026):**
  - Marcos de cenário:
    - `C1 STREET`: `0 → 800 m`
    - `C2 ROOFS`: `800 → 1600 m`
    - `C3 SKY`: `1600 → 2400 m`
    - `C4 STRATOSPHERE`: `2400 → 3500 m`
    - `C5 SPACE`: `3500 → 5000 m`
    - `C6 LEGEND`: `5000 m+` (infinito)
  - Recalibrar `SKYLINE_SCROLL_RATE` (para `C1–C2` saírem suavemente perto de `~1600 m`), `coinGoal`/`perfectGoal`, `difficulty.stageMeters` e metas das missões de altitude.
- **B7.2 — Checkpoint / Pit-Stop Shop a cada `1000 m` (aprovado em 31/12/2026):**
  - Novo módulo puro `src/core/checkpoint-shop.ts` (disparo fixo a cada **`1000 m`**: `1000 m`, `2000 m`, `3000 m`, `4000 m`, `5000 m`, ... — desacoplado das fronteiras de cenário, previsível no HUD e contínuo no `LEGEND`).
  - **Inflação progressiva por checkpoint (aprovada):**
    - Loja pré-run / Game Over: `×1.0` (preço base).
    - CP1 (`1000 m`): `×1.25` · CP2 (`2000 m`): `×1.5` · CP3 (`3000 m`): `×1.8` · CP4 (`4000 m`): `×2.1` · CP5 (`5000 m`): `×2.5` (+`0.4` a cada `+1000 m` seguintes, arredondado para múltiplos de 5).
  - **Carteira no Pit-Stop (aprovada):** moedas coletadas na run já ficam disponíveis para gastar imediatamente no Pit-Stop (somadas ao saldo total).
  - **Fluxo de pausa e retomada segura:**
    - Ao cruzar cada marco de `1000 m`: breve celebração (`CHECKPOINT · PIT STOP`) → física pausada → abre overlay `PIT STOP SHOP` (aba de consumíveis + status do loadout/passivos ativos + botão **`CONTINUE`**).
    - Permite recomprar inclusive `SAFETY NET` (caso já tenha sido gasta ou ainda não tenha) e repor ativáveis gastos na etapa anterior.
    - Ao tocar em **`CONTINUE`**: bola reposicionada com segurança na zona alta/central e liberada com breve contagem / gravidade suave de saque (`serveGravityScale`) até o primeiro toque.
  - **Desafio Diário (`DAILY`):** Pit-Stop **desabilitado no `DAILY`** por enquanto (decisão do usuário; reavaliar após testes).
- **B7.3 — Expansão dos Consumíveis da Loja (aprovada em 31/12/2026):**
  - Manter os 4 atuais: `SAFETY NET` (passivo, `125`), `MAGNET` (ativável, `75`), `POWER KICK` (ativável, `100`), `STREAK SAVER` (ativável, `60`).
  - **3 novos consumíveis aprovados** (total **7 consumíveis**; `SHIELD CHARGE` descartado por não combinar com o ritmo agitado):
    1. **`FEVER SHOT`** (Ativável, `140` `[TESTE]`): dispara `ON FIRE!` imediatamente por `8 s` (`×2` moedas + quebra breakables comuns em qualquer velocidade).
    2. **`SLOW FALL`** (Ativável, `70` `[TESTE]`): queda mais lenta (`0.7×` teto de queda) por `15 s` — excelente nos capítulos rápidos (`C4–C6`).
    3. **`COIN DOUBLER`** (Passivo, `110` `[TESTE]`): dobra todas as moedas coletadas até o próximo checkpoint (`1000 m`) — aposta econômica clássica de Pit-Stop.
  - **Arquitetura de slots (aprovada):** passivos (`SAFETY NET`, `COIN DOUBLER`) ficam fora da barra de toque (aplicam automaticamente 1 carga por vez, sem competir por slot) e os **3 slots da barra inferior esquerda** ficam exclusivamente para ativáveis.
  - **Revisão do pickup `Shield` do mundo `[A DEFINIR]`:** o usuário sinalizou que o `Shield` atual dispara em contatos irrelevantes e deve ser revisado ou substituído por algo mais útil (ex.: *Infinite Stamina / Second Wind* ou *Temporary Bounce Floor*). Decidir antes da arte de pickups da `W8`.
- **B7.4 — Integração dos ícones PNG `Golden Hour Pelada` + Gates:**
  - Substituir os desenhos geométricos de `src/ui/consumable-icons.ts` pelos novos PNGs de `public/assets/icons/` (com fallback procedural).
  - Testes unitários completos (`tests/checkpoint-shop.test.ts`, `tests/consumables.test.ts`, `tests/chapters.test.ts`), smoke E2E, verificação visual mobile/desktop, release note em `docs/release/w7-checkpoints-pitstop-e-consumiveis.md`, commit e push.

---

### Onda 8 (`W8`) — Upgrade Visual Completo `Golden Hour Pelada` (dividida em `W8.1` e `W8.2`)
- **`W8.1` (`0.17.0-mvp1`, `fc8ffb3`) + Hotfix `W8.1.1` (`0.17.1-mvp1`, `28f4f2e`) — Leva 1 (concluídas):**
  1. `coin.png` e `coin_special.png` (`96×96` RGBA)
  2. `barrier_player_a.png` e `barrier_player_b.png` (`52×108` RGBA tight-trimmed — ombro a ombro)
  3. `bumper.png` (`128×128` RGBA)
  4. `spring.png` (`144×72` RGBA)
  5. Ajustes da `W8.1.1`: `Aimed Shot` estilingue 100% força, `Goal` sem colisão/esmaecido pós-gol e resumo financeiro (`EARNED / SPENT / NET / BANK`) no `GAME OVER`.
- **`W8.2` (`0.18.0-mvp1`) — Leva 2 (assets prontos e aprovados em `public/assets/sprites/`):**
  5. `breakable_wood.png` (`256×52`), `breakable_metal.png` (`256×43`), `breakable_vault.png` (`256×49`) — proporção `~5:1`, aposentando e removendo `crate.png` e `water_tank.png`.
  6. 5 medalhões hexagonais dos pickups do mundo (`128×128`): `pickup_magnet.png`, `pickup_aimed.png`, `pickup_sweet.png`, `pickup_feather.png` e **`pickup_bounce_floor.png`** (`BOUNCE FLOOR` substituindo o `Shield`: piso elástico temporário de `8 s` na linha de morte que quica a bola automaticamente para cima sem gastar `SAFETY NET`).
  7. Higiene de CI: dar folga extra ao `waitFor` do fechamento de zoom (`> 0.99`) em `scripts/smoke.mjs` para eliminar o flake ocasional visto no runner do GitHub Actions (`0.9856` vs `0.99`).

- **Escopo OpenChamber (`W8.1` + `W8.2`):**
  - Catálogo puro (`src/core/sprites.ts`) + preload relativo (`./assets/sprites/<id>.png`) com fallback procedural automático.
  - Integração preservando 100% das hitboxes, animações de squash/flinch/shimmer/compressão e partículas.
  - Validação do pacote (`npm run package`): garantir ZIP bem abaixo da meta de `5 MB`.
  - Verificação visual mobile (`390×844`) e desktop (`1280×720`), release note, commit e push.

---

### Onda 9 (`W9` · `0.19.0-mvp1`) — Consolidação do GDD & Trilha de Portais *(pós-validação da v3)*
- Descongelar e atualizar `docs/gdd-keepie-uppie.md` consolidando v2 (`W1–W5.1`) + v3 (`W6–W8`).
- Decidir se vale testar a alternativa anotada ("Emergency Save por moedas na morte").
- Iniciar a publicação em `itch.io` / `GameFlare` e planejar `PlatformService` + Playgama Bridge / CrazyGames Data Module (`docs/spec-tecnica-publicacao.md`).

---

## 4. Registro de Decisões da v3

### Aprovado pelo usuário (31/12/2026)
- **Sequência de ondas:** `W6 → W7 → W8 → W9`.
- **Espaçamento dos cenários (`W7`):** `C1 0–800 m`, `C2 800–1600 m`, `C3 1600–2400 m`, `C4 2400–3500 m`, `C5 3500–5000 m`, `C6 5000 m+`.
- **Cadência dos Checkpoints (Pit-Stop Shop):** a cada **`1000 m`** (`1000`, `2000`, `3000`, `4000`, `5000`, ...).
- **Inflação e carteira no Pit-Stop:** `×1.25 / ×1.5 / ×1.8 / ×2.1 / ×2.5` (+`0.4` por `+1000 m`), voltando para `×1.0` fora da run; moedas coletadas na run liberadas na hora no Pit-Stop.
- **Novos consumíveis (`W7`):** `FEVER SHOT` (ativável), `SLOW FALL` (ativável) e `COIN DOUBLER` (passivo). `SHIELD CHARGE` descartado. Passivos ficam fora dos 3 slots de ativáveis da barra.
- **Pit-Stop no `DAILY`:** desabilitado por enquanto (reavaliar após playtest).
- **Sprites da `W8`:** moedas, pickups, barreira modular, breakables 5:1, `bumper` e `spring` aprovados (aguardando apenas definição sobre substituição do pickup `Shield`).

- **Substituição do pickup `Shield` (01/01/2027):** aprovado trocar o `Shield` por **`BOUNCE FLOOR`** (piso elástico temporário por `8 s` na linha de morte, quica a bola para cima sem gastar `SAFETY NET`).
- **Limpeza de PNGs antigos (01/01/2027):** aprovado remover `public/assets/props/crate.png` e `public/assets/props/water_tank.png` na `W8.2`.

### Pendente (`[A DEFINIR]`)
- **`[A DEFINIR]` Ideia alternativa para teste futuro:** save de emergência na morte pagando moedas (da run ou do banco), anotado para comparar depois dos testes com Pit-Stop.
