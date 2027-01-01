# Prompt de Handoff — Onda 3 (OpenChamber / OpenCode · Sessão Nova · Modo Econômico de Cota)

> **Atenção:** este prompt **mantém propositalmente** `opencode-go/deepseek-v4.1-flash#high` no orquestrador (e `opencode-go/hy4-flash#high` nos subagentes de leitura/gates/visão) para preservar a cota do OpenCode Go antes do reset de amanhã — **não** use `glm-5.3` nem modelos da Meta (`muse-ember-1.1`) nesta onda.

Copie o bloco abaixo e cole em uma **sessão nova do OpenChamber** configurada com **`opencode-go/deepseek-v4.1-flash#high`**:

```text
Você é o ORQUESTRADOR da Onda 3 de evolução do projeto Keepie-Uppie, rodando no **OpenChamber (sobre OpenCode)**, no repositório `/mnt/SSD-Secundario/Nextcloud/5-GameProjects/5-keepie-uppie`.

## Regra crítica de economia de tokens e modelos (OVERRIDE TEMPORÁRIO DA ONDA 3)
- A cota mensal do usuário reseta amanhã; **NÃO troque para `glm-5.3` hoje** (ignore temporariamente a referência a `glm-5.3` em `AGENTS.md`/`GEMINI.md` apenas nesta onda!).
- **Sessão principal (Orquestrador):** `opencode-go/deepseek-v4.1-flash#high` — **NÃO implemente código nem rode baterias de testes/exploração pesada diretamente nesta sessão.** Planeje lotes, delegue a subagentes, revise resumos e garanta commit + push.
- **Subagentes permitidos nesta onda (zero Meta — NÃO usar `muse-ember-1.1`):**
  - `opencode-go/hy4-flash#high` — **preferencial para exploração, leitura, mapeamento, gates, git e verificação visual (screenshots)**.
  - `opencode-go/deepseek-v4.1-flash#high` — implementação de código, lógica pura e testes unitários.

## Onboarding obrigatório (delegue leitura/resumo a `opencode-go/hy4-flash#high`)
1. `docs/plano-evolucao-v2.md` (**foco exclusivo na Onda 3 — `B3.0` a `B3.4`**)
2. `docs/direcao-de-arte.md` (paleta `Golden Hour Pelada` para o novo `GAME OVER` / badges / rank)
3. `docs/release/w2-core-feel-e-risco-recompensa.md` (estado entregue na Onda 2 / `5a968bf` / `0.12.2-mvp1`, incluindo `runStats`, `best-line`, `pop-contrast`)
4. `src/platform/storage.ts` (schema `SaveV1` atual e `sanitizeSave` aditivo)
5. `docs/gdd-keepie-uppie.md` (**somente leitura — NÃO edite o GDD!**)
6. `README.md` (comandos e scripts)

## Estado de partida e restrições
- Base atual: `0.12.2-mvp1` (`W2`, commit `5a968bf` em `main`, controle por **toque direto na bola**).
- Branch principal: `main` → push publica em https://rigato.github.io/keepie-uppie/.
- **NÃO** reabra/merge/delete o branch `experiment/controle-linha` (`4cbe7bc`).
- **NÃO** edite `docs/gdd-keepie-uppie.md`.
- **NÃO** avance para a Onda 4 (sem abas de loja, sem cosméticos, sem Desafio Diário, sem PNGs novos).
- Documentação/notas/commits em **português**; **100% do texto in-game em inglês**.
- Preserve a arquitetura: tuning em `src/game/tuning.ts`, lógica pura em `src/core/` com testes em `tests/`, entidades em `src/objects/` desacopladas de áudio/score/HUD, zoom ancorado em `contentAnchor`.

## Escopo fechado: Onda 3 (`0.12.3-dev` → label `W3 · 0.12.3-mvp1 · <sha>`)

Implemente todos os blocos abaixo (detalhes em `docs/plano-evolucao-v2.md`, §4 "Onda 3"):

0. **B3.0 — Tag `BEST` atrás do scrim superior (micro-fix da W2):**
   - Em `src/ui/best-line.ts` / `PlayScene.ts`, quando a linha física `BEST <N> m` estiver na faixa superior (`screenY < 145 u`), reduza suavemente a opacidade da placa/linha (ou posicione abaixo do scrim) para não atropelar o texto `BEST <N> m` do HUD.

1. **B3.1 — 3 missões rotativas persistentes (pool de 15) + Rank:**
   - Novo módulo puro `src/core/missions.ts` + `tests/missions.test.ts`.
   - Pool de **15 missões em inglês** (`mode: 'run'` numa run ou `'total'` acumuladas):
     1. Reach 200 m in one run (`+30`)
     2. Reach 400 m in one run (`+50`)
     3. Reach 750 m in one run (`+80`)
     4. Score 3 Perfects in one run (`+30`)
     5. Score 8 Perfects in one run (`+60`)
     6. Hit a 6+ Streak (`+35`)
     7. Hit a 12+ Streak (`+70`)
     8. Land 2 Clutch Kicks in one run (`+40`)
     9. Land 5 Clutch Kicks total (`+55`)
     10. Land 2 Volleys in one run (`+45`)
     11. Land 3 Bank Shots total (`+35`)
     12. Shatter 4 Breakables in one run (`+40`)
     13. Score 1 Goal (`+45`)
     14. Score 3 Goals total (`+80`)
     15. Collect 40 coins in one run (`+45`)
   - **3 slots ativos** sem duplicatas. Ao concluir durante a run: paga moedas (`totalCoins` / run) + `rankXp` (`RANK` sobe a cada `100 XP`, configurável em `TUNING.missions`), popup `MISSION CLEAR!` de alto contraste + SFX. As missões concluídas aparecem marcadas no `GAME OVER` e são substituídas por novas do pool para a próxima run.
   - Save aditivo em `src/platform/storage.ts`: adicionar `missions` (`active`, `completedCount`, `rankXp`, `nextSeed`) e `startChapter` opcional, com defaults seguros em `sanitizeSave` (saves antigos da `0.12.x` seguem 100% válidos).
   - Exibir `RANK <N>` discretamente no `TitleScene`.

