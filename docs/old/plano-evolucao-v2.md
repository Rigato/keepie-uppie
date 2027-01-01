# Plano de Evolução v2 — Keepie-Uppie

| | |
|---|---|
| **Status** | Ativo — planejamento master em 5 ondas (1 onda por vez) |
| **Data** | 18/12/2026 |
| **Base de código** | `0.12.0-mvp1` (`F8`, controle por toque vigente; `main` em `8946b59`) |
| **Fluxo duplo** | **Antigravity (Gemini):** Planejador Master & Diretor/Criador de Arte · **OpenChamber (sobre OpenCode):** Orquestrador, Implementador de Código & Testador |
| **Idioma** | Documentos/prompts: **português** · Texto in-game: **100% inglês** |
| **GDD** | `docs/gdd-keepie-uppie.md` permanece **congelado** até todas as mudanças serem implementadas, testadas e confirmadas pelo usuário |

> **Regra de ouro:** nada aqui altera o GDD ainda. Quando uma onda for testada e aprovada no navegador/celular, consolidamos as decisões confirmadas no GDD.

---

## 1. Visão e Objetivo

Transformar o Keepie-Uppie de um **protótipo polido** em um **arcade altamente viciante e recorrente**, respeitando os pilares aprovados:

1. **O dedo é o pé** (toque direto na bola; sem preview de mira no jogo base).
2. **Ritmo de embaixadinha** (esperar a queda paga altura; fundo da tela é o grande golpe).
3. **Perturbar, nunca matar** (obstáculos criam recuperação; a única morte é a queda).
4. **Legibilidade radical** (todo evento se explica em < 1 s).
5. **Mecânicas novas complementam o toque** — nunca o substituem (experimento F9 de controle por linha permanece arquivado em `experiment/controle-linha`).

