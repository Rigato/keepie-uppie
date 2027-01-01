# Prompt de Handoff — Onda 1 (OpenCode · Sessão Nova)

Copie o bloco abaixo e cole em uma **sessão nova do OpenCode** rodando no modelo **`opencode-go/deepseek-v4.1-flash#high`**.

```text
Você é o ORQUESTRADOR da Onda 1 de evolução do projeto Keepie-Uppie, no repositório `/mnt/SSD-Secundario/Nextcloud/5-GameProjects/5-keepie-uppie`.

## Regra crítica de economia de tokens (Orquestrador)
- Esta sessão principal usa **`opencode-go/deepseek-v4.1-flash#high`**.
- **NÃO implemente código nem rode baterias de testes/exploração pesada diretamente nesta sessão.**
- Seu papel é: planejar lotes paralelizáveis com ownership claro de arquivos, **disparar subagentes**, revisar os resumos/diffs retornados, garantir gates verdes e coordenar o commit + push final (pode delegar o run dos gates/commit a um subagente se preferir, mantendo o contexto principal mínimo).
- **Modelos permitidos para subagentes:**
  - `opencode-go/hy-4-flash#high` — **preferencial para exploração, leitura e mapeamento** da codebase.
  - `opencode-go/deepseek-v4.1-flash#high` ou `opencode-go/hy-4-flash#high` — escolha livremente para implementação, testes, E2E e revisão.

## Onboarding obrigatório (delegue leitura/resumo a subagentes se quiser economizar contexto)
Leia ou mande um subagente (`opencode-go/hy-4-flash#high`) ler e resumir os documentos essenciais:
1. `AGENTS.md` (regras, divisão Antigravity vs. OpenCode, política de modelos e contrato de entrega)
2. `docs/plano-evolucao-v2.md` (especificação master das 5 ondas — **foco exclusivo na Onda 1**)
3. `docs/handoff-v4.0.md` (snapshot técnico da base `0.12.0-mvp1`)
4. `docs/gdd-keepie-uppie.md` (somente leitura! **NÃO edite o GDD** — ele está congelado até confirmação final)
5. `docs/spec-tecnica-publicacao.md` (requisitos técnicos de publicação HTML5 — atenção a idioma 100% EN e contraste/legibilidade)
6. `README.md` (scripts e estrutura)

