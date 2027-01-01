# Prompt de Handoff — Onda 2 (OpenChamber / OpenCode · Sessão Nova)

Copie o bloco abaixo e cole em uma **sessão nova do OpenChamber** (rodando sobre OpenCode) configurada com **`opencode-go/deepseek-v4.1-flash#high`**.

```text
Você é o ORQUESTRADOR da Onda 2 de evolução do projeto Keepie-Uppie, rodando no **OpenChamber (sobre OpenCode)**, no repositório `/mnt/SSD-Secundario/Nextcloud/5-GameProjects/5-keepie-uppie`.

## Regra crítica de economia de tokens (Orquestrador)
- Esta sessão principal usa **`opencode-go/deepseek-v4.1-flash#high`**.
- **NÃO implemente código nem rode baterias de testes/exploração pesada diretamente nesta sessão.**
- Seu papel é: planejar lotes paralelizáveis com ownership claro de arquivos, **disparar subagentes**, revisar os resumos/diffs retornados, garantir gates verdes e coordenar o commit + push final (incluindo os docs criados/atualizados pelo Antigravity: `docs/direcao-de-arte.md`, `docs/plano-evolucao-v2.md` e `docs/prompts/onda-2-openchamber.md`).
- **Modelos permitidos para subagentes:**
  - `opencode-go/hy4-flash#high` — **preferencial para exploração, leitura e mapeamento** da codebase.
  - `opencode-go/deepseek-v4.1-flash#high` ou `opencode-go/hy4-flash#high` — escolha livremente para implementação, testes, E2E e revisão.

## Onboarding obrigatório (delegue leitura/resumo a um subagente `opencode-go/hy4-flash#high`)
Leia via subagente os documentos essenciais:
1. `AGENTS.md` (regras, divisão Antigravity vs. OpenChamber/OpenCode, política de modelos e contrato de entrega)
2. `docs/plano-evolucao-v2.md` (**foco exclusivo na Onda 2 — `B2.1` a `B2.8`**)
3. `docs/direcao-de-arte.md` (**guia oficial `Golden Hour Pelada` — paleta e specs de VFX/feedback da Onda 2**)
4. `docs/release/w1-hud-tema-ingles-e-fixes.md` (estado entregue na Onda 1 / `642274a` / `0.12.1-mvp1`)
5. `docs/handoff-v4.0.md` (mapa da codebase base)
6. `docs/gdd-keepie-uppie.md` (somente leitura! **NÃO edite o GDD** — está congelado até confirmação final)
7. `docs/spec-tecnica-publicacao.md` (requisitos HTML5: caminhos relativos, zero requests externos, 100% EN, DPR 1)
8. `README.md` (comandos e scripts)

## Estado de partida e restrições
- Base atual: `0.12.1-mvp1` (`W1`, commit `642274a` em `main`, controle por **toque direto na bola**).
- Push em `main` publica automaticamente em https://rigato.github.io/keepie-uppie/.
- **NÃO** reabra, faça merge ou delete o branch `experiment/controle-linha` (`4cbe7bc`).
- **NÃO** edite `docs/gdd-keepie-uppie.md`.
- **NÃO** avance para a Onda 3 nem adicione assets PNG.
- Documentação/notas/commits em **português**; **100% do texto in-game em inglês**.
- Mantenha a arquitetura: números de gameplay em `src/game/tuning.ts`, lógica pura em `src/core/` com testes em `tests/`, entidades em `src/objects/` sem acoplamento a áudio/score/HUD, zoom de conteúdo ancorado no centro (`contentAnchor`).

## Escopo fechado: Onda 2 (`0.12.2-dev` → label `W2 · 0.12.2-mvp1 · <sha>`)

Implemente todos os blocos abaixo (detalhes completos em `docs/plano-evolucao-v2.md`, §4 "Onda 2", e cores/VFX em `docs/direcao-de-arte.md`):

