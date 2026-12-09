# Plano — Controle por linha (experimento 0.13.1-exp)

| | |
|---|---|
| **Documento** | Plano de implementação do controle alternativo por linha |
| **Data** | 09/12/2026 |
| **Base** | 0.12.0-mvp1 (código `23993e1`; docs `4deca9b`) |
| **Status** | **F9 implementada e publicada (0.13.1-exp, com o ajuste fix24); aguardando teste no celular.** F10 calibra depois do teste. |
| **Versão alvo** | `0.13.1-exp` (F9 + fix24) |
| **Rollback** | Flag `controlScheme`; modo toque intocado; sem tag/GitHub Release |
| **Fonte de design** | `docs/gdd-keepie-uppie.md` v1.13 + este experimento |

Este documento é a fonte de verdade do experimento. Ele **não substitui** o GDD: registra a hipótese, as decisões do usuário, os defaults técnicos `[CONFIRMAR]`/`[TESTE]` e o plano de implementação. O modo toque continua sendo o jogo aprovado; o modo linha é um experimento que pode ser revertido.

---

## 0. TL;DR

- O jogador **arrasta o dedo** para desenhar uma linha; a bola colide com a linha e é chutada. A direção é o **espelho** da velocidade de entrada em torno da linha; a força vem da **altura da tela no impacto + velocidade de entrada**.
- **Uma linha por vez**, comprimento máximo, ativa enquanto é desenhada, some no primeiro acerto. Nova linha no próximo toque.
- **Sem Perfect** no modo linha; **todo acerto é limpo** para o streak. Ouro/Sweet Spot/Saver ganham defaults `[CONFIRMAR]` para o protótipo.
- O build experimental abre em **linha**, com toggle para **toque**; o save guarda a escolha; o rótulo mostra o modo.
- **F9 entrega o protótipo jogável**; F10 calibra depois do teste no celular. Sem tag/release.

---

## 1. Contexto e objetivo

O controle atual (toque na bola em queda) é aprovado, mas sofre quando a bola volta muito rápido ou chega lateralmente veloz: o jogador precisa acertar o dedo embaixo da bola em uma janela curta. A proposta é trocar o gesto por uma **superfície desenhada**: o jogador arrasta e cria uma linha; a bola, ao vir contra, interage e é chutada.

Objetivo do experimento:

1. Medir se a linha **reduz a frustração** sem tirar o risco e a leitura.
2. Manter o **fundo da tela como grande golpe** e o ritmo de embaixadinha.
3. Preservar o modo toque e permitir **voltar atrás** com um toque, sem perder save/progresso.

O experimento **pausa a rodada de ajustes da 0.12.0**. A 0.12.0 continua publicada; o modo toque é o fallback.

---

## 2. Decisões do usuário (09/12/2026)

| # | Decisão |
|---|---|
| 1 | **Espelho + força pela altura.** A direção de saída é a reflexão da velocidade de entrada em torno da linha; a velocidade de saída vem da curva de força (não da velocidade de entrada como força principal). |
| 2 | **A linha some no primeiro acerto.** Um gesto por chute; evita loop de quique automático. |
| 3 | **Linha fixa na tela.** A linha vive no espaço de tela; acompanha a câmera como uma superfície de input. |
| 4 | **Força = altura + velocidade de entrada.** A altura é a curva principal; a velocidade de entrada (magnitude) dá um bônus. |
| 5 | **Sem Perfect no modo linha.** Sem bônus de Perfect, sem rótulo PERFECT, sem hit-stop de Perfect. |
| 6 | **Todo acerto é limpo.** O streak sobe a cada acerto válido; não há whiff de toque. |
| 7 | **Aimed Shot mantém o toque na bola** em dois estágios, como exceção de powerup. |
| 8 | **Linha default + protótipo primeiro.** O build experimental abre em linha; toggle para toque; F9 é protótipo, F10 calibra. |

---

## 3. Consequências e defaults `[CONFIRMAR]`

