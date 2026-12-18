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
| **OpenCode — Orquestrador** (sessão principal) | `opencode-go/deepseek-v4.1-flash#high` | Ler docs, quebrar onda em lotes, disparar subagentes, revisar, rodar commit/push final. **Não implementa nem roda baterias de teste diretamente.** |
| **OpenCode — Subagente (exploração)** | `opencode-go/hy-4-flash#high` *(preferencial)* | Ler/mapear código, localizar pontos de alteração, validar dependências |
| **OpenCode — Subagente (execução/testes)** | `opencode-go/deepseek-v4.1-flash#high` ou `opencode-go/hy-4-flash#high` | Implementar código, escrever testes unitários, atualizar/rodar smoke E2E, validar build |

**Cadência:** **1 onda por vez**. Cada onda termina com:
1. Gates verdes (`npm run typecheck`, `npm test`, `npm run build` e `npm run test:e2e`).
2. Nota de release em `docs/release/`.
3. Commit e push em `main` (publicação automática no GitHub Pages: https://rigato.github.io/keepie-uppie/).
4. Teste humano do usuário no navegador/celular antes de abrir a próxima onda.

---

## 3. Visão Geral das 5 Ondas

| Onda | Tema | Antigravity (antes) | OpenCode (execução) | Status |
|---|---|---|---|---|
| **Onda 1** | Correções rápidas, Legibilidade, Tema Escuro & Inglês 100% | Spec fechada + proposta de gíria para `Chutão` + prompt | Código, testes, smoke, release note, commit/push | **Próxima (pronta p/ iniciar)** |
| **Onda 2** | Core v2, Game Feel & Risco-Recompensa | Spec de timing/VFX/áudio + direção de feedback visual | Safeguard de estamina, `CLUTCH!`, `VOLLEY!`, Fever espetacular, marca de toque, linha `BEST`, áudio pentatônico | Aguardando Onda 1 |
| **Onda 3** | Gancho de "Só Mais Uma Run" | Spec de 15 missões, layout do Game Over e regras de checkpoint | Missões rotativas, redesign Game Over, Start Checkpoint por medalha, badge da loja | Aguardando Onda 2 |
| **Onda 4** | Retenção de Longo Prazo (Cosméticos & Diário) | Arte PNG de bolas cosméticas/ícones + spec do Desafio Diário | Loja em 2 abas (Gear vs Boosts), skins permanentes, Desafio Diário (seed + modificador + share) | Aguardando direção de arte + Onda 3 |
| **Onda 5** | Identidade Visual Completa & Pré-Portais | Assets PNG finais por capítulo, capas/screenshots para portais | Integração da arte por capítulo, linha de morte pulsante, ajustes de iframe desktop e `npm run package` | Aguardando direção de arte + Onda 4 |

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
- **Safeguard da estamina (decisão B confirmada):** manter a barra de estamina, mas **nunca bloquear chutes abaixo de 70% da altura visível da tela** (`emergencySaveZone: 0.70` `[TESTE]`). Fora do bloqueio de emergência, manter comportamento atual; na emergência, chute sai com feedback próprio (`SAVE!`) e sem custo letal.
- **`CLUTCH!` nos 20% inferiores (80%–100%):** pulso quente na borda inferior + SFX curto de tensão + popup/hit-stop/partículas douradas e progresso bônus de febre ao chutar na zona de risco.
- **`VOLLEY!` e `BANK SHOT!` (complementar ao toque, zero botões novos):** chutar dentro de curta janela após ricochete em parede/bumper/barreira paga bônus de moeda/estilo.
- **Fever espetacular:** visual quente + rastro flamejante/cromático + **breakables comuns quebram com qualquer velocidade durante o Fever** + áudio WebAudio com escala pentatônica crescente (pitch acompanha streak e sequência de moedas coletadas).
- **Feedback de ponto de impacto:** marca/anel curto no ponto exato onde o dedo acertou a bola (~180 ms), ajudando o jogador a sentir "onde chutou" sem criar preview de mira. Avaliar `[CONFIRMAR]` calibração de `angleRadius` vs raio visual (`30` vs `75`).
- **Linha física de `BEST` no mundo:** faixa dourada/bandeirinha na altitude recorde + celebração `NEW BEST!` ao cruzar.

*Divisão:* Antigravity entrega spec de calibração/feedback/paleta de Fever + prompt → OpenCode implementa e testa.

---

### Onda 3 — Gancho de "Só Mais Uma Run"
- **3 missões rotativas persistentes** (pool inicial de 15 missões, ex.: quebrar X paredes, acertar Y Clutch Kicks, passar em Gol estreito, chegar ao C2 com Z moedas), com recompensa em moedas e contador de rank/nível.
- **Redesign do `GAME OVER`:** delta emocional (`"18 m from your best!"` / `"NEW BEST! +64 m"`), barra de progresso da próxima conquista (medalha ou missão), 3 micro-estatísticas (`MAX STREAK`, `PERFECTS`, `CLUTCH`/`GOALS`), botão `PLAY AGAIN` grande e botão `SHOP` com badge quando o jogador tem moedas suficientes para compra.
- **Start Checkpoint:** medalhas de capítulo desbloqueiam iniciar direto no `C2` ou `C3` (opcional no título, para players avançados pularem o início lento).

*Divisão:* Antigravity entrega tabela de missões + wireframe/layout do Game Over + prompt → OpenCode implementa e testa.

---

### Onda 4 — Retenção de Longo Prazo (Cosméticos & Desafio Diário)
- **Loja em 2 abas:** `GEAR` (desbloqueios permanentes — sink principal) vs `BOOSTS` (consumíveis atuais).
- **Coleção cosmética permanente:** bolas estilizadas (ex.: Classic, Street Beat, Gold, Fire, Cosmic, Retro 70s, Neon), rastros e efeitos de Perfect.
- **Desafio Diário (N15):** run com seed fixa do dia + 1 modificador (ex.: *Low Gravity*, *Glass World*, *Double Goals*, *Mega Clutch*), placar diário local e resumo copiável/compartilhável.

*Divisão:* Antigravity gera **assets PNG híbridos** das bolas/ícones/badges (seguindo a direção de arte aprovada!) + spec do Diário → OpenCode integra assets, lógica, save versionado aditivo e testes.

---

### Onda 5 — Identidade Visual Completa & Pré-Portais
- **Arte por capítulo aplicada** (seguindo a direção de arte escolhida entre as 3 propostas): silhuetas/elementos laterais (C1 Rua → C2 Telhados → C3 Céu → C4 Estratosfera → C5 Espaço → C6 Lenda), pássaros mais expressivos, linha de morte com urgência real.
- **Ajustes de iframe desktop 16:9** (laterais temáticas + legibilidade DPR 1 conforme `docs/spec-tecnica-publicacao.md`).
- **Assets de loja/portal** gerados pelo Antigravity (3 capas CrazyGames: `1920×1080`, `800×1200`, `800×800`, além de screenshots atualizados).
- **Empacotamento final** (`npm run package`) + preparação de integração de SDK (itch.io → GameFlare → Playgama → CrazyGames Basic).

---

## 5. Registro de Decisões

### Decidido pelo usuário (18/12/2026)
- **Ferramenta de implementação:** **OpenChamber** (rodando sobre OpenCode).
- **Direção de arte:** **`Golden Hour Pelada` (Opção 1)** — ilustração flat-shaded com contornos escuros, paleta quente de rua brasileira evoluindo até o espaço.
- **Fluxo duplo:** Antigravity = Planejador Master & Art Director; OpenChamber/OpenCode = Orquestrador/Implementador/Testador.
- **Modelos OpenCode:** orquestrador `opencode-go/deepseek-v4.1-flash#high` (não implementa nem testa diretamente); subagentes `opencode-go/deepseek-v4.1-flash#high` e `opencode-go/hy-4-flash#high` (`hy-4-flash#high` preferencial para exploração).
- **Pipeline de arte:** híbrido (PNG estilizado + procedural Phaser).
- **Estamina:** Opção B — manter a barra, com safeguard de emergência que nunca bloqueia chute abaixo de 70% da tela.
- **Cadência:** 1 onda por vez, com commit + push em `main` ao fim de cada onda.
- **Idioma:** documentação/prompts em PT; jogo 100% em EN.
- **GDD:** congelado até implementação, teste e confirmação de todas as mudanças.

### Pendente (`[CONFIRMAR]` / `[A DEFINIR]`)
- `[CONFIRMAR]` Substituto em inglês divertido/gíria para `"Chutão"`: **`BANGER`** (default proposto para a Onda 1), ou `BIG BOOT` / `ROCKET KICK` / `THUNDERBOOT`.
- `[CONFIRMAR]` Valores de calibração da Onda 2 (`emergencySaveZone: 0.70`, `CLUTCH!` nos 80%–100%, bônus de `VOLLEY!`, `angleRadius`).
- `[A DEFINIR]` Lista final de bolas cosméticas, preços de `GEAR` e modificadores do Desafio Diário (Ondas 3–4).