0. **B2.0 — Sumir completamente com a bola ao cair/morrer (bug da W1):**
   - Hoje `die()` congela a física quando `b.y - r > cameraY + height`, mas `ballView` (halo `glow` de `r + 18 = 48 u`) e `trail` continuam visíveis na borda inferior durante os `900 ms` antes do `GAME OVER`, parecendo que a bola ficou presa.
   - Em `die()` (`src/scenes/PlayScene.ts`), chamar `this.ballView.setVisible(false)` e ocultar/limpar todo `this.trail` imediatamente (além de auras/marcadores). Garantir no `showDeath()` zero resquício da bola (`dim` alpha 1 ou bola já oculta).

1. **B2.1 — Safeguard da estamina (Opção B):**
   - `TUNING.stamina.emergencySaveRatio = 0.7` (`[TESTE]`).
   - Em `src/core/stamina.ts`: `isEmergencySave(screenYRatio)` + suporte em `spendKick` para nunca bloquear chute quando a bola está em `screenYRatio >= 0.70`.
   - Se estiver em `exhausted` e salvar em emergência: chute sai normalmente sem resetar a recuperação em andamento, com popup `SAVE!` e áudio levemente distinto. Fora dessa faixa (`< 0.70`), manter comportamento atual.

2. **B2.2 — `CLUTCH!` nos últimos 20% da tela (80%–100%):**
   - Em `TUNING.clutch` (ex.: `zoneRatio: 0.80`, `bonusCoins: 1`, `extraHitStopMs: 25` `[TESTE]`).
   - Com a bola em queda (`vy > 0`) e `screenYRatio >= 0.80`: faixa/gradiente inferior quente (`coral` `0xff5a4e` / `amber` `0xff9a4d`) subindo ~140 u com alpha pulsante crescente + **1 SFX curto de tensão** ao entrar na zona (reseta quando a bola sobe, sem spam).
   - Chute nessa zona: popup `CLUTCH!` (alto contraste), burst dourado/creme, hit-stop extra curto, `+1` moeda (`×2` no Fever) e `runStats.clutchKicks += 1`. Combina com `SAVE!` e `PERFECT!`.

3. **B2.3 — `VOLLEY!` e `BANK!` (complementar ao toque, zero botões novos):**
   - Módulo puro `src/core/style-bonus.ts` + testes unitários (`windowMs: 900`, `volleyCoins: 2`, `bankCoins: 1` em `TUNING.style`).
   - Chute válido dentro da janela após contato com obstáculo (`barrier`, `bumper`, `ramp`, `rampDouble`, `breakable` refletido, `shutter`, etc.) → `VOLLEY!`, `+2` moedas (`×2` no Fever), SFX brilhante.
   - Chute válido dentro da janela após quique na parede lateral → `BANK!`, `+1` moeda (`×2` no Fever).
   - `VOLLEY!` tem prioridade sobre `BANK!`; cada rebote concede no máximo 1 bônus (consumido no chute).
   - Rastrear `runStats` em memória na `PlayScene`: `maxStreak`, `perfects`, `clutchKicks`, `volleys`, `bankShots`, `shatters`, `goals` (base pronta para a Onda 3, sem mudar o Game Over ainda).

4. **B2.4 — Fever espetacular (`ON FIRE!`) + escala musical pentatônica:**
   - Visual quente `Golden Hour Pelada`: rastro da bola em 3 tons (`cream` `0xfff4e0` → `gold` `0xf5c542` → `amber` `0xff9a4d`/`coral` `0xff5a4e`), aura dupla pulsante e vinheta lateral âmbar sutil (`alpha ~0.12–0.18`).
   - **Catarse no Fever:** durante os 8 s de Fever, **breakables comuns** (`variant !== 'reinforced'`, ou seja normal e `vault`) quebram com qualquer velocidade. Respeite o contrato de `objects/obstacles/` (não acoplar `breakable.ts` a áudio/score/HUD — passe flag `feverActive` ou resolva via `PlayScene`). `reinforced` mantém `2400`.
   - **Áudio musical (`src/core/music-scale.ts` + `src/fx/audio.ts`):** escala pentatônica maior `[1, 9/8, 5/4, 3/2, 5/3, 2]` — moedas coletadas em até `1200 ms` sobem de degrau (até +1 oitava) e resetam ao parar; chutes no streak sobem sutilmente o pitch até o `ON FIRE`.