As escolhas 4, 5 e 6 têm consequências nos sistemas existentes. Para o protótipo, adotamos os defaults abaixo; eles ficam registrados e podem ser trocados na F10.

### 3.1 Sem Perfect → ouro, Sweet Spot

- **Chute:** `perfect = false` sempre no modo linha. Sem bônus de +60, sem `PERFECT`, sem hit-stop de Perfect.
- **Medalha de ouro:** o GDD exige meta + moedas + perfects. Sem Perfect, o ouro ficaria inatingível. Default do protótipo: **o centro da linha conta apenas para a precisão/medalha** — incrementa `chapterStats.perfects` para o cálculo da medalha, **sem** bônus de velocidade, **sem** rótulo PERFECT e **sem** hit-stop. É uma métrica de precisão, não o Perfect Touch. `[CONFIRMAR]` Se preferir ouro só no modo toque, remover esse incremento é trivial.
- **Sweet Spot:** o powerup existe para ampliar a janela/bônus do Perfect. No modo linha, **não spawna** (o spawner de interativos pula `sweet` e renormaliza os pesos). O tap mode continua com ele. `[CONFIRMAR]`
- **HUD/capítulo:** o contador de perfects do capítulo pode continuar com o rótulo atual no protótipo; a cópia “CENTER” no modo linha fica para a F10. `[A DEFINIR]`

### 3.2 Todo acerto é limpo → Streak Saver

- O streak sobe a cada acerto válido; o bônus de +0,5%/chute até +5% continua.
- O **Streak Saver** protege um whiff de toque, que não existe no modo linha. Default do protótipo: **não é oferecido no loadout da run em modo linha** (fica disponível para o modo toque; o item não é consumido). O save/loja continuam com ele; a UI pode indicar “modo toque”. `[CONFIRMAR]` Alternativa futura: redesenhar o item para o modo linha (ex.: uma linha extra), mas isso é F10+.
- `chapterStats.whiffs` fica 0 no modo linha; não afeta medalha.

### 3.3 Força = altura + velocidade de entrada

Fórmula inicial `[TESTE]` (ver §5.4): a altura define a curva; a velocidade de entrada dá um bônus pequeno. O Chutão sobrescreve com 3025; o streak multiplica a base; o bônus de entrada não se aplica ao Chutão.

### 3.4 Aimed Shot

- Mantém o fluxo atual: com o pickup armado, o próximo **toque na bola** (em queda) congela e abre a mira; o FIRE dispara.
- Ao abrir o Aimed, **a linha ativa é limpa**; o jogador desenha outra depois do disparo. `[CONFIRMAR]`
- O Aimed não passa pela curva da linha nem pelo Perfect; continua com 1200–3300.

### 3.5 Estamina e Chutão

- O acerto da linha gasta estamina como um chute normal. Desenho que não acerta não gasta.
- Em exaustão, o acerto da linha não chuta; a linha **não é consumida** e o jogador vê `EXHAUSTED`. A bola atravessa. `[CONFIRMAR]`
- Chutão: o próximo acerto da linha usa 3025, mantendo o ângulo da linha; consome a carga. `[CONFIRMAR]`

### 3.6 Ângulos extremos

- A linha pode ser desenhada em qualquer ângulo; a saída é o espelho, mas **clampada para um cone mínimo para cima** (≥20° acima da horizontal) `[TESTE]`. Uma linha quase vertical não pode mandar a bola para baixo/lado puro; ela é menos útil e o jogador aprende. `[CONFIRMAR]`
- Alternativa mais restritiva (limitar o desenho a ±60° da horizontal) fica em reserva se o clamp não bastar.

### 3.7 Outros defaults