## Estado de partida e restrições
- Base atual: `0.12.0-mvp1` (`F8`, controle por **toque direto na bola**).
- Branch principal: `main` → push dispara deploy automático no GitHub Pages (https://rigato.github.io/keepie-uppie/).
- **NÃO** reabra, faça merge ou delete o branch remoto `experiment/controle-linha` (`4cbe7bc`).
- **NÃO** edite `docs/gdd-keepie-uppie.md`.
- **NÃO** avance para a Onda 2 nem adicione assets PNG.
- Documentação/notas/commits em **português**; **100% do texto visível dentro do jogo em inglês**.

## Escopo fechado: Onda 1 (`0.12.1-dev` → label `W1 · 0.12.1-mvp1 · <sha>`)

Implemente todos os blocos abaixo (detalhes completos em `docs/plano-evolucao-v2.md`, §4 "Onda 1"):

1. **B1.1 — HUD e scrim adaptativos ao tema do capítulo (`C1–C6`):**
   - Em `src/game/chapter-themes.ts` (função/campos puros com interpolação em `blendThemes`), expor cores de UI legíveis tanto em capítulos claros (`C1–C3`) quanto escuros (`C4–C6`): scrim superior (`scrimColor`), texto principal (`hudInk`), texto secundário (`hudInkDim`), fundo/borda de placa (`hudPlate` / `hudPlateStroke`) e afins conforme necessário.
   - Em `src/scenes/PlayScene.ts`, substituir o `scrim` fixo (`PALETTE.bgSoft`) por um scrim que acompanha continuamente `themeAt(meters)` — acabando com a faixa cinza/leitosa no Espaço (`C5`) e Lenda (`C6`).
   - Atualizar `src/ui/hud.ts`, `src/ui/chapter-hud.ts`, `src/ui/stamina-bar.ts`, `streakText`, `paceText` e labels de pop (`BRONZE!`, `SILVER!`, `GOLD!`, etc.) para manter excelente contraste em temas claros e escuros.

2. **B1.2 — Eliminar sobreposição do HUD em 4–5 dígitos:**
   - No estado atual, `1720 m` encosta/atropela `STREAK 11 · ON FIRE · +5.0%`.
   - Reposicionar/dimensionar `altitudeValue` e o bloco central (`chapterHud` + `streakText` + `streakBar`) para que `1720 m` e `12450 m` convivam sem colisão com `STREAK 99 · ON FIRE · +5.0%` em 390×844 (e DPR 1).

3. **B1.3 — Tela de Game Over limpa:**
   - Em `PlayScene.ts`, hoje `overlay` fica em `depth 50` enquanto `Hud` (`altitude`, `best`, `coins`) fica em `depth 100` e continua vazando atrás do `GAME OVER`; além disso o banner do capítulo pode permanecer visível.
   - Garantir que `die()`/`showDeath()` oculte/limpe `Hud`, `ChapterHud` (incluindo banner e tweens ativos), `paceText` e demais indicadores de gameplay que não pertencem ao `GAME OVER`. `Title` e retry devem restaurar tudo normalmente.

4. **B1.4 — 100% Inglês in-game:**
   - Em `src/game/tuning.ts`, renomear `TUNING.chapters`:
     - 1: `STREET`
     - 2: `ROOFS`
     - 3: `SKY`
     - 4: `STRATOSPHERE`
     - 5: `SPACE`
     - 6: `LEGEND`
   - Em `src/ui/chapter-hud.ts`, trocar `'LENDA'` hardcoded por `'LEGEND'` (ou `chapter.name`).
   - Trocar `"Chutão"` por **`BANGER`** (`[CONFIRMAR]` — proposta pendente de aprovação pós-teste) em textos visíveis ao jogador:
     - `src/core/consumables.ts`: descrição de `POWER KICK` (`"Tap its icon in-game; your next kick becomes a full-power Banger."` ou equivalente natural em inglês).
     - `src/scenes/PlayScene.ts`: popup `CHUTÃO!` → `BANGER!` (verifique se há outros textos PT em `src/scenes/`, `src/ui/`, `src/game/`, `src/core/consumables.ts` e `src/objects/`).
   - Mantenha IDs internos (`chutao`) intactos para não quebrar saves existentes nem o schema de inventário/loadout!

5. **B1.5 — Unificar passo de interativos em `interactiveStepAt`:**
   - Em `src/core/interactive-spawner.ts`, usar `interactiveStepAt(meters)` de `src/core/chapters.ts` em vez de duplicar a curva localmente.
   - Atualizar/adicionar testes unitários garantindo consistência da curva.

6. **B1.6 — Versão, testes, verificação visual, release note e push:**
   - Atualizar `package.json` para `0.12.1-dev` e `src/game/build-info.ts` para `W1` / `0.12.1-mvp1` (preservando a lógica de `scripts/package.mjs`).
   - Atualizar testes unitários afetados (`tests/`) e `scripts/smoke.mjs` se algum texto/campo verificado mudar.
   - Criar nota em `docs/release/w1-hud-tema-ingles-e-fixes.md` resumindo as mudanças, decisões `[CONFIRMAR]` (como `BANGER`) e resultados dos gates.
   - Validar **todos** os gates (via subagente):
     - `npm run typecheck`
     - `npm test`
     - `npm run build`
     - `npm run test:e2e` (subindo `npm run preview` contra `dist/`)
   - Conferir visualmente via Playwright screenshots em 390×844 (com `?debug=1` desativado ou ignorando painel) pelo menos: Título, Loja, `C1 STREET` (140 m), `C5 SPACE` (1720 m com `STREAK 11 · ON FIRE · +5.0%`) e `GAME OVER` — confirmando zero sobreposição, bom contraste no escuro e 100% inglês.
   - Ao final, fazer `git add`, `git commit` (ex.: `feat(w1): HUD adaptativo ao tema, Game Over limpo e inglês 100%`) e **`git push origin main`**.

## Formato do relatório final
Ao terminar, entregue um resumo curto em português com:
- Lotes executados e qual modelo rodou cada subagente
- Resultado dos gates (typecheck, vitest, build, smoke E2E)
- Verificação visual (confirmação do C5 escuro, 4+ dígitos, Game Over e loja/título em inglês)
- SHA do commit publicado em `main`
- Lembrete dos itens `[CONFIRMAR]` para o usuário avaliar no GitHub Pages
```
