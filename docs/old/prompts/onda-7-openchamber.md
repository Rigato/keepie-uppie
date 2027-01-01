# Prompt de Handoff — Onda 7 (`W7` · Checkpoints Pit-Stop, Novo Espaçamento, Novos Consumíveis & Ícones PNG · OpenChamber)

Copie o bloco abaixo e cole em uma **sessão nova do OpenChamber** (papel `orchestrator`):

```text
Você é o **ORQUESTRADOR** (`orchestrator`) da **Onda 7 (`W7`)** do projeto **Keepie-Uppie**, no repositório `/mnt/SSD-Secundario/Nextcloud/5-GameProjects/5-keepie-uppie` (base: `main` em `57b80e2`, `W6 · 0.15.0-mvp1`).

## Divisão de papéis (agentes pré-definidos na plataforma)
- **`orchestrator` (você):** planeja lotes, delega, revisa diffs/resumos e garante entrega final. Não implemente código nem rode baterias de testes diretamente.
- **`explorer` / `verifier`:** leitura/mapeamento, execução de gates, empacotamento, git e **verificação visual (screenshots)**.
- **`coder`:** implementação de código, testes unitários e atualização do smoke E2E.
- **`debugger`:** reserva apenas para falhas difíceis ou regressões complexas.

## Onboarding mínimo (`explorer`)
Leia antes de planejar os lotes:
1. `AGENTS.md` e `docs/plano-evolucao-v3.md` (seção da `W7` e Registro de Decisões)
2. `src/game/tuning.ts` (`chapters`, `difficulty`, `consumable`, `shop`, `powerup.feather*`, `streak.feverMs`)
3. `src/core/chapters.ts`, `src/core/consumables.ts`, `src/core/shop.ts`, `src/core/parallax-decor.ts`, `src/core/missions.ts`
4. `src/ui/consumable-icons.ts`, `src/ui/consumable-bar.ts`, `src/ui/shop-card.ts`, `src/ui/shop-loadout.ts`, `src/ui/props.ts`
5. `src/scenes/ShopScene.ts` e `src/scenes/PlayScene.ts` (capítulos, pausa, consumíveis, carteira/moedas e fim de run)
6. `src/platform/storage.ts` (sanitização do inventário/loadout)

## Regras obrigatórias
- Todo texto in-game é **100% em inglês**; docs e release notes em **português**.
- **NÃO edite `docs/gdd-keepie-uppie.md`** (permanece congelado até aprovação final).
- **NÃO toque** no branch remoto `experiment/controle-linha` (`4cbe7bc`).
- Entidades em `src/objects/` **não** conhecem áudio/score/HUD.
- Números de gameplay centralizados em `src/game/tuning.ts`; lógica pura em `src/core/` com testes em `tests/`.
- Caminhos de assets **estritamente relativos** (`./assets/icons/<id>.png`), zero requests externos.
- **Sem tag nem GitHub Release** — apenas commit e `git push origin main` ao final com todos os gates verdes.

## Novos assets PNG já prontos em `public/assets/icons/` (QA aprovado: `128×128` RGBA, ~134 KB total)
- `./assets/icons/net.png` — `SAFETY NET`
- `./assets/icons/magnet.png` — `MAGNET`
- `./assets/icons/chutao.png` — `POWER KICK`
- `./assets/icons/streak.png` — `STREAK SAVER`
- `./assets/icons/fever.png` — `FEVER SHOT`
- `./assets/icons/slow_fall.png` — `SLOW FALL`
- `./assets/icons/coin_doubler.png` — `COIN DOUBLER`

## Escopo fechado: Onda 7 (`W7` · `0.16.0-dev` → label `W7 · 0.16.0-mvp1 · <sha>`)

### B7.1 — Novo espaçamento dos cenários (`C1–C6`) + calibração do skyline e metas
- **`src/game/tuning.ts` (`TUNING.chapters`):** atualizar os marcos dos cenários conforme decisão aprovada:
  - `C1 STREET`: `start: 0`, `goal: 800`
  - `C2 ROOFS`: `start: 800`, `goal: 1600`
  - `C3 SKY`: `start: 1600`, `goal: 2400`
  - `C4 STRATOSPHERE`: `start: 2400`, `goal: 3500`
  - `C5 SPACE`: `start: 3500`, `goal: 5000`
  - `C6 LEGEND`: `start: 5000`, `goal: Infinity`
- Recalibrar proporcionalmente `coinGoal`, `perfectGoal` e `difficulty.stageMeters` (ex.: `800 m` `[TESTE]` para o ritmo acompanhar a nova escala sem saturar no primeiro cenário).
- **`src/core/parallax-decor.ts`:** recalibrar `SKYLINE_SCROLL_RATE` (hoje `0.05`, que faz o skyline sair em `~535 m`) para que `C1 STREET` (`0–800 m`) e `C2 ROOFS` (`800–1600 m`) mantenham o skyline/pipas presentes ao longo do bairro e dos telhados e saiam suavemente rumo a `C3 SKY` perto de **`~1600 m`** (ex.: `~0.017` `[TESTE]`, validar matematicamente e visualmente em `40 m`, `1100 m` e `1750 m`!).
- Verificar se alguma missão em `src/core/missions.ts` ou teste em `tests/` assume as fronteiras antigas (`250/500/1000/1500/2000`) e atualizar de forma coerente.

### B7.2 — Expansão dos consumíveis (7 itens) & separação Passivos vs. Ativáveis
- **`src/core/consumables.ts` + `src/game/tuning.ts`:**
  - Manter os 4 atuais:
    - `net` (`SAFETY NET`, passivo, `125`)
    - `magnet` (`MAGNET`, ativável, `75`, 45 s)
    - `chutao` (`POWER KICK`, ativável, `100`, próximo chute `BANGER`)
    - `streak` (`STREAK SAVER`, ativável, `60`, protege 1 whiff)
  - Adicionar **3 novos consumíveis**:
    - `fever` (`FEVER SHOT`, **ativável**, `140` `[TESTE]`): ativa `ON FIRE!` imediatamente por `TUNING.streak.feverMs` (`8 s` — moedas `×2`, rastro/aura/vinheta de Fever e breakables comuns quebrando em qualquer velocidade).
    - `slow_fall` (`SLOW FALL`, **ativável**, `70` `[TESTE]`): ativa queda lenta (`0.7×` teto de queda / efeito `feather`) por `15 s` (`TUNING.consumable.slowFallDurationMs`).
    - `coin_doubler` (`COIN DOUBLER`, **passivo**, `110` `[TESTE]`): dobra todas as moedas coletadas até o próximo checkpoint de `1000 m` (stacka/multiplica normalmente com Fever ou aplicar multiplicador claro `×2` com chip/indicador no HUD; consome 1 carga ao iniciar a etapa/ativar).
- **Arquitetura de slots (aprovada):**
  - **Passivos (`net`, `coin_doubler`) NÃO ocupam os 3 slots da barra de ativáveis!** Se o jogador possui `>= 1` unidade de um passivo no inventário (ou comprou no Pit-Stop), ele entra ativo automaticamente na run (1 carga por vez; `net` gasta ao salvar de queda; `coin_doubler` gasta ao iniciar/renovar a etapa até o próximo marco de `1000 m`).
  - Os **3 slots do loadout / barra inferior esquerda** (`LOADOUT_SIZE = 3`) ficam **exclusivamente para os 5 ativáveis** (`magnet`, `chutao`, `streak`, `fever`, `slow_fall`).
  - **`src/platform/storage.ts`:** sanitização 100% retrocompatível com saves antigos (se `save.loadout` antigo contiver `'net'`, remover `'net'` do `loadout` sem perder as unidades de `inventory.net`!).
- **`src/scenes/ShopScene.ts`:** ajustar a aba `BOOSTS` para acomodar os **7 consumíveis** de forma limpa e legível em `540×1080` (ex.: grid compacto de 2 colunas ou cards compactos com seção clara `PASSIVES (AUTO)` + `ACTIVATABLES (3 SLOTS)`), sem corte nem sobreposição em `390×844` e `1280×720`.

### B7.3 — Checkpoints com Pit-Stop Shop a cada `1000 m`
- **Novo módulo puro `src/core/checkpoint-shop.ts` (com testes unitários em `tests/checkpoint-shop.test.ts`):**
  - Constante/config em `TUNING.checkpoint`: `intervalMeters: 1000`.
  - Função pura de marco: `nextCheckpointMeters(completedCheckpoints)` → `1000, 2000, 3000, 4000, 5000, ...`
  - **Inflação progressiva por checkpoint:**
    - Fora da run (pré-run / Game Over): `multiplier = 1.0`.
    - CP1 (`1000 m`): `1.25` · CP2 (`2000 m`): `1.5` · CP3 (`3000 m`): `1.8` · CP4 (`4000 m`): `2.1` · CP5 (`5000 m`): `2.5` · CP6+: `2.5 + (cp - 5) * 0.4`.
    - `checkpointPrice(basePrice, checkpointIndex)`: multiplica e arredonda para múltiplo de `5` (`Math.round((basePrice * mult) / 5) * 5`).
  - **Desabilitado no `DAILY`:** quando `this.daily !== null`, nenhum Pit-Stop abre (run diária segue direto).
- **Fluxo in-game em `src/scenes/PlayScene.ts` (e view dedicada em `src/ui/pitstop-shop.ts`):**
  - Ao cruzar cada marco de `1000 m` em run normal:
    1. **Carteira sincronizada:** creditar as moedas coletadas na etapa atual no saldo disponível (`save.totalCoins`) sem duplicar no `GAME OVER`! (Rastrear `bankedRunCoins` para que o `GAME OVER` some apenas `this.coins - this.bankedRunCoins` — **garantir com teste unitário que moedas nunca são duplicadas nem perdidas!**)
    2. Pausar física, spawners e timers de buffs com segurança; exibir overlay **`PIT STOP · 1000 m`** (estética `Golden Hour Pelada`, opaco/escuro, sem HUD vazando atrás).
    3. Mostrar: saldo de moedas, aviso sutil de multiplicador de preço (`PRICES ×1.25`), cards dos 7 consumíveis com ícones PNG e preço inflacionado, indicando quais passivos estão ativos (`ACTIVE` / `BUY`) e quais ativáveis estão na barra (`READY` / `USED — REFILL` / `BUY & EQUIP` caso haja slot livre ou troca simples).
    4. Permitir recomprar **`SAFETY NET`** (caso gasta ou não possuída), renovar **`COIN DOUBLER`** para os próximos `1000 m` e recarregar ativáveis para a barra da run (1 carga imediata para continuar a run).
    5. Botão grande **`CONTINUE`**: fecha o overlay, posiciona a bola com segurança na zona alta/central visível (ex.: `cameraY + 260`), zera velocidade com **gravidade suave de saque (`serveGravityScale`)** até o primeiro toque do jogador (exibindo prompt curto `TAP TO RESUME` / `READY!`), para o jogador **nunca** morrer de surpresa ao sair da loja!
  - Mostrar discretamente no HUD ou perto da altitude quanto falta para o próximo Pit-Stop (ou manter limpo sem poluir o HUD — priorizar legibilidade em `390×844`!).

### B7.4 — Integração dos 7 ícones PNG `Golden Hour Pelada`
- Criar catálogo/preload de ícones (ex.: em `src/core/consumables.ts` + `src/ui/consumable-icons.ts`), carregando `./assets/icons/<id>.png` no boot/preload (como `balls` e `props`).
- Em `ShopScene`, `PitStopShop` e `ConsumableBar`: renderizar o sprite PNG do ícone quando a textura estiver carregada, mantendo fallback procedural automático caso a textura não exista.
- Garantir que na barra inferior esquerda (`ConsumableBar`) os ícones fiquem nítidos, com borda/anel de estado (armado/ativo/gasto) bem legíveis sobre qualquer capítulo (`C1–C6`).

### B7.5 — Versão, testes, verificação visual, release note e push
- Atualizar `package.json` / `package-lock.json` para `0.16.0-dev` e `src/game/build-info.ts` para `BUILD_PHASE = 'W7'`, `BUILD_VERSION = '0.16.0-mvp1'`.
- Testes unitários novos/atualizados em `tests/`:
  - `tests/checkpoint-shop.test.ts`: marcos a cada `1000 m`, inflação arredondada em múltiplos de 5, desabilitado no `DAILY`, contabilização de moedas da run sem duplicar no `GAME OVER`.
  - `tests/consumables.test.ts` / `tests/shop.test.ts`: 7 consumíveis, passivos fora dos 3 slots de ativáveis, migração segura de save antigo com `'net'` no `loadout`.
  - `tests/chapters.test.ts` e `tests/parallax-decor.test.ts`: novos marcos `800/1600/2400/3500/5000` e nova saída do skyline em `~1600 m`.
- Atualizar `scripts/smoke.mjs` para validar:
  - Carregamento dos **7 PNGs de `./assets/icons/` sem 404**.
  - Loja `BOOSTS` com os 7 consumíveis e ícones.
  - Fluxo de abertura do Pit-Stop em `1000 m`, compra e `CONTINUE` sem erros.
- Rodar todos os gates (via `verifier`):
  - `npm run typecheck`
  - `npm test`
  - `npm run build`
  - `npm run package` (ZIP bem abaixo de `5 MB`, caminhos relativos, zero `store/`)
  - `npm run test:e2e`
- **Verificação visual (via `verifier`, `DebugOverlay` parado)** em **`390×844`** e **`1280×720`**:
  - `ShopScene` aba `BOOSTS` (7 consumíveis com ícones PNG nítidos, seção passivos vs. ativáveis, sem cortes/overlap).
  - `PlayScene` com barra de consumíveis exibindo ícones PNG (`MAGNET`, `FEVER SHOT`, `SLOW FALL`).
  - `PlayScene` em `C2 ROOFS` (`1100 m`, skyline presente) e `C3 SKY` (`1750 m`, skyline já saiu suavemente por baixo).
  - Overlay **`PIT STOP · 1000 m`** aberto (preços `×1.25`, saldo sincronizado, botão `CONTINUE` legível).
- Criar nota de release em `docs/release/w7-checkpoints-pitstop-e-consumiveis.md`.
- Fazer `git add` (incluindo `public/assets/icons/*.png`, `docs/prompts/onda-7-openchamber.md` e a release note), `git commit` (`feat(w7): pit-stop 1000m, cenarios espacados, 3 novos consumiveis e icones PNG`) e **`git push origin main`**.

## Relatório final
Entregue um resumo curto em português com:
- Resultado de todos os gates + tamanho/SHA-256 do ZIP
- Confirmação visual (mobile + desktop) da loja com 7 ícones PNG, barra in-game, Pit-Stop 1000 m e skyline calibrado para ~1600 m
- SHA do commit publicado em `main`
```