- Linha **reta**, ancorada no toque; comprimento mínimo 20 u, máximo 121 u `[TESTE]` (fix24: 220 → 121); espessura 3,5 u (fix24: 10 → 3,5; o contorno escuro soma 3 u por lado).
- Só interage com **bola em queda** (`vy >= -apexTolerance`); bola subindo atravessa.
- Só a bola interage; obstáculos, moedas, gols e pickups ignoram a linha.
- Um ponteiro por vez; toques no pause/consumíveis/HUD não desenham; a linha anterior some no `pointerdown` de área de jogo.
- Linha ativa a partir do comprimento mínimo, inclusive durante o arrasto; persiste após soltar; some no acerto; limpa na morte/retry/troca de modo.
- Sem timer/expiração (a não ser que o teste peça).
- Colisão contínua (swept) e usando a **bola visual** (por causa do zoom de conteúdo); a linha fica fora do `contentFront`.
- PC: arrastar com mouse; Space no modo linha fica no-op (fallback a definir).
- Título/onboarding e hint mudam conforme o modo; o rótulo do rodapé mostra `LINHA`/`TOQUE`.
- `SaveV1.controlScheme` aditivo; `?control=line|tap`; toggle no título/pause; sem tag/GitHub Release.

---

## 4. Regras do protótipo (F9)

### 4.1 Desenho e estado da linha

- `pointerdown` em área de jogo:
  - Se `aimedArmed` e o toque está na bola em queda → abre o Aimed (exceção); não desenha linha.
  - Senão, apaga a linha anterior e inicia uma nova no ponto do toque.
  - Toques em pause, consumíveis ou HUD são roteados antes e não apagam/desenham.
- `pointermove` do mesmo ponteiro: atualiza o endpoint; `clampLine` limita comprimento e mantém dentro da tela; a linha fica ativa a partir de `minLength`.
- `pointerup`: a linha permanece; o estado passa de “desenhando” para “armada”.
- `pointerdown` novo: a linha antiga some; a nova começa.
- Acerto da bola: a linha é consumida e o arrasto atual é cancelado (o jogador precisa soltar e tocar de novo).
- Morte/retry/troca de modo: limpa.
- Uma linha por vez; um ponteiro por vez (o primeiro dono vence).

### 4.2 Colisão

- Segmento em coordenadas de tela; a bola é testada pela posição **visual** (`contentAnchor` + zoom de conteúdo) e raio visual (`ball.r * zoom`).
- Swept circle vs. segment entre a posição visual anterior e a atual; sem tunneling mesmo a 1200 u/s.
- Só quando a bola está em queda; ignora no ápice para cima além de `apexTolerance`.
- A linha só colide quando ativa (comprimento ≥ mínimo).
- Ordem no frame: linha antes dos obstáculos/interativos (a entrada do jogador tem prioridade); se a bola também estiver sobre um obstáculo, o obstáculo ainda pode perturbá-la depois.

### 4.3 Direção (espelho + clamp)

- `d = normalize(b - a)`; normal `n = (-d.y, d.x)`, escolhida apontando para o lado da bola (a bola vem de cima; normal para cima).
- `v' = v - 2(v·n)n`; normaliza a direção.
- Se a direção refletida tiver componente vertical insuficiente (`vy` acima de `-sin(upwardMinDeg)`) ou apontar para baixo, rotaciona para o cone mínimo para cima mantendo o sinal horizontal; `dir.x = 0` vira reto para cima.
- `vx = dir.x * speed`; `vy = dir.y * speed` (negativo para cima).
- `offset` visual da bola = componente lateral normalizada (para o spin), sem efeito na física.

### 4.4 Força

- `impactFrac = clamp(impactScreenY / TUNING.world.height, 0, 1)`.
- Curva de altura:
  - `baseFrac = clamp(impactFrac / deepStartFrac, 0, 1)`;
  - `heightSpeed = minSpeed + (maxSpeed - minSpeed) * pow(baseFrac, powerCurve)`;
  - `deep = clamp((impactFrac - deepStartFrac) / (1 - deepStartFrac), 0, 1)`;
  - `heightSpeed += deepBonus * pow(deep, deepPowerCurve)`.
- Entrada: `incoming = clamp(hypot(vx, vy) / incomingRefSpeed, 0, 1)`;
  - `speed = heightSpeed * (1 + incomingBonus * incoming)`.
