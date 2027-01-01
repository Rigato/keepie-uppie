# Prompt de Handoff — Onda 4 (OpenChamber / OpenCode · Sessão Nova · Modo Econômico + Onboarding Enxuto)

> **Atenção:** este prompt **mantém propositalmente o modo econômico** (`opencode-go/deepseek-v4.1-flash#high` no orquestrador + `opencode-go/hy4-flash#high` nos subagentes de leitura/gates/visão; **sem `glm-5.3` e sem Meta**) e já usa o **onboarding enxuto** para economizar tokens.

Copie o bloco abaixo e cole em uma **sessão nova do OpenChamber** configurada com **`opencode-go/deepseek-v4.1-flash#high`**:

```text
Você é o ORQUESTRADOR da Onda 4 de evolução do projeto Keepie-Uppie, rodando no **OpenChamber (sobre OpenCode)**, no repositório `/mnt/SSD-Secundario/Nextcloud/5-GameProjects/5-keepie-uppie`.

## Regra crítica de economia de tokens e modelos (OVERRIDE TEMPORÁRIO DA ONDA 4)
- **Sessão principal (Orquestrador):** `opencode-go/deepseek-v4.1-flash#high` — **NÃO implemente código nem rode testes/exploração diretamente nesta sessão.** Planeje lotes, delegue a subagentes, revise resumos e coordene commit + push.
- **NÃO use `glm-5.3` nem modelos da Meta (`muse-ember-1.1`)** nesta onda.
- **Subagentes permitidos:**
  - `opencode-go/hy4-flash#high` — preferencial para **exploração, leitura, mapeamento, gates, git e verificação visual (screenshots)**.
  - `opencode-go/deepseek-v4.1-flash#high` — **implementação de código, lógica pura e testes unitários**.

## Onboarding enxuto (delegue leitura a `opencode-go/hy4-flash#high`)
Leia apenas o essencial para economizar cota:
1. `docs/plano-evolucao-v2.md` (**somente seção da Onda 4 — `B4.0` a `B4.5`**)
2. `docs/release/w3-missoes-gameover-e-checkpoint.md` (estado entregue na W3 / `94e80b4` / `0.12.3-mvp1`)
3. `src/ui/ball.ts`, `src/scenes/ShopScene.ts`, `src/platform/storage.ts` e `src/core/missions.ts`
- **NÃO edite `docs/gdd-keepie-uppie.md`** (congelado até confirmação final).
- **NÃO toque** no branch `experiment/controle-linha` (`4cbe7bc`).

## Assets PNG já prontos pelo Antigravity (aprovados pelo usuário!)
Já existem 6 PNGs transparentes `192×192` em `public/assets/balls/` (319 KB total, QA aprovado em fundo claro, escuro e magenta):
- `./assets/balls/street_beat.png` (`STREET BEAT` — 200 coins)
- `./assets/balls/golden_sunset.png` (`GOLDEN SUNSET` — 350 coins)
- `./assets/balls/fireball.png` (`FIREBALL` — 500 coins)
- `./assets/balls/retro_70s.png` (`RETRO 70S` — 650 coins)
- `./assets/balls/cosmic_orb.png` (`COSMIC ORB` — 900 coins)
- `./assets/balls/legend_gold.png` (`LEGEND GOLD` — 1500 coins)
*(A bola `classic` continua sendo a bola procedural atual, grátis/default.)*

## Restrições
- Caminhos **estritamente relativos** (`./assets/balls/<id>.png`) e **zero requests externos** (compatível com GitHub Pages e ZIP de portais; `vite.config.ts` já tem `base: './'`).
- Documentação/notas/commits em **português**; **100% do texto in-game em inglês**.
- Preserve a arquitetura: tuning em `src/game/tuning.ts`, lógica pura em `src/core/` com testes em `tests/`, entidades desacopladas em `src/objects/`, zoom ancorado em `contentAnchor`.
- **Não** avance para a Onda 5 (sem silhuetas de cenário por capítulo nem capas de portal).

## Escopo fechado: Onda 4 (`0.13.0-dev` → label `W4 · 0.13.0-mvp1 · <sha>`)

Implemente os blocos `B4.0`–`B4.5`:

0. **B4.0 — Higiene rápida pós-Onda 3:**
   - Em `src/core/missions.ts` / `PlayScene.ts`, missões de altitude (`reach_200m`, `reach_400m`, `reach_750m`) devem medir **ganho na run** (`meters - startOffsetMeters`), não altitude absoluta — evitando completar instantaneamente ao iniciar em checkpoint `C2`/`C3`. *(Deixar nota `[TESTE]` para futura recalibração de distâncias.)*
   - Ajustar `"Score 1 Goal"` para `mode: 'run'` (mais limpo ao lado de `"Score 3 Goals total"`).

1. **B4.1 — Loja em 2 abas (`GEAR` vs `BOOSTS`):**
   - Novo módulo puro `src/core/cosmetics.ts` (+ `tests/cosmetics.test.ts`) com catálogo de:
     - **7 bolas:** `classic` (0, procedural), `street_beat` (200), `golden_sunset` (350), `fireball` (500), `retro_70s` (650), `cosmic_orb` (900), `legend_gold` (1500).
     - **5 rastros procedurais:** `classic` (0), `chalk` (`CHALK DUST`, 150), `sparks` (`SPARKS`, 300), `sunset` (`SUNSET RIBBON`, 450), `stardust` (`STARDUST`, 700).
   - Em `ShopScene.ts`, criar abas compactas **`BOOSTS`** (os 4 consumíveis atuais + loadout de 3 slots, sem regressão!) e **`GEAR`** (sub-seções ou scroll limpo de Bolas + Rastros: `BUY` permanente / `EQUIP` / `EQUIPPED`, com prévia real da bola PNG ou rastro).
   - Badge `!` do botão `SHOP` no `GAME OVER` deve considerar o menor item comprável ainda não possuído (consumível OU cosmético `GEAR`).

