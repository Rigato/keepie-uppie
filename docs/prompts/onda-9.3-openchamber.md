# Prompt de Handoff — Onda 9.3 (`W9.3` · Sessão Contínua OpenChamber)

> **Uso:** cole diretamente na sessão ativa do `orchestrator` no OpenChamber *(se for abrir sessão nova, cole primeiro `docs/prompts/pre-prompt-sessao-nova-openchamber.md` e depois o bloco abaixo)*.

```text
## Nova tarefa: Onda 9.3 (`W9.3` · `0.21.0-dev` → `W9.3 · 0.21.0-mvp1 · <sha>`)

**Base:** `main` em `f9d21e1` (`W9.2`).
**Working tree atual:** já contém `docs/plano-evolucao-v3.md` atualizado e este prompt (`docs/prompts/onda-9.3-openchamber.md`). **Preservar tudo e incluir no commit final da `W9.3`.**
**Sem novos PNGs** — reutiliza os **18 sprites** e **7 ícones PNG** já existentes.

### Escopo fechado (`B9.3.1–B9.3.6`)

1. **`B9.3.1` — Motor puro de Combos de 2 Powerups (`src/core/powerup-combos.ts` + `src/game/tuning.ts`):**
   - Criar módulo puro (sem Phaser/DOM) com o catálogo dos **8 pares fechados**, detecção de par ativo, prioridade/ordem determinística e persistência da lista de combos descobertos (`discoveredCombos: ComboId[]` retrocompatível em `SaveV1`):
     1. `magnet + coinTrail` → **`GOLDEN VACUUM`** (`8 s`): moedas spawnadas pelo Coin Trail já nascem fisgadas (`latched`) pelo ímã e valem `×2` moedas.
     2. `aimed + coinTrail` → **`MIDAS ROCKET`** (`8 s`): ao disparar o Aimed Shot (`3300 u/s`), deixa um rastro denso de moedas especiais (`coin_special`) ao longo da subida até o ápice.
     3. `feather + sweet` → **`BULLET TIME`** (`8 s`): queda lenta (`0.7×`) + janela gigante de Perfect; cada Perfect nesse combo dá `+150 u/s` de bônus (em vez de `+90`) e `+2` moedas extras.
     4. `bounceFloor + magnet` → **`PINBALL JACKPOT`** (`8 s`): cada quique no Bounce Floor dispara um **chafariz garantido de 6–8 moedas douradas** saindo do próprio piso em arco (além de fisgar todas as moedas já visíveis na tela).
     5. `aimed + sweet` → **`SNIPER SHOT`** (`8 s`): o disparo do Aimed Shot atravessa qualquer breakable (inclusive Metal/Vault) sem perder velocidade e concede `+10` moedas bônus no primeiro breakable destruído.
     6. `bounceFloor + feather` → **`MOON GRAVITY`** (`8 s`): aplica **gravidade lunar (`0.72×`) imediatamente** no ar + eleva o impulso do quique no Bounce Floor de `1850` para **`2300 u/s`**.
     7. `aimed + adrenaline` → **`GUIDED MISSILE`** (`5 s`): ao ativar o combo (consumindo o Aimed armado se houver, sem exigir o freeze de estilingue), entra em modo míssil teleguiado por `5 s` — enquanto o jogador mantiver o dedo/mouse pressionado na tela, a bola faz *steering/lerp* suave em direção ao ponteiro (pode subir, curvar lateralmente e descer um pouco, respeitando limites laterais e velocidade controlada em `TUNING.combo`), com rastro de foguete; ao soltar o ponteiro, segue física normal até pressionar de novo ou o timer acabar.
     8. `wreckingBall + giantBall` → **`TITAN SMASH`** (`8 s`): bola gigante (`1.35×`) + imparável; cada obstáculo destruído/atravessado solta **`+3` moedas** extras.
   - **Regra de duração unificada:** ao ativar um combo, estende/unifica o timer do combo e dos buffs participantes para **`8000 ms`** (`5000 ms` no `GUIDED MISSILE`), pausável corretamente em `Pause` e `Pit-Stop`.
   - **Calibração de acesso aos novos powerups (`src/core/interactive-spawner.ts`):** antecipar `MIN_METERS` dos 4 novos powerups para `150 / 250 / 400 / 550 m` `[TESTE]` (em vez de `800–1100 m`), para que o jogador já encontre os novos pickups e consiga acionar combos desde o `C1 STREET`.

2. **`B9.3.2` — Integração de Combos na `PlayScene.ts` e `PowerupHud`:**
   - Ao formar qualquer um dos 8 pares, registrar em `save.discoveredCombos`, exibir banner destacado (`COMBO! <NOME>` com cor/brilho temático sem cobrir o HUD do topo), tocar SFX celebratório e mostrar chip de combo dedicado no `PowerupHud`.
   - Aplicar os efeitos exatos de cada um dos 8 combos, incluindo o steering suave do `GUIDED MISSILE` (usando ponteiro ativo, com lerp/slerp em `src/core/powerup-combos.ts` testável por unidade) e o chafariz de moedas do `PINBALL JACKPOT`.
   - Expor estado do combo ativo no snapshot de debug/smoke.

3. **`B9.3.3` — Bônus `×2 COINS` no Desafio Diário (`DAILY`):**
   - Em `src/core/daily.ts` + `PlayScene.ts`: toda run `DAILY` aplica **`×2 COINS`** (`DAILY_COIN_MULTIPLIER = 2`) sobre moedas coletadas (acumulando com Fever; `Pit-Stop` continua desabilitado no `DAILY`).
   - Exibir o selo `2× COINS` no banner discreto do `DAILY` no HUD e no card do `TitleScene`.

4. **`B9.3.4` — Redesign do `TitleScene` (hierarquia clara em grid `344 u`):**
   - Reorganizar `src/scenes/TitleScene.ts` de cima para baixo (`540×1080`, sem scroll nem sobreposição):
     - **Topo:** `BUILD_LABEL` discreto + bola girando + logo `KEEPIE` / `UPPIE` + subtítulo `ENDLESS VERTICAL ARCADE`.
     - **Perfil compacto** logo abaixo do logo: `CHAPTER X · <NAME> · BEST <N>m` e `COINS <N> · RANK <N>`.
     - **Botão primário sólido e destacado `PLAY`** (`344×68`, cor `teal`/ouro, contorno `inkNavy`, subtexto discreto `NORMAL RUN · PIT STOP EVERY 1000m`). Manter `Space`/`Enter` iniciando run normal.
     - **Card secundário `DAILY CHALLENGE`** (`344×92`, abaixo do `PLAY`): mostra `DAILY CHALLENGE` + badge **`2× COINS`** + `BEST` de hoje, nome + descrição curta do modificador do dia (`daily.modifier.label` + `description`), e sublinha explicativa (`Same track for all · No Pit-Stop · Share score`).
     - **Rodapé utilitário:** botões **`SHOP`** (`166×54`) e **`GUIDE`** (`166×54`, com `?`) lado a lado, alinhados exatamente com os `344 u` (`166 + 12 + 166`).
   - Garantir que `scripts/smoke.mjs` continue funcionando com os novos botões (expor rects ou zonas claras no `TitleScene`).

5. **`B9.3.5` — Overlay `GUIDE` (`src/scenes/GuideScene.ts` + `src/ui/guide-view.ts`):**
   - Acessível pelo botão **`GUIDE`** no `TitleScene` e por um botão **`GUIDE`** no `PauseScene` (pausando a `Play` sem perder estado, retornando limpo ao fechar em `BACK` / `ESC`).
   - **4 abas compactas** no topo (`MODES` · `BOOSTS` · `POWERUPS` · `COMBOS`), 100% em inglês, layout legível em mobile `390×844` e desktop `1280×720` (com scroll/paginação limpa se necessário, sem corte):
     - **`MODES`:** explica `NORMAL RUN` (6 capítulos, Pit-Stop a cada `1000 m`, consumíveis) e `DAILY CHALLENGE` (`2× COINS`, modificador diário, pista igual para todos, sem Pit-Stop, `COPY SCORE`).
     - **`BOOSTS`:** lista os **7 consumíveis** com seus ícones PNG (`./assets/icons/*.png`), tag `PASSIVE` / `ACTIVE`, preço base e descrição curta.
     - **`POWERUPS`:** lista os **9 pickups do mundo** com seus medalhões PNG (`./assets/sprites/pickup_*.png`), duração e efeito curto.
     - **`COMBOS`:** lista as **8 receitas visuais** (`Ícone PNG A + Ícone PNG B → NOME DO COMBO` + efeito de 1 linha), já visíveis para aprendizado imediato, com selo **`✓`** nos combos já presentes em `save.discoveredCombos`.

6. **`B9.3.6` — Versão, testes, gates, verificação visual e push:**
   - `package.json` / `package-lock.json` → `0.21.0-dev`; `src/game/build-info.ts` → `W9.3` / `0.21.0-mvp1`.
   - Testes unitários completos: `tests/powerup-combos.test.ts` (todos os 8 pares, duração unificada, steering do `GUIDED MISSILE`, chafariz do `PINBALL JACKPOT`, `discoveredCombos` no `SaveV1`), `DAILY ×2 COINS`, e novos `MIN_METERS`.
   - Atualizar `scripts/smoke.mjs` cobrindo novo `TitleScene` (`PLAY` / `DAILY` / `SHOP` / `GUIDE`), abertura das 4 abas do `GUIDE`, `DAILY ×2 COINS` e ativação de combo.
   - Gates verdes: `typecheck`, `test`, `build`, `package`, `test:e2e`.
   - Verificação visual (`390×844` e `1280×720`, `DebugOverlay` parado):
     - Novo `TitleScene` com hierarquia limpa (`PLAY` primário, `DAILY` secundário com `2× COINS` + explicação, `SHOP` + `GUIDE` alinhados);
     - Overlay `GUIDE` nas 4 abas (`MODES`, `BOOSTS`, `POWERUPS`, `COMBOS` com os PNGs reais e selo `✓`);
     - Banner + chip de combo ativo em jogo (incluindo `GUIDED MISSILE` / `PINBALL JACKPOT`).
   - Nota em `docs/release/w9.3-combos-redesign-titulo-e-guide.md` e atualização do `README.md`.
   - `git add`, commit `feat(w9.3): 8 combos de powerups (incl. guided missile), daily 2x coins, redesign titulo e guide` e **`git push origin main`**.

**Retorno:** resumo curto (gates, ZIP/SHA-256, confirmação visual PC/mobile e SHA em `main`).
```