- `overrideSpeed` (Chutão) substitui a curva; `speedMultiplier` (streak) multiplica a base; o bônus de entrada não se aplica ao override.
- Cap final `maxSpeedCap`; `power` normalizado para o zoom/feedback.
- Sem Perfect: sem `perfectBonus`.
- O segundo estágio (fundo) continua: 80%→100% da tela soma `deepBonus` com ganho crescente.

### 4.5 Perfect/centro

- `perfect = false` sempre.
- `centerHit`: impacto a uma distância do centro da linha ≤ `centerWindow * (length / 2)`.
- O `centerHit` incrementa `chapterStats.perfects` **apenas para a medalha**, sem bônus/feedback de Perfect. `[CONFIRMAR]`

### 4.6 Sistemas

- `applyKick` passa a devolver se o chute foi aplicado (para a linha saber se consome). O tap mode ignora o retorno.
- Estamina: `spendKick`; bloqueio não consome a linha.
- Chutão: `overrideSpeed`; consome só no acerto aplicado.
- Streak: `registerCleanKick(false)` em todo acerto aplicado; o multiplicador entra na base.
- Aimed: exceção por toque na bola; limpa a linha ao abrir.
- Sweet Spot: não spawna no modo linha; `sweetUntil` não é usado.
- Streak Saver: filtrado do loadout da run no modo linha; não consome.
- Fever, moedas, capítulos, powerups de ímã/escudo/pena: inalterados.

---

## 5. Arquitetura

### 5.1 Arquivos novos

```text
src/core/line-kick.ts        # geometria, clamp, swept collision, espelho, força, centro
src/core/control-scheme.ts   # 'tap' | 'line', default, resolução save/URL
src/ui/line-input.ts         # estado do ponteiro + desenho da linha (Phaser)
tests/line-kick.test.ts
tests/control-scheme.test.ts
docs/release/f9-controle-linha.md
```

### 5.2 Arquivos tocados

```text
src/game/tuning.ts           # bloco TUNING.line (aditivo; não alterar valores existentes)
src/platform/storage.ts      # SaveV1.controlScheme aditivo + sanitize
src/main.ts                  # URL ?control= + registry
src/game/features.ts         # override de controle (se necessário)
src/game/build-info.ts       # F9 / 0.13.1-exp
src/scenes/PlayScene.ts      # integração do modo linha; tap path intocado
src/scenes/TitleScene.ts     # instrução + toggle
src/scenes/PauseScene.ts     # toggle
src/scenes/ShopScene.ts      # rótulo/estado do modo (se aplicável)
src/scenes/DebugOverlay.ts   # campos da linha
scripts/smoke.mjs            # cenário line
tests/storage.test.ts        # migração do controlScheme
```

### 5.3 Contratos

```ts
export type ControlScheme = 'tap' | 'line'

export interface LineSegment {
  ax: number
  ay: number
  bx: number
  by: number
}

export interface LineHit {
  /** Ponto de impacto em coordenadas de tela. */
  x: number
  y: number
  /** 0..1 ao longo do movimento da bola. */
  t: number
  /** Distância do centro da linha, em u. */
  centerDistance: number
  centerHit: boolean
}

export interface LineKickResult extends KickResult {
  hit: LineHit
  /** Direção normalizada da saída. */
  dirX: number
  dirY: number
}
```

- `computeLineKick` devolve `LineKickResult` (compatível com `KickResult`; `perfect=false`).
- `clampLine`, `lineLength`, `sweepCircleSegment` puros e testáveis.
- `LineInput` só desenha/estado; a colisão e o `applyKick` ficam no `PlayScene`.

### 5.4 `TUNING.line` inicial