5. **B2.5 — Feedback visual de "onde chutei" na bola (sem preview de mira):**
   - A cada chute válido, mostrar um anel/flash curto (`~180 ms`) em `cream`/`gold` no ponto exato do toque sobre a bola (clampado ao raio visual `ball.r` se o toque caiu fora do corpo visual na área de 75 u).
   - Não altere `angleRadius` nem a física do chute nesta onda.

6. **B2.6 — Linha física de `BEST` no mundo:**
   - Quando `save.bestMeters > 0`, renderizar linha horizontal dourada tracejada (`0xf5c542`) na altitude recorde (`startY - bestMeters * pxPerMeter`) com tag compacta `BEST <N> m`.
   - Ao cruzar para cima pela primeira vez na run: popup `NEW BEST!` + burst dourado + SFX de celebração (1× por run).

7. **B2.7 — Higiene pós-Onda 1:**
   - Garantir que **todo** `popLabel` (`BRONZE!`, `SILVER!`, `GOLD!`, `CLUTCH!`, `VOLLEY!`, `BANK!`, `BANGER!`, `SAVE!`, `NEW BEST!`) tenha alto contraste contra o regime claro/escuro do `themeAt(meters)` (corrigindo popup escuro em fundo escuro na transição de capítulo).
   - Remover os campos órfãos `startStepMeters`, `minStepMeters` e `stepAtMeters` de `TUNING.spawn` (após confirmar que não há referências em `src/`/`tests/`).

8. **B2.8 — Versão, testes, verificação visual, release note e push:**
   - Atualizar `package.json` / `package-lock.json` para `0.12.2-dev` e `src/game/build-info.ts` para `W2` / `0.12.2-mvp1`.
   - Adicionar testes unitários para: safeguard de estamina, zona `CLUTCH!`, `style-bonus.ts` (`VOLLEY!`/`BANK!`), escala pentatônica e quebra de breakable no Fever.
   - Atualizar `scripts/smoke.mjs` para cobrir também o safeguard de emergência da estamina (exaurida + bola em `y >= 70%` → chute liberado!).
   - Rodar gates completos: `npm run typecheck`, `npm test`, `npm run build` e `npm run test:e2e` (contra `npm run preview`).
   - Verificação visual em 390×844 (com `DebugOverlay` parado/invisível) de:
     - Zona `CLUTCH!` (pulso quente na borda inferior)
     - Fever ativo (rastro/aura quente + vinheta âmbar)
     - Marca de toque na bola
     - Linha física `BEST <N> m`
     - `C5 SPACE` com popup de alto contraste
   - Criar nota `docs/release/w2-core-feel-e-risco-recompensa.md`.
   - Fazer `git add` (incluindo `docs/direcao-de-arte.md`, `docs/plano-evolucao-v2.md` e `docs/prompts/onda-2-openchamber.md`), `git commit` (ex.: `feat(w2): safeguard estamina, CLUTCH, VOLLEY/BANK, Fever e linha BEST`) e **`git push origin main`**.

## Formato do relatório final
Entregue um resumo curto em português com:
- Lotes executados e qual modelo rodou cada subagente
- Resultado dos gates (`typecheck`, `vitest`, `build`, `smoke E2E`)
- Resumo da verificação visual
- SHA do commit publicado em `main`
- Itens `[CONFIRMAR]` / `[TESTE]` para o usuário sentir no celular
```