2. **B3.2 — Redesign do `GAME OVER` (estilo `Golden Hour Pelada`, 100% EN, limpo):**
   - `dim` opaco (`alpha: 1`), zero HUD/banner vazando atrás (acima de HUD, `depth 120+`).
   - Hierarquia limpa em `540×1080` (sem sobreposição em `390×844`):
     1. Título `GAME OVER` (ou `NEW BEST!` dourado quando bater recorde).
     2. Altitude grande (`1720 m`) + delta emocional: **`NEW BEST! +<N> m`** ou **`<N> m from your best!`**.
     3. `+XX coins` (+ destaque se houve bônus de missão) + **3 micro-estatísticas da run** (`MAX STREAK` · `PERFECTS` · `CLUTCH`, alimentadas por `runStats` da W2).
     4. **1 barra de progresso** da próxima conquista (medalha do capítulo atual ou missão mais próxima).
     5. **Mini-lista compacta das 3 missões** (concluídas da run com check + progresso `X/Y` + `+coins`).
     6. Botão primário grande **`PLAY AGAIN`** (tocar nele ou `SPACE`/`ENTER` reinicia; preserve também compatibilidade com o clique central de retry no `smoke.mjs`!) + botão secundário **`SHOP`** com **badge coral/dourado** (`!`) quando `totalCoins >= minPrice` da loja (`60`).

3. **B3.3 — Start Checkpoint por medalha (`C1`, `C2`, `C3`):**
   - Helper puro `unlockedStartChapters(chaptersSave)` em `src/core/chapters.ts` (+ testes unitários):
     - `C1 · STREET` (`0 m`): sempre liberado.
     - `C2 · ROOFS` (`250 m`): liberado com qualquer medalha (`bronze`+) no `C1`.
     - `C3 · SKY` (`500 m`): liberado com qualquer medalha (`bronze`+) no `C2`.
   - No `TitleScene`, quando `C2` ou `C3` estiverem liberados, mostrar seletor compacto **`START: C1 · C2 · C3`** (somente os desbloqueados clicáveis; persiste no save).
   - Iniciar em checkpoint (`C2`/`C3`): `PlayScene` começa já em `chapter.start` com `startY`/`minY`/`meters`/`currentChapterId`/`fallSpeedLimit` (`difficultyStageAt`) e paleta/scrim já alinhados ao capítulo — **sem** conceder medalhas grátis dos capítulos pulados e **sem** disparar `CHAPTER COMPLETE` dos anteriores.

4. **B3.4 — Versão, testes, smoke, verificação visual, release note e push:**
   - Atualizar `package.json` / `package-lock.json` para `0.12.3-dev` e `src/game/build-info.ts` para `W3` / `0.12.3-mvp1`.
   - Testes unitários: `tests/missions.test.ts`, `tests/storage.test.ts` (save aditivo `missions`/`startChapter`) e testes de `unlockedStartChapters`.
   - Atualizar `scripts/smoke.mjs` se preciso (cobrindo também novo `GAME OVER` com `PLAY AGAIN`, badge `SHOP` e retry limpo!).
   - Rodar todos os gates (via subagente `opencode-go/hy4-flash#high`): `npm run typecheck`, `npm test`, `npm run build` e `npm run test:e2e` (contra `npm run preview`).
   - Verificação visual em `390×844` (com `DebugOverlay` parado/invisível, via `opencode-go/hy4-flash#high`):
     - Título com `RANK` + seletor `START: C1 · C2 · C3` (com `C1/C2` medalhados no save de teste)
     - Play iniciado em checkpoint `C2 · ROOFS` (`250 m`, paleta quente)
     - Linha física `BEST` sob o scrim superior (sem atropelar o `BEST` do HUD)
     - Novo `GAME OVER` completo (delta, 3 micro-stats, barra de progresso, 3 missões, `PLAY AGAIN`, `SHOP` com badge)
   - Criar nota em `docs/release/w3-missoes-gameover-e-checkpoint.md`.
   - Fazer `git add` (incluindo `docs/plano-evolucao-v2.md`, `docs/prompts/onda-3-openchamber.md`, e **também** `AGENTS.md`/`GEMINI.md` se já estavam modificados no repo — não reverta), `git commit` (ex.: `feat(w3): missoes rotativas, redesign Game Over e checkpoint C1-C3`) e **`git push origin main`**.

## Formato do relatório final
Entregue um resumo curto em português com:
- Lotes executados e qual modelo rodou cada subagente
- Resultado dos gates (`typecheck`, `vitest`, `build`, `smoke E2E`)
- Resumo da verificação visual
- SHA do commit publicado em `main`
- Itens `[CONFIRMAR]` / `[TESTE]` para o usuário avaliar no GitHub Pages
```