```ts
line: {
  maxLength: 121,        // u (fix24: 220 → 121)
  minLength: 20,         // u
  thickness: 3.5,        // u (fix24: 10 → 3,5; núcleo + colisão)
  centerWindow: 0.22,    // fração da metade do comprimento (~13,3 u com 121)
  upwardMinDeg: 20,      // cone mínimo acima da horizontal
  minSpeed: 500,         // u/s
  maxSpeed: 2200,        // u/s (curva-base satura no deepStartFrac)
  powerCurve: 0.7,
  deepStartFrac: 0.8,    // 80% da tela
  deepBonus: 400,        // u/s
  deepPowerCurve: 1.3,
  incomingRefSpeed: 1200,// u/s
  incomingBonus: 0.12,   // +12% no teto
  maxSpeedCap: 3000,     // u/s
}
```

Todos os números são `[TESTE]`; o tuning é a fonte única. O contorno visual do `LineInput` (`OUTLINE_PAD = 3`) não é tuning de colisão: fica para legibilidade.

### 5.5 Integração no `PlayScene`

- `controlScheme` lido do save/URL no `create`.
- `LineInput` criado/limpo conforme o modo; o tap path fica no branch `tap`.
- `handlePointerDown`/`handlePointerMove`/`handlePointerUp` roteiam para a linha quando `line`.
- `update`: após a física da bola, calcular a posição visual atual e a anterior; chamar a colisão; se hit, `computeLineKick`, `applyKick`; se aplicado, consumir a linha, incrementar centro/medalha, feedback.
- `applyContentZoom`/`syncView` continuam; a linha é um Graphics `scrollFactor 0`, fora do `contentFront`, depth acima do conteúdo e abaixo do HUD.
- O build label mostra `${BUILD_LABEL} · ${scheme === 'line' ? 'LINHA' : 'TOQUE'}`.
- Toggle no pause: emitir evento e aplicar ao vivo (limpar linha ao trocar); no título, a próxima run lê.

### 5.6 Debug/smoke

- `DEBUG_STATE`: `controlScheme`, `lineActive`, `lineLength`, `lineAngle`, `linePower`, `lineCenter`, `lineLastImpactY`.
- Smoke tap: 14/14 existente.
- Smoke line: abrir `?debug=1&control=line`, arrastar uma linha sob a bola, aguardar o hit, verificar `lastKickPower > 0`, `ballVy < 0`, `lineActive` falso e zero pageerror.
- O smoke não deve depender da sorte do spawn: usar a posição da bola no debug para desenhar a linha.

---

## 6. Fases e lotes

### F9 — 0.13.0-exp (protótipo jogável)

| Lote | Entrega | Arquivos | Depende |
|---|---|---|---|
| **L1** | Core puro `line-kick` + `TUNING.line` + testes | `src/core/line-kick.ts`, `src/game/tuning.ts`, `tests/line-kick.test.ts` | — |
| **L2** | Estado/UI da linha + testes do estado | `src/ui/line-input.ts`, `src/core/line-input-state.ts` (se necessário), testes | L1 |
| **L3** | `controlScheme` no save, URL, toggle título/pause, build label, debug | `src/core/control-scheme.ts`, `storage.ts`, `main.ts`, `features.ts`, `build-info.ts`, `TitleScene.ts`, `PauseScene.ts`, `DebugOverlay.ts`, testes | — |
| **L4** | Integração no `PlayScene`: colisão, applyKick, estamina, Chutão, Aimed, streak, centro/medalha, Sweet/Saver, feedback, label | `PlayScene.ts`, `line-input.ts` (ajustes), `scripts/smoke.mjs` | L1+L2+L3 |
| **L5** | Docs e entrega: GDD v1.12, release note, gates, pacote, commit/push | `docs/`, `release/` (gitignored), CI | L4 |

**Gates da F9:** `npm run typecheck`; `npm test` (237+); `npm run build`; `npm run test:e2e` tap 14/14; smoke line; visual em 240/400/700/1200/1600/2050; pacote; CI/Pages verde. Se um gate falhar, a fase não entra no `main`.

### 6.1 Resultado da F9 (09/12/2026)