### Diretriz técnica de arte (Híbrida)
Decisão confirmada pelo usuário: **pipeline híbrido**:
- **Assets PNG estilizados (Antigravity):** bolas cosméticas, ícones da loja, silhuetas/elementos-chave de cenário por capítulo, badges/medalhas e capas dos portais.
- **Procedural no Phaser (OpenCode):** partículas, rastros dinâmicos, glow, hit-stop, feedback de impacto, UI/barras e transições de paleta.
- Atenção aos requisitos de `docs/spec-tecnica-publicacao.md`: build leve (meta ~5 MB inicial), caminhos relativos, zero requests externos, consistência visual (sem "IA crua").
- **Direção de arte específica:** **`Golden Hour Pelada` (Opção 1 — decidido em 18/12/2026)** — ilustração flat-shaded estilizada com contornos limpos azul-marinho escuro, paleta quente/nostálgica de futebol de rua brasileiro (âmbar, coral, terracota, verde-azulado profundo, creme), silhuetas laterais (lajes, caixas d'água, fios, pipas) que evoluem com a altitude (`STREET → ROOFS → SKY → STRATOSPHERE → SPACE → LEGEND`), preservando o centro do campo limpo e de alto contraste.

---

## 2. Política de Modelos e Execução

| Agente / Papel | Modelo | Responsabilidade |
|---|---|---|
| **Antigravity** (Planejador & Art Director) | Gemini (sessão Antigravity) | Specs, critérios de aceite, assets PNG híbridos, paletas/direção visual e prompts de handoff |
| **OpenChamber — Orquestrador** (sessão principal) | `opencode-go/glm-5.3#high` *(Plano B barato: `opencode-go/glm-5.3-flash#high`)* | Ler docs, quebrar onda em lotes, disparar subagentes, revisar, garantir commit/push final. **Não implementa, não roda testes e não vê imagem (`img=False`).** |
| **OpenChamber — Subagente `explorer` / `verifier`** | `opencode-go/hy4-flash#high` | Ler/mapear código, rodar gates/git e **verificação visual (screenshots)** |
| **OpenChamber — Subagente `coder`** | `opencode-go/deepseek-v4.1-flash#high` *(fallback: `glm-5.3-flash#high`)* | Implementar código, escrever testes unitários e atualizar smoke E2E |
| **OpenChamber — Subagente `debugger`** | `opencode-go/deepseek-v4.1-flash#max` | Reserva exclusiva para bugs difíceis / problemas complexos |

*(Restrição explícita: **não usar modelos da Meta**, como `muse-ember-1.1`.)*

**Cadência:** **1 onda por vez**. Cada onda termina com:
1. Gates verdes (`npm run typecheck`, `npm test`, `npm run build` e `npm run test:e2e`).
2. Nota de release em `docs/release/`.
3. Commit e push em `main` (publicação automática no GitHub Pages: https://rigato.github.io/keepie-uppie/).
4. Teste humano do usuário no navegador/celular antes de abrir a próxima onda.

---

## 3. Visão Geral das 5 Ondas

| Onda | Tema | Antigravity (antes) | OpenCode (execução) | Status |
|---|---|---|---|---|
| **Onda 1** | Correções rápidas, Legibilidade, Tema Escuro & Inglês 100% | Spec fechada + proposta de gíria para `Chutão` + prompt | Código, testes, smoke, release note, commit/push | **Concluída (`642274a`, `0.12.1-mvp1`)** |
| **Onda 2** | Core v2, Game Feel & Risco-Recompensa | Spec `B2.0–B2.8` + guia `docs/direcao-de-arte.md` + prompt | Safeguard de estamina, `CLUTCH!`, `VOLLEY!`/`BANK!`, Fever espetacular, marca de toque, linha `BEST`, áudio pentatônico | **Concluída (`5a968bf`, `0.12.2-mvp1`)** |
| **Onda 3** | Gancho de "Só Mais Uma Run" | Spec `B3.0–B3.4` (15 missões, Game Over, checkpoint) + prompt | Missões rotativas, rank, redesign Game Over, Start Checkpoint `C1–C3`, badge `SHOP` | **Concluída (`94e80b4`, `0.12.3-mvp1`)** |
| **Onda 4** | Retenção de Longo Prazo (Cosméticos & Diário) | 6 PNGs bolas (`Golden Hour Pelada`) + spec `B4.0–B4.5` + prompt | Fix altitude checkpoint, loja `GEAR`/`BOOSTS`, bolas/rastros, Desafio Diário | **Concluída (`b9bea2c`, `0.13.0-mvp1`)** |
| **Onda 5** | Identidade Visual Completa & Pré-Portais | Guia + sprites PNG (pássaro/pipa/cenário) + capa `1920×1080` + capas portais | Integração visual por capítulo, linha de morte pulsante, acabamento desktop 16:9 e pacote final | **Arte em geração** |

---

## 4. Especificação Detalhada por Onda

### Onda 1 — Correções Rápidas, Legibilidade, Tema Escuro e Inglês 100%
**Versão alvo:** `0.12.1-dev` (empacotamento `0.12.1-mvp1`; label `W1 · 0.12.1-mvp1 · <sha>`).
**Sem assets PNG novos** — 100% código, layout, testes e higiene técnica.

#### Problemas reais identificados nos screenshots e no código da `0.12.0`
1. **Scrim superior e cores do HUD não acompanham temas escuros (`C4–C6`):**
   - `PlayScene.ts` desenha o `scrim` superior com `PALETTE.bgSoft` fixo (claro), lavando o céu escuro no Espaço (`C5`) e derrubando o contraste.
   - `Hud` (`src/ui/hud.ts`), `ChapterHud` (`src/ui/chapter-hud.ts`), `StaminaBar` (`src/ui/stamina-bar.ts`), `streakText` e labels de pop (`BRONZE!`, `FASTER FALLS`) usam cores fixas para fundo claro.
2. **Sobreposição no HUD em 4 dígitos:**
   - Em `1720 m` (C5), o `"m"` de `ALTITUDE` encosta/atropela o início de `STREAK 11 · ON FIRE · +5.0%`.
3. **HUD vazando atrás da tela de Game Over:**
   - O overlay de `GAME OVER` está em `depth 50`, enquanto `Hud` (`altitude`, `best`, `coins`) está em `depth 100` e não é escondido em `die()`.
   - O banner de capítulo também pode permanecer visível por cima do `GAME OVER`.
4. **Idioma misturado (quebra regra EN-only in-game):**
   - Nomes de capítulo em `src/game/tuning.ts` estão em PT (`RUA`, `TELHADOS`, `CÉU`, `ESTRATOSFERA`, `ESPAÇO`, `LENDA`).
   - `src/core/consumables.ts` usa `"Chutão"` na descrição de `POWER KICK`.
   - `src/ui/chapter-hud.ts` usa `LENDA` hardcoded.
5. **Curva de interativos duplicada em `interactive-spawner.ts`:**
   - `src/core/interactive-spawner.ts` calcula o passo com `startStepMeters`/`minStepMeters` próprios em vez de chamar `interactiveStepAt(meters)` de `src/core/chapters.ts`.

#### Escopo exato da Onda 1 (Critérios de Aceite / Blocos)
- **B1.1 — HUD e scrim adaptativos ao tema do capítulo:**
  - `ChapterTheme` (ou helper puro em `src/game/chapter-themes.ts`) passa a derivar/expor cores de UI com bom contraste para capítulos claros (`C1–C3`) e escuros (`C4–C6`): ex. `scrimColor`, `hudInk`, `hudInkDim`, `hudPlate`, `hudPlateStroke`.
  - O `scrim` superior do `PlayScene` transiciona suavemente junto com `themeAt(meters)` (sem faixa leitosa no Espaço).
  - `Hud`, `ChapterHud`, `StaminaBar`, `streakText` e popups respeitam o contraste do tema (claro em `C1–C3`, escuro em `C4–C6`, mantendo `accent` legível).
- **B1.2 — Sem sobreposição do HUD até 99999 m:**
  - Reposicionar/dimensionar `altitudeValue` e bloco central (`chapterHud` + `streakText` + `streakBar`) para que `1720 m` e `12450 m` tenham folga visual clara mesmo com `STREAK 99 · ON FIRE · +5.0%`.
  - Verificar visualmente via Playwright/screenshot em `C1` (140 m), `C3` (680 m) e `C5` (1720 m).
- **B1.3 — Game Over limpo:**
  - Ao entrar em `showDeath()` / `die()`, esconder `Hud` (altitude, best, coins), `ChapterHud` (incluindo banner/tweens ativos) e qualquer indicador de gameplay que esteja em `depth >= 50` (ou elevar o overlay de morte / ocultar seletivamente — manter `pause`/debug coerente).
  - `TitleScene` e `PlayScene` (retry) continuam restaurando tudo normalmente.
- **B1.4 — 100% Inglês in-game:**
  - Renomear capítulos em `TUNING.chapters`:
    - 1: `STREET`
    - 2: `ROOFS`
    - 3: `SKY`
    - 4: `STRATOSPHERE`
    - 5: `SPACE`
    - 6: `LEGEND`
  - Garantir que `ChapterHud` mostre `LEGEND` (não `LENDA`) e verificar ausência de strings PT em `src/scenes/`, `src/ui/`, `src/core/consumables.ts` e `src/game/` (textos renderizados).
  - Substituir `"Chutão"` em `CONSUMABLES.chutao.description` e textos in-game (`showChutao()` em `PlayScene.ts` — conferir se aparece `CHUTÃO!`).
    - **Proposta `[CONFIRMAR]`:** **`BANGER`** (gíria global de futebol para uma pancada épica: *"your next kick becomes a full-power Banger"* / popup `BANGER!`). Alternativas para o usuário opinar depois do teste: `BIG BOOT`, `ROCKET KICK`, `THUNDERBOOT`.
- **B1.5 — Unificar passo de interativos em `interactiveStepAt`:**
  - `src/core/interactive-spawner.ts` passa a usar `interactiveStepAt(meters)` de `src/core/chapters.ts`.
  - Atualizar/garantir testes unitários cobrindo a curva de `interactive-spawner.ts`.
- **B1.6 — Versão, smoke, build e publicação:**
  - Atualizar `package.json` (`0.12.1-dev`) e `src/game/build-info.ts` (`W1` / `0.12.1-mvp1`, mantendo compatibilidade com `scripts/package.mjs`).
  - Atualizar `scripts/smoke.mjs` se algum texto/seletor mudar (ex.: `CHUTÃO!` → `BANGER!`, `LENDA` → `LEGEND`), preservando cobertura completa.
  - Criar nota em `docs/release/w1-hud-tema-ingles-e-fixes.md`.
  - Rodar gates (`npm run typecheck`, `npm test`, `npm run build`, `npm run test:e2e`), fazer **commit e push em `main`**.

#### Fora do escopo da Onda 1 (não mexer!)
- Não alterar física do chute, estamina, `CLUTCH!`, missões, loja nova, cosméticos ou `docs/gdd-keepie-uppie.md`.
- Não gerar nem adicionar PNGs ainda.
- Não mexer no branch `experiment/controle-linha`.

---

### Onda 2 — Core v2, Game Feel & Risco-Recompensa
**Versão alvo:** `0.12.2-dev` (empacotamento `0.12.2-mvp1`; label `W2 · 0.12.2-mvp1 · <sha>`).
**Sem assets PNG novos** — 100% mecânica, VFX procedurais (`docs/direcao-de-arte.md`), áudio WebAudio, lógica pura e testes.

#### Escopo exato da Onda 2 (Critérios de Aceite / Blocos)
- **B2.0 — Zero resquício da bola ao cair/morrer (bug reportado no teste da W1):**
  - Na `0.12.1`, ao cruzar a linha de morte (`b.y - r > cameraY + height`), `die()` para a física imediatamente, mas mantém `this.ballView` (que tem halo `glow` de `r + 18 = 48 u`) e `this.trail` visíveis por `900 ms` até `showDeath()` — parecendo que a bola ficou presa na borda inferior.
  - Em `die()` (`src/scenes/PlayScene.ts`), esconder imediatamente `this.ballView.setVisible(false)` e limpar/ocultar todo `this.trail` (além de auras/marcadores), mantendo apenas som/shake/delay até o `GAME OVER`.
  - No `showDeath()`, usar `dim` totalmente opaco (`alpha: 1`) ou garantir zero silhueta da bola atrás do overlay.
- **B2.1 — Safeguard da estamina (Decisão B confirmada):**
  - Em `src/game/tuning.ts`: `stamina.emergencySaveRatio: 0.7` (`[TESTE]`).
  - Em `src/core/stamina.ts`: helper puro `isEmergencySave(screenYRatio)` e suporte em `spendKick` (ou método dedicado) para que chutes com a bola em **`screenYRatio >= 0.70`** (abaixo de 70% da tela visível) **nunca sejam bloqueados** por `exhausted`.
  - Se a barra estiver esgotada e o jogador chutar em emergência: o chute acontece normalmente, **sem** resetar a recuperação em andamento, com popup curto **`SAVE!`** e áudio levemente abafado/distinto.
  - Fora da zona de emergência (`< 70%`), o comportamento da estamina permanece exatamente igual.
- **B2.2 — `CLUTCH!` nos últimos 20% da tela (80%–100%):**
  - Zona de risco: `screenYRatio >= 0.80` com bola em queda (`vy > 0`), calibrada em `TUNING.clutch`.
  - Feedback de antecipação: **faixa/gradiente quente na borda inferior** (`coral`/`amber` de `docs/direcao-de-arte.md`) que pulsa e sobe de intensidade conforme a bola se aproxima da linha de morte + **1 SFX curto de tensão** ao entrar na zona (sem spam; reseta quando a bola sobe).
  - Ao chutar dentro da zona `CLUTCH!`:
    - Popup **`CLUTCH!`** em cor quente de alto contraste + burst de faíscas douradas/creme.
    - Hit-stop extra curto (`+25 ms` `[TESTE]`).
    - **`+1` moeda bônus** (`×2` no Fever).
    - Incrementa `runStats.clutchKicks` (armazenado em memória na `PlayScene` para a Onda 3).
  - Pode combinar com `SAVE!` e `PERFECT!`.
- **B2.3 — `VOLLEY!` e `BANK!` (complementar ao toque, zero botões novos):**
  - Lógica pura em `src/core/style-bonus.ts` (com testes unitários).
  - Janela padrão: `900 ms` (`TUNING.style.windowMs` `[TESTE]`).
  - **`VOLLEY!`**: chute válido logo após contato com **obstáculo** (`barrier`, `bumper`, `ramp`, `rampDouble`, `breakable` refletido, `shutter`, etc.) → popup `VOLLEY!`, **`+2` moedas** (`×2` no Fever), SFX brilhante.
  - **`BANK!`**: chute válido logo após quique em **parede lateral** → popup `BANK!`, **`+1` moeda** (`×2` no Fever).
  - Prioridade se ambos estiverem ativos: `VOLLEY!` vence `BANK!`. Cada rebote só concede 1 bônus (consumido ao chutar).
  - Rastrear `runStats` em memória na `PlayScene`: `maxStreak`, `perfects`, `clutchKicks`, `volleys`, `bankShots`, `shatters`, `goals` (pronto para a Onda 3).
- **B2.4 — Fever espetacular (`ON FIRE!`) + áudio musical pentatônico:**
  - **Visual quente (`Golden Hour Pelada`):** durante os 8 s de Fever, rastro da bola com tons `cream`/`gold`/`amber`/`coral`, aura dupla pulsante e vinheta lateral âmbar sutil nas bordas da tela (`alpha ~0.12–0.18`).
  - **Quebra catártica no Fever:** durante o Fever, **breakables comuns** (`variant !== 'reinforced'`, i.e., normal e `vault`) **quebram com qualquer velocidade** (passar `feverActive` como opção para `contact()` ou resolver na cena sem acoplar `breakable.ts` a áudio/score/HUD). Breakable `reinforced` continua exigindo velocidade alta (`2400`).
  - **Áudio musical (WebAudio, zero assets):** criar helper puro `src/core/music-scale.ts` (ou dentro de `src/fx/audio.ts` com testes unitários) retornando multiplicadores de pitch em **escala pentatônica maior** (`[1, 9/8, 5/4, 3/2, 5/3, 2]`):
    - **Moedas em sequência:** cada moeda coletada em até `1200 ms` sobe um degrau da escala (até +1 oitava), resetando ao ficar sem coletar.
    - **Chutes no streak:** leve subida musical de pitch conforme o streak cresce (teto suave).
- **B2.5 — Feedback visual de "onde bati" na bola (sem preview de mira!):**
  - Ao chutar (normal/Banger/emergência), desenhar por `~180 ms` um **anel/flash curto em `cream`/`gold`** no ponto exato do toque sobre a bola (clampado ao raio visual `ball.r` se o dedo tocou na área generosa de 75 u fora da bola).
  - Não alterar `angleRadius` nem a física do chute nesta onda — deixar calibração `[CONFIRMAR]` após o usuário testar no celular com a marca visual.
- **B2.6 — Linha física de `BEST` no mundo:**
  - Quando `save.bestMeters > 0`, desenhar uma **linha horizontal dourada tracejada** (`0xf5c542`) na altitude exata do recorde (`startY - bestMeters * pxPerMeter`) com tag compacta `BEST <N> m`.
  - Ao cruzar para cima pela primeira vez na run (quando `save.bestMeters > 0`): popup **`NEW BEST!`** + burst de confete/faíscas douradas + som de celebração (1× por run).
- **B2.7 — Higiene pós-Onda 1:**
  - Garantir que `popLabel` (`BRONZE!`, `SILVER!`, `GOLD!`, `CLUTCH!`, `VOLLEY!`, `BANK!`, `BANGER!`, `SAVE!`, `NEW BEST!`) use cor com bom contraste contra o tema atual (`themeAt(meters)`), corrigindo o caso de `BRONZE!` escuro sumindo sobre céu escuro em transição.
  - Remover os campos órfãos `startStepMeters`, `minStepMeters` e `stepAtMeters` de `TUNING.spawn` (confirmar antes que não há referências em `src/`/`tests/`).
- **B2.8 — Versão, testes, verificação visual, release note e push:**
  - Atualizar `package.json` / `package-lock.json` para `0.12.2-dev` e `src/game/build-info.ts` para `W2` / `0.12.2-mvp1`.
  - Testes unitários novos/atualizados cobrindo: safeguard de estamina, `CLUTCH!`, `style-bonus.ts` (`VOLLEY!`/`BANK!`), escala pentatônica e quebra de breakable no Fever.
  - Atualizar `scripts/smoke.mjs` para incluir regressão do safeguard de emergência (bola em `y >= 70%` com estamina exaurida ainda aceita chute!).
  - Verificação visual em 390×844 (pulso `CLUTCH!`, Fever ativo com rastro quente, marca de toque na bola, linha física `BEST`, popup de alto contraste no `C5 SPACE`).
  - Criar nota em `docs/release/w2-core-feel-e-risco-recompensa.md`.
  - Gates verdes (`typecheck`, `test`, `build`, `test:e2e`), commit e **`git push origin main`**.

#### Fora do escopo da Onda 2 (não mexer!)
- Não implementar missões, redesign do `GAME OVER`, Start Checkpoint, abas de loja, cosméticos ou Desafio Diário (Ondas 3 e 4).
- Não adicionar PNGs ainda.
- Não editar `docs/gdd-keepie-uppie.md` nem mexer no branch `experiment/controle-linha`.

---

### Onda 3 — Gancho de "Só Mais Uma Run"
**Versão alvo:** `0.12.3-dev` (empacotamento `0.12.3-mvp1`; label `W3 · 0.12.3-mvp1 · <sha>`).
**Sem assets PNG novos** — 100% lógica pura (`src/core/missions.ts`), save aditivo, redesign de UI (`GAME OVER` + `TitleScene` checkpoint) e testes.

#### Escopo exato da Onda 3 (Critérios de Aceite / Blocos)
- **B3.0 — Ajuste rápido da tag `BEST` atrás do scrim superior (visto no screenshot da W2):**
  - Em `src/ui/best-line.ts` / `PlayScene.ts`, quando a linha física `BEST <N> m` sobe para perto do topo (`screenY < 145 u`), reduzir alpha suavemente (ou garantir que fique atrás do scrim/HUD) para a placa `BEST 150 m` não sobrepor o texto `BEST 150 m` do HUD.
- **B3.1 — 3 missões rotativas persistentes (pool de 15) + Rank:**
  - Novo módulo puro `src/core/missions.ts` com testes unitários (`tests/missions.test.ts`).
  - Pool de **15 missões em inglês** (`mode: 'run'` numa única run ou `'total'` acumuladas), cobrindo altitude, perfects, streak, clutch kicks, volleys, bank shots, breakables quebrados, gols e moedas.
  - **3 slots ativos** sem repetição de `id`. Ao completar: paga moedas (`+30..+80`) + `rankXp` (`RANK` sobe a cada `100 XP` / ~2–3 missões) e dispara popup **`MISSION CLEAR!`** em jogo (com alto contraste, sem cobrir a bola). Missões concluídas são substituídas por novas do pool na transição pós-run (visíveis no `GAME OVER` como concluídas primeiro!).
  - Persistência aditiva em `SaveV1` (`src/platform/storage.ts`): `missions` (`active`, `completedCount`, `rankXp`, `nextSeed`) e `startChapter` opcional, com defaults seguros em `sanitizeSave` (saves antigos da `0.12.x` não perdem nada).
  - Mostrar `RANK <N>` discretamente no `TitleScene`.
- **B3.2 — Redesign do `GAME OVER` (estética `Golden Hour Pelada`, 100% EN, limpo):**
  - Fundo `dim` opaco (`alpha: 1`), zero HUD/banner vazando atrás.
  - Hierarquia vertical limpa em `540×1080` (sem sobreposição em `390×844`):
    1. Título `GAME OVER` (ou **`NEW BEST!`** dourado se bateu recorde).
    2. Altitude grande (`1720 m`) + **delta emocional**: `NEW BEST! +<N> m` ou `<N> m from your best!`.
    3. `+XX coins` (discriminando bônus de missões se houver) + **3 micro-estatísticas da run** em linha/cards compactos (`MAX STREAK` · `PERFECTS` · `CLUTCH`, usando `runStats` da W2).
    4. **1 barra de progresso da próxima conquista** (medalha do capítulo atual ou missão mais próxima).
    5. **Mini-lista das 3 missões** (concluídas da run marcadas com check + progresso `X/Y` + recompensa `+coins`).
    6. Botão primário grande **`PLAY AGAIN`** (tocar nele ou `SPACE`/`ENTER` reinicia) + botão secundário **`SHOP`** com **badge coral/dourado (`!`)** quando `totalCoins >= minPrice` (menor preço da loja, hoje `60`).
- **B3.3 — Start Checkpoint por medalha (`C1`, `C2`, `C3`):**
  - Helper puro em `src/core/chapters.ts`: `unlockedStartChapters(chaptersSave)`:
    - `C1 · STREET` (`0 m`): sempre liberado.
    - `C2 · ROOFS` (`250 m`): libera com qualquer medalha (`bronze`+) no `C1`.
    - `C3 · SKY` (`500 m`): libera com qualquer medalha (`bronze`+) no `C2`.
  - No `TitleScene`, quando `C2` ou `C3` estiverem liberados, exibir seletor compacto **`START: C1 · C2 · C3`** (somente botões liberados clicáveis; persiste escolha no save).
  - Ao iniciar em checkpoint (`C2`/`C3`): `PlayScene` inicia na altitude `chapter.start` com `startY`/`minY`/`meters`/`currentChapterId`/`fallSpeedLimit` (`difficultyStageAt`) e paleta/scrim já alinhados ao capítulo — **sem** dar medalha gratuita de capítulos pulados e **sem** disparar `CHAPTER COMPLETE` dos anteriores. `[CONFIRMAR]` regra de medalha mínima (`bronze` vs `silver`/`gold`) e contagem para `bestMeters` (default: conta normalmente se passar do checkpoint).
- **B3.4 — Versão, testes, smoke E2E, verificação visual, release e push:**
  - `package.json` / `package-lock.json` → `0.12.3-dev`; `src/game/build-info.ts` → `W3` / `0.12.3-mvp1`.
  - Testes unitários novos/atualizados em `tests/missions.test.ts`, `tests/storage.test.ts` e testes de checkpoint em `chapters`.
  - `scripts/smoke.mjs` atualizado e verde (cobrindo o novo `GAME OVER` com `PLAY AGAIN`, badge `SHOP` e retry limpo!).
  - Verificação visual em `390×844` (`DebugOverlay` parado): Título (`RANK` + `START: C1 · C2 · C3`), Play iniciado no checkpoint `C2 ROOFS` (`250 m`), linha `BEST` passando atrás do topo sem atropelar HUD e novo `GAME OVER` completo (delta + 3 micro-stats + barra + missões + `PLAY AGAIN` + badge `SHOP`).
  - Nota em `docs/release/w3-missoes-gameover-e-checkpoint.md`.
  - Gates verdes (`typecheck`, `test`, `build`, `test:e2e`), commit e **`git push origin main`**.

#### Fora do escopo da Onda 3 (não mexer!)
- Não implementar abas de loja `GEAR`/`BOOSTS`, bolas cosméticas nem Desafio Diário (Onda 4).
- Não adicionar PNGs ainda.
- Não editar `docs/gdd-keepie-uppie.md` nem mexer no branch `experiment/controle-linha`.

---

### Onda 4 — Retenção de Longo Prazo (Cosméticos & Desafio Diário)
**Versão alvo:** `0.13.0-dev` (empacotamento `0.13.0-mvp1`; label `W4 · 0.13.0-mvp1 · <sha>`).
**Primeira onda com assets PNG híbridos** (após aprovação do usuário do concept sheet de bolas `Golden Hour Pelada` produzido pelo Antigravity!).

#### Escopo planejado (Blocos `B4.0–B4.5`)
- **B4.0 — Higiene rápida pós-Onda 3:**
  - Missões de altitude (`reach_200m`, `reach_400m`, `reach_750m`) passam a medir **ganho dentro da run** (`meters - startOffset`), evitando conclusão instantânea ao nascer em checkpoint `C2`/`C3`. *(Manter `[TESTE]` para recalibrar distâncias se parecerem fáceis no playtest.)*
  - `"Score 1 Goal"` padronizada como `mode: 'run'` (funcionalmente igual a `total` para 1 gol, mais limpo ao lado de `"Score 3 Goals total"`).
- **B4.1 — Loja em 2 abas (`GEAR` vs `BOOSTS`):**
  - `BOOSTS`: os 4 consumíveis atuais (`SAFETY NET`, `MAGNET`, `POWER KICK`, `STREAK SAVER`) e loadout de 3 slots.
  - `GEAR`: **sink permanente de moedas** — coleção de **7 bolas** (`CLASSIC` procedural grátis + 6 PNGs aprovados abaixo) e **5 rastros procedurais**:
    - Bolas (`public/assets/balls/*.png`, `192×192` RGBA transparente, ~319 KB total):
      - `classic` — `CLASSIC` (`0`, procedural atual)
      - `street_beat` — `STREET BEAT` (`200`, `./assets/balls/street_beat.png`)
      - `golden_sunset` — `GOLDEN SUNSET` (`350`, `./assets/balls/golden_sunset.png`)
      - `fireball` — `FIREBALL` (`500`, `./assets/balls/fireball.png`)
      - `retro_70s` — `RETRO 70S` (`650`, `./assets/balls/retro_70s.png`)
      - `cosmic_orb` — `COSMIC ORB` (`900`, `./assets/balls/cosmic_orb.png`)
      - `legend_gold` — `LEGEND GOLD` (`1500`, `./assets/balls/legend_gold.png`)
    - Rastros procedurais (`[CONFIRMAR]` nomes/preços):
      - `classic` — `CLASSIC` (`0`)
      - `chalk` — `CHALK DUST` (`150`)
      - `sparks` — `SPARKS` (`300`)
      - `sunset` — `SUNSET RIBBON` (`450`)
      - `stardust` — `STARDUST` (`700`)
  - Comprar desbloqueia para sempre; equipar aplica imediatamente no `TitleScene` e na `PlayScene`. Badge `!` do `SHOP` no `GAME OVER` considera o menor item comprável ainda não possuído (entre consumíveis ou `GEAR`).
- **B4.2 — Integração híbrida das 6 bolas PNG (`Golden Hour Pelada`):**
  - Assets já exportados e aprovados em `public/assets/balls/` (caminhos **relativos** `./assets/balls/<id>.png` — compatível com GitHub Pages e ZIP de portais!).
  - `src/ui/ball.ts`: manter a bola procedural (`classic`) e suportar textura PNG carregada no boot/preload (com fallback seguro para `classic` se falhar), **mantendo rotação livre**, `touchMark`, `Fever` e `contentAnchor`.
- **B4.3 — Desafio Diário (`N15`):**
  - Novo módulo puro `src/core/daily.ts` (seed determinística baseada em `YYYY-MM-DD`, zero backend!).
  - **5 modificadores rotativos**: `LOW GRAVITY` (gravidade ×0,8), `GLASS WORLD` (maior peso de breakables/vaults), `DOUBLE GOALS` (gols mais frequentes), `MEGA CLUTCH` (CLUTCH ×3 moedas), `TURBO FALLS` (queda mais rápida desde o início).
  - Botão compacto `DAILY` no `TitleScene` mostrando o modificador do dia + melhor score local do dia + botão `COPY SCORE` (`"Keepie-Uppie Daily 2026-12-18 · 640 m · GLASS WORLD"`).
- **B4.4 — Save aditivo (`SaveV1`):**
  - Adicionar `unlockedBalls`, `equippedBall`, `unlockedTrails`, `equippedTrail` e `dailyBest` (`{ date, meters, modifierId }`), todos sanitizados com defaults seguros (saves antigos `0.12.x` seguem 100% válidos).
- **B4.5 — Versão, testes, smoke, verificação visual, release note e push:**
  - `package.json` / `package-lock.json` → `0.13.0-dev`; `src/game/build-info.ts` → `W4` / `0.13.0-mvp1`.
  - Testes unitários em `tests/cosmetics.test.ts`, `tests/daily.test.ts`, `tests/missions.test.ts` (ganho relativo) e `tests/storage.test.ts`.
  - Smoke E2E atualizado e verde + verificação de `npm run package` (caminhos relativos e tamanho total leve).

---

### Onda 5 — Identidade Visual Completa & Pré-Portais
**Versão alvo:** `0.14.0-dev` (empacotamento `0.14.0-mvp1`; label `W5 · 0.14.0-mvp1 · <sha>`).
**Objetivo:** elevar o cenário, pássaros, linha de morte e apresentação desktop ao nível das bolas e do `GAME OVER` — seguindo 100% **`Golden Hour Pelada`**, mantendo o ZIP bem abaixo da meta de `5 MB` (atualmente apenas `0,70 MB`!).

#### Escopo planejado (Blocos `B5.0–B5.4`)
- **B5.0 — Higiene rápida pós-Onda 4:** melhorar contraste das prévias de rastros claros (`CHALK DUST`, `SUNSET RIBBON`) nos cards da aba `GEAR/TRAILS` na loja.
- **B5.1 — Mundo vivo `Golden Hour Pelada` (sprites híbridos + silhuetas procedurais):**
  - Integrar sprites PNG transparentes aprovados pelo Antigravity em `public/assets/props/` (pássaro expressivo, pipa/`kite`, caixa d'água, satélite) com fallback procedural.
  - Evoluir `src/ui/parallax.ts` com **silhuetas laterais temáticas** por capítulo (mantendo o centro limpo!): `C1 STREET` (lajes, postes, fios, pipas) → `C2 ROOFS` (telhados terracota, caixas d'água, antenas) → `C3 SKY` (nuvens quentes estilizadas em camadas) → `C4 STRATOSPHERE` (balões/satélites + estrelas) → `C5 SPACE` (planeta anelado/cometas/nebulosa sutil) → `C6 LEGEND` (cosmos dourado).
  - Substituir o visual "peixe/seta" dos pássaros pelo pássaro expressivo (espelhado conforme direção e com leve animação de bater de asas/tilt).
- **B5.2 — Linha de morte pulsante + apresentação desktop 16:9:**
  - Dar presença real à linha de morte na borda inferior (glow quente coral/âmbar + pulso conforme `ball` se aproxima), sem competir com a barra de consumíveis.
  - Em telas desktop `16:9` (ex.: `1280×720`, `1920×1080` nos portais CrazyGames/Playgama), garantir fundo externo harmonioso com o tema atual (`body`/canvas backdrop), sem barras azuis genéricas desconexas do modo `SPACE`/`GAME OVER`.
- **B5.3 — Kit de loja/portais em `store/` (fora do ZIP do jogo):**
  - Capas oficiais `Golden Hour Pelada` geradas/ajustadas pelo Antigravity (`1920×1080`, `800×1200`, `800×800`), seguindo `docs/spec-tecnica-publicacao.md` §8 (sem texto extra além do título, sem "Play now"/"New").
  - Nota de checklist de publicação (`docs/release/w5-arte-final-e-pre-portais.md`) + `npm run package` final com hash/manifest conferidos.
- **B5.4 — Pós-Onda 5 (após teste humano no celular):**
  - Atualizar `docs/gdd-keepie-uppie.md` consolidando tudo o que foi testado e aprovado nas Ondas 1–5 (cumprindo a regra de GDD congelado durante evolução!).
  - Próxima fase (fora da v2): integrar SDKs reais (Bridge Playgama / CrazyGames Data Module) para publicação.

---

## 5. Registro de Decisões

### Decidido pelo usuário (18/12/2026)
- **Ferramenta de implementação:** **OpenChamber** (rodando sobre OpenCode).
- **Direção de arte:** **`Golden Hour Pelada` (Opção 1)** — ilustração flat-shaded com contornos escuros, paleta quente de rua brasileira evoluindo até o espaço.
- **Fluxo duplo:** Antigravity = Planejador Master & Art Director; OpenChamber/OpenCode = Orquestrador/Implementador/Testador.
- **Modelos OpenChamber/OpenCode:** orquestrador `opencode-go/glm-5.3#high` (Plano B barato: `opencode-go/glm-5.3-flash#high`); `explorer`/`verifier` em `opencode-go/hy4-flash#high`; `coder` em `opencode-go/deepseek-v4.1-flash#high` (fallback `glm-5.3-flash#high`); `debugger` em `opencode-go/deepseek-v4.1-flash#max`. **Sem modelos da Meta** (`muse-ember-1.1`).
- **Pipeline de arte:** híbrido (PNG estilizado + procedural Phaser).
- **Estamina:** Opção B — manter a barra, com safeguard de emergência que nunca bloqueia chute abaixo de 70% da tela.
- **Cadência:** 1 onda por vez, com commit + push em `main` ao fim de cada onda.
- **Idioma:** documentação/prompts em PT; jogo 100% em EN.
- **GDD:** congelado até implementação, teste e confirmação de todas as mudanças.
- **Termo em inglês para `"Chutão"`:** **`BANGER`** (confirmado pelo usuário em 18/12/2026).

### Pendente (`[CONFIRMAR]` / `[A DEFINIR]`)
- `[CONFIRMAR]` Valores de calibração da Onda 2 (`emergencySaveZone: 0.70`, `CLUTCH!` nos 80%–100%, bônus de `VOLLEY!`, `angleRadius`).
- `[A DEFINIR]` Lista final de bolas cosméticas, preços de `GEAR` e modificadores do Desafio Diário (Ondas 3–4).