2. **B4.2 — Integração híbrida das 6 bolas PNG + 5 rastros:**
   - Pré-carregar as 6 imagens via caminhos relativos `./assets/balls/<id>.png` no boot/Title (ou preload leve com `load.image`), com **fallback automático para `classic` procedural** se alguma textura faltar/falhar!
   - Em `src/ui/ball.ts`: suportar `ballId` (`BallView` mantém brilho/sombra estáticos e gira **apenas o sprite/padrão** conforme `ballSpin`!), mantendo compatibilidade com `touchMark`, `sweetMarker`, `Fever` e `contentAnchor`.
   - Aplicar a bola equipada tanto no `TitleScene` quanto na `PlayScene`.
   - Em `PlayScene.ts` (`updateTrail`): aplicar o estilo visual do rastro equipado (`classic`, `chalk`, `sparks`, `sunset`, `stardust`); durante o `Fever`, o visual quente de Fever continua se destacando!

3. **B4.3 — Desafio Diário (`N15`):**
   - Novo módulo puro `src/core/daily.ts` (+ `tests/daily.test.ts`):
     - Seed determinística derivada de data local `YYYY-MM-DD` (zero backend).
     - **5 modificadores rotativos** determinísticos pelo dia:
       - `low_gravity` — `LOW GRAVITY` (gravidade ×0,8)
       - `glass_world` — `GLASS WORLD` (peso muito maior de breakables/vaults)
       - `double_goals` — `DOUBLE GOALS` (gap de gol reduzido pela metade)
       - `mega_clutch` — `MEGA CLUTCH` (bônus de `CLUTCH!` ×3 moedas)
       - `turbo_falls` — `TURBO FALLS` (teto de queda inicial elevado desde 0 m)
   - No `TitleScene`, botão/card compacto **`DAILY`** mostrando modificador do dia + melhor score diário local (`dailyBest` do mesmo dia). Clicar inicia a run em modo diário (sempre começa em `0 m`, seed fixa do dia, banner discreto com o modificador).
   - No `GAME OVER` de uma run diária, exibir botão **`COPY SCORE`** que copia texto curto (com fallback seguro se `clipboard` falhar): `"Keepie-Uppie Daily YYYY-MM-DD · <N> m · <MODIFIER>"`.

4. **B4.4 — Save aditivo (`SaveV1` em `src/platform/storage.ts`):**
   - Adicionar com defaults seguros em `sanitizeSave`:
     - `unlockedBalls: string[]` (sempre contém `'classic'`)
     - `equippedBall: string` (default `'classic'`, exige estar desbloqueada)
     - `unlockedTrails: string[]` (sempre contém `'classic'`)
     - `equippedTrail: string` (default `'classic'`, exige estar desbloqueada)
     - `dailyBest: { date: string; meters: number; modifierId: string } | null`
   - Saves antigos (`0.12.x`) migram sem perder progresso!

5. **B4.5 — Versão, testes, smoke, verificação visual, pacote, release e push:**
   - Atualizar `package.json` / `package-lock.json` para `0.13.0-dev` e `src/game/build-info.ts` para `W4` / `0.13.0-mvp1`.
   - Testes unitários: `tests/cosmetics.test.ts`, `tests/daily.test.ts`, `tests/missions.test.ts` (ganho relativo em checkpoint + `Score 1 Goal` run) e `tests/storage.test.ts`.
   - Atualizar `scripts/smoke.mjs` se necessário (atenção: garantir que o fluxo de `Shop` na aba `BOOSTS` continue funcionando e validar carregamento dos PNGs sem 404 / zero erros de console!).
   - Rodar gates (via `opencode-go/hy4-flash#high`):
     - `npm run typecheck`
     - `npm test`
     - `npm run build`
     - `npm run package` (conferir tamanho total do ZIP e caminhos relativos em `release/manifest.json`!)
     - `npm run test:e2e` (contra `npm run preview`)
   - Verificação visual em `390×844` (com `DebugOverlay` parado, via `opencode-go/hy4-flash#high`):
     - Título com bola equipada (ex.: `cosmic_orb` ou `golden_sunset`) + card/botão `DAILY`
     - Loja aba `BOOSTS` e aba **`GEAR`** mostrando as bolas PNG reais + rastros
     - Play com uma bola PNG girando + rastro customizado (ex.: `fireball` + `stardust`) em `C1` e `C5`
     - `GAME OVER` de run diária com botão `COPY SCORE`
   - Criar nota `docs/release/w4-cosmeticos-e-desafio-diario.md`.
   - Fazer `git add` (incluindo `public/assets/balls/*.png`, `docs/plano-evolucao-v2.md` e `docs/prompts/onda-4-openchamber.md`), `git commit` (ex.: `feat(w4): loja GEAR/BOOSTS, 6 bolas PNG, rastros e desafio diario`) e **`git push origin main`**.

## Formato do relatório final
Entregue um resumo curto em português com:
- Lotes executados e modelo de cada subagente
- Resultado dos gates (`typecheck`, `vitest`, `build`, `package` + tamanho do ZIP, `smoke E2E`)
- Resumo da verificação visual (confirmando zero halo nas bolas PNG em C1 e C5, abas da loja e Daily)
- SHA do commit publicado em `main`
- Itens `[CONFIRMAR]` / `[TESTE]` para o usuário avaliar no GitHub Pages
```