- `npm run typecheck` limpo; **293 testes em 20 arquivos** (`npm test`); build de produção ok.
- Smoke E2E **18/18**: 14 passos do fluxo toque + 4 do fluxo linha (`?control=line`: boot, título/Play, desenho ~200 u → `started` + `vy<0` + linha consumida, console limpo), zero erro de console.
- Verificação visual em 390×844 com a linha desenhada: a linha fica atrás da bola, o contraste lê no claro e a bola/obstáculos continuam legíveis. Debug overlay em `?debug=1` mostra `BUILD F9 · 0.13.0-exp · dev · LINHA` e a linha `ativa · len · ang · power`.
- Pacote: `keepie-uppie-v0.13.0-exp.zip` (3 arquivos, 1.357,5 KiB descompactado, 377,4 KiB zipado, maior path 25; SHA-256 na nota da F9). `release/` gitignored.
- Ficou no protótipo e vai para a F10: calibração de comprimento/espessura/cone/bônus de entrada/centro; decisão sobre ouro no modo linha, Sweet Spot, Streak Saver, Aimed adaptado e cópia do HUD (“CENTER”); onboarding da linha; arte final.

### 6.2 Ajuste fix24 — linha mais fina e curta (09/12/2026)

- `TUNING.line.thickness` **10 → 3,5 u** (−65%) e `maxLength` **220 → 121 u** (−45%); `centerWindow` segue 0,22, com alvo central de ~13,3 u. O contorno escuro de 3 u por lado permanece.
- Smoke do fluxo linha passou a desenhar **~100 u** (`half = 50`), centrado na bola; o passo reporta `linha desenhada ~100 u`.
- `npm run typecheck` limpo; **293 testes em 20 arquivos**; build ok; smoke **18/18** (14 toque + 4 linha), zero console; verificação visual em 390×844 com a linha de 3,5 u legível; pacote `keepie-uppie-v0.13.1-exp.zip` (3 arquivos, 1.357,5 KiB descompactado, 377,4 KiB zipado, SHA-256 na nota fix24).
- Efeito no centro: a janela de 0,22 passa de ~24,2 u (com 220) para ~13,3 u (com 121). Nenhum teste indicou quebra; fica `[TESTE]` no celular. `[CONFIRMAR]` se a espessura de 3,5 u + contorno é a leitura final ou se o contorno reduz junto na F10.
- Nota: `docs/release/fix24-linha-espessura-e-comprimento.md`. A nota da F9 (`f9-controle-linha.md`) permanece histórica da 0.13.0.


### F10 — calibração pós-teste

- Ajustar comprimento, curva, bônus de entrada, cone, centro, espessura.
- Completar/decidir: ouro no modo linha, Sweet Spot, Streak Saver, Aimed adaptado, cópia do HUD, onboarding.
- Teste no celular; nova nota; atualizar o handoff (v3.2 se houver mudança de estado).

---

## 7. Rollback e versionamento

- A F9 foi desenvolvida nos lotes L1–L4 no working tree e integrada ao `main` só com os gates verdes; não houve branch de longa duração. O `main` publicado tem sempre a última fase completa.
- O modo toque **não é refatorado**: o branch `tap` continua o atual; a linha é aditiva.
- `SaveV1.controlScheme` é aditivo; saves antigos ganham o default do build.
- Se o experimento for rejeitado:
  - um commit força `tap` como default/resolução (a preferência salva `line` é ignorada), ou reverte o merge;
  - o código da linha pode ficar dormente atrás da flag;
  - nenhum save/progresso é perdido; nenhuma tag/release foi criada.
- Build label: `F9 · 0.13.1-exp · <sha> · LINHA` (ou `TOQUE`).
- Não criar tag nem GitHub Release antes da aprovação humana.

---

## 8. Fora de escopo

- N15 (desafio diário), N16 (skins), SDK de portal, música, arte final.
- Reimplementar o Aimed, o Sweet Spot ou o Streak Saver para a linha (F10+).
- Mudanças no modo toque além do plumbing do toggle.
- Rodada de ajustes da 0.12.0 (pausada por este experimento).

---

## 9. Riscos e pontos de atenção

1. **Pilar 1 do GDD** (“o dedo é o pé”, sem UI de mira): a linha é uma superfície desenhada; o GDD precisa registrar o experimento e, se aprovado, atualizar o pilar com decisão do usuário.
2. **Loop de quique**: resolvido pelo consumo no primeiro acerto; não remover sem uma regra de durabilidade/expiração.
3. **Coordenadas**: a linha é tela; a bola é mundo + `contentAnchor`/zoom. Testar com zoom aberto (chute forte) para não errar a hitbox.
4. **Tunneling**: swept collision obrigatória; testar 1200 u/s.
5. **Ordem de colisão**: linha antes de obstáculos; documentar e testar o caso de sobreposição.
6. **Força com velocidade de entrada**: uma bola lateral muito rápida pode dar um chute muito forte no meio da tela; o bônus é `[TESTE]` e tem cap.
7. **Sem Perfect**: ouro via centro é um default; se o teste mostrar que confunde, decidir na F10.
8. **Streak Saver/Sweet Spot**: itens da loja sem efeito no modo linha; a UI precisa deixar isso claro ou filtrar.
9. **Input**: pausa/consumíveis/HUD; multi-touch; Aimed no toque da bola; limpar a linha ao abrir o Aimed.
10. **Legibilidade**: a linha de 3,5 u depende do contorno escuro de 3 u por lado; conferir no celular se lê no claro/escuro sem cobrir a bola/obstáculos. Arte final `[A DEFINIR]`.
11. **E2E**: `scripts/smoke.mjs` depende de `?debug=1` e dos campos; o cenário line precisa ser robusto à posição da bola.
12. **Docs-only**: commits de docs mudam o SHA do rótulo; o código do protótipo é o commit do L4/L5.

---

## 10. Critérios de aceite (blocos)

- **B1 — Modo e rollback:** `controlScheme` salvo/consultado; `?control=` funciona; toggle título/pause; tap mode com 293 testes e smoke 14/14; sem regressão no toque.
- **B2 — Linha:** uma por vez; comprimento; ativa durante o arrasto; persiste após soltar; nova apaga a anterior; consome no acerto; limpa na morte/retry; HUD não desenha.
- **B3 — Chute:** colisão swept; só bola em queda; espelho; cone mínimo; força por altura + entrada; deep zone; sem Perfect; centro/medalha; Chutão/estamina.
- **B4 — Sistemas:** Aimed por toque; Sweet Spot fora do modo linha; Streak Saver filtrado; streak a cada acerto; capítulos/medalhas sem quebrar; debug.
- **B5 — Entrega:** typecheck, testes, build, smoke tap+line, visual, pacote, CI/Pages, rótulo com modo; release note e GDD atualizados.

---

## 11. Aberto

- `[CONFIRMAR]` Ouro no modo linha: centro conta para a medalha (default) ou ouro só no toque?
- `[CONFIRMAR]` Streak Saver no modo linha: filtrar do loadout (default) ou redesenhar o efeito?
- `[CONFIRMAR]` Sweet Spot no modo linha: não spawnar (default) ou adaptar para ampliar o centro da medalha?
- `[CONFIRMAR]` Limpar a linha ao abrir o Aimed (default) ou mantê-la durante a mira?
- `[TESTE]` Comprimento 121 (fix24: 220 → 121), espessura 3,5 (fix24: 10 → 3,5), cone 20°, bônus de entrada 12%, centro 22% (~13,3 u com o novo máximo).
- `[TESTE]` A linha fixa na tela + consumo resolve o feel? O jogador quer o comprimento maior/menor?
- `[A DEFINIR]` Se a linha for aprovada: substitui o toque ou vira opção permanente? Atualização do pilar 1 do GDD.
- `[A DEFINIR]` Arte/UI final da linha e cópia do HUD (“CENTER” vs “PERFECT”).
