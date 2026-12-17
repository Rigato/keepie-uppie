# HANDOFF v3.1 — Keepie-Uppie

| | |
|---|---|
| **Documento** | Handoff de sessão (estado + próximos passos) |
| **Data** | 09/12/2026 |
| **Build** | `0.13.1-exp` · F9 + fix24 · código `8685b72` |
| **Jogar** | https://rigato.github.io/keepie-uppie/ |
| **Pacote** | `release/keepie-uppie-v0.13.1-exp.zip` · 3 arquivos · 377,4 KiB zipado · 1.357,5 KiB descompactado · SHA-256 `e7392810cdbf44a6676e422d5560d63cafa983fa1446ec2de413588277597eed` |
| **Status** | **0.13.1-exp publicada; aguardando teste no celular.** O experimento de controle por linha está default no build; o modo toque é o fallback. A rodada de ajustes da 0.12.0 está **pausada** por este experimento. |
| **Fonte de design** | `docs/gdd-keepie-uppie.md` v1.13 · experimento: `docs/plano-controle-linha.md` · notas: `docs/release/f9-controle-linha.md` e `docs/release/fix24-linha-espessura-e-comprimento.md` |

Este handoff é autossuficiente para uma nova sessão continuar sem o histórico da conversa. Leia também `AGENTS.md`. O handoff anterior (v3.0, estado da 0.12.0) está em `docs/old/handoff-v3.0.md` e serve só como histórico.

> **Sobre o rótulo:** o rodapé mostra o SHA do **último commit** (inclusive docs). O código da F9 + fix24 é `8685b72`; se o rodapé mostrar outro SHA, provavelmente é o commit de docs desta entrega. O código publicado é o mesmo.

---

## 0. TL;DR

- **0.13.1-exp (F9 + fix24) está no ar** com o experimento de **controle por linha**: o jogador arrasta para desenhar uma linha e a bola é chutada ao cair contra ela. O build abre em **LINHA**; o toggle no título/pausa volta para **TOQUE**.
- O **fix24** reduziu a linha para **3,5 u de espessura** (−65%) e **121 u de comprimento máximo** (−45%); o centro continua em 22% da metade (~13,3 u). O contorno escuro permanece para legibilidade.
- O modo toque **não foi refatorado**: é o jogo aprovado da 0.12.0 e o fallback. `?control=tap` força a sessão sem alterar o save.
- O experimento é **reversível**: `SaveV1.controlScheme` é aditivo, o parâmetro de URL existe, e o código da linha pode ficar dormente. **Sem tag e sem GitHub Release.**
- **293 testes em 20 arquivos**, build ok, **smoke 18/18** (14 toque + 4 linha, zero erro de console), pacote validado.
- **Próximo passo:** o usuário testa a linha ajustada no celular. Depois: F10 calibra o experimento (comprimento, espessura/contorno, curva, cone, centro, Sweet/Saver/Aimed) e só então a rodada de ajustes da 0.12.0 é retomada.
- **Não feche decisões de design:** ouro por centro, Sweet fora, Saver filtrado e limpar a linha no Aimed são defaults `[CONFIRMAR]`; a leitura final de 3,5 u + contorno, a aprovação da linha e o pilar 1 são `[A DEFINIR]`.

---

## 1. O jogo em uma página

- **Gênero:** arcade de skill/timing, endless vertical, um input por vez (toque/mouse ou linha desenhada no experimento).
- **Core (modo toque, aprovado):** só se chuta a bola **em queda**; o ângulo é oposto ao lado do toque; a força vem da queda desde o ápice. De 80% da tela para baixo o ganho cresce — o fundo é o "grande golpe".
- **Core (modo linha, experimento):** o jogador desenha uma linha na tela; a bola em queda colide, a direção é o espelho da entrada em torno da linha e a força vem da altura do impacto + bônus da velocidade de entrada. Uma linha por chute; some no primeiro acerto.
- **Morte:** a bola cruza o fundo. Nenhum obstáculo mata: ele quique, desvia, drena ou empurra.
- **Capítulos (B):** a run é **um endless só**; os capítulos são faixas de altitude com nome, meta, banner e medalha. A run **não para** na meta.

| Cap | Faixa | Meta | Obstáculo / interativo (passo) |
|---|---|---:|---|
| 1 RUA | 0–250 m | 250 | 80 / 70 m |
| 2 TELHADOS | 250–500 m | 500 | 72 / 62 m |
| 3 CÉU | 500–1000 m | 1000 | 62 / 54 m |
| 4 ESTRATOSFERA | 1000–1500 m | 1500 | 48 / 44 m |
| 5 ESPAÇO | 1500–2000 m | 2000 | 35 / 36 m |
| 6 LENDA | 2000+ m | — | 35 / 34 m |

- **Conteúdo atual:** barreira (4 e variantes 2/3/5), breakable + reforçado + cofre, birds/bando + mergulhador, bumper + móvel, ramp + dupla, vento, nuvem, shutter, poço; moedas + especial, molas + diagonal, pickups Magnet/Aimed/Shield/Sweet/Feather, goal normal/estreito; Magnet, Aimed, Shield, Sweet, Pena; Perfect, streak, febre, estamina; loja com 4 consumíveis e loadout de 3; capítulos/metas/medalhas.
- **Leitura de força:** chutes acima de 50% encolhem só o conteúdo de gameplay até 12%, **em torno do centro da tela**; campo, fundo, linha de morte e HUD ficam parados (câmera em 1). Aprovado em 28/11.
- **Plataforma:** HTML5 estático (Phaser 3 + TypeScript + Vite), mobile-first portrait; um ZIP para portais.

---

## 2. O que a 0.13.1-exp entregou (F9 + fix24)

### 2.1 O experimento e as decisões do usuário (09/12/2026)

| # | Decisão |
|---|---|
| 1 | **Espelho + força pela altura.** A direção de saída é a reflexão da velocidade de entrada em torno da linha; a força principal vem da altura da tela no impacto. |
| 2 | **A linha some no primeiro acerto.** Um gesto por chute; evita loop de quique automático. |
| 3 | **Linha fixa na tela.** A linha acompanha a câmera como superfície de input, não o mundo. |
| 4 | **Força = altura + velocidade de entrada.** A altura é a curva principal; a magnitude da entrada dá um bônus pequeno. |
| 5 | **Sem Perfect no modo linha.** Sem bônus de +60, sem `PERFECT`, sem hit-stop. |
| 6 | **Todo acerto é limpo.** O streak sobe a cada acerto válido; não existe whiff de toque. |
| 7 | **Aimed Shot mantém o toque na bola** em dois estágios, como exceção de powerup. |
| 8 | **Linha default + protótipo primeiro.** O build experimental abre em linha; toggle para toque; F9 é protótipo, F10 calibra. |

O experimento **pausa a rodada de ajustes da 0.12.0**. A 0.12.0 continua publicada; o modo toque é o fallback. A decisão final é do usuário depois do teste no celular.

### 2.2 Implementação

- **Core puro:** `src/core/line-kick.ts` (clamp, comprimento, swept círculo×cápsula, espelho, cone, força, centro), `src/core/line-input-state.ts` (máquina de estado da linha) e `src/core/control-scheme.ts` (`'tap' | 'line'`, resolução URL > save > default).
- **UI:** `src/ui/line-input.ts` desenha a linha sem assets (contorno, núcleo que esquenta com a altura, diamante central, anel de limite, pulso) em `scrollFactor 0`, depth 8.5 — atrás da bola/`contentFront`, à frente do conteúdo de fundo, abaixo do HUD/pausa.
- **PlayScene:** `checkLineHit` (só em queda, não durante pausa/Aimed/morte/exaustão), `applyKick` devolve se aplicou, consome a linha e o Chutão no acerto, incrementa o centro/medalha, limpa em morte/retry/troca de modo/Aimed, e mantém o caminho `tap` intacto.
- **Sistemas:** sem Perfect; centro conta só para `chapterStats.perfects`; Sweet não spawna no modo linha; Streak Saver filtrado do loadout da run; Aimed por toque limpa a linha; estamina bloqueia sem consumir a linha; streak a cada acerto aplicado.
- **Modo/save:** `SaveV1.controlScheme` aditivo; `?control=line|tap` (sessão, sem alterar o save); toggle no título e na pausa; rótulo `F9 · 0.13.1-exp · <sha> · LINHA|TOQUE`; hint `DRAW A LINE UNDER THE BALL` / `TAP THE BALL`.
- **Debug/smoke:** `DEBUG_STATE` com `controlScheme`, `lineActive`, `lineLength`, `lineAngle`, `linePower`; `scripts/smoke.mjs` com dois fluxos (toque 14 + linha 4).

### 2.2.1 fix24 — linha mais fina e curta (0.13.1-exp)

- `TUNING.line.thickness` **10 → 3,5 u** (−65%) e `maxLength` **220 → 121 u** (−45%). O valor de espessura é o núcleo visual **e** a cápsula de colisão (`raio + thickness/2`); o contorno escuro de `OUTLINE_PAD = 3` por lado permanece.
- `centerWindow` continua 0,22; como é fração da metade do comprimento, o alvo do centro cai de ~24,2 u para **~13,3 u**. `[TESTE]` no celular; nenhum teste indicou quebra de leitura.
- Smoke do fluxo linha passou de ~200 u (`half = 100`) para **~100 u** (`half = 50`), centrado na bola; o passo reporta `linha desenhada ~100 u`.
- Teste ajustado: o caso de dono do `LineInputState` movia 150 u a partir da âncora e passou a saturar em 121 u; o ponto virou 110 u (bx 210), mantendo o teste de dono. O comentário de raio efetivo em `line-kick.test.ts` foi atualizado.
- Nota: `docs/release/fix24-linha-espessura-e-comprimento.md`.

### 2.3 O que continua da 0.12.0

Capítulos B, identidades visuais com transição de 60 m, densidade 80→35 m + piso, elementos N1–N13, Aimed em dois estágios/3 s/3300, Chutão 3025, ímã com captura, assist de direção, barra de streak e argolas removidas. Nada disso foi refeito; o modo toque segue como estava.

---

## 3. O que está comprovado

- **293 testes em 20 arquivos** (`npm test`), typecheck limpo (`npm run typecheck`).
- **Build de produção ok** (`npm run build`); aviso de chunk > 500 kB é pré-existente e aceito.
- **Smoke E2E 18/18** em 390×844: 14 passos do fluxo toque + 4 do fluxo linha, zero erro de console. O fluxo linha desenha **~100 u** abaixo/centrado na bola, confirma `started`, `vy < 0`, linha consumida e console limpo.
- **Verificação visual** em 390×844 com a linha de 3,5 u desenhada: atrás da bola, núcleo fino com contorno escuro legível, endpoint/diamante visíveis, bola/obstáculos legíveis, sem erro de console.
- **Pacote local:** 3 arquivos (`index.html`, CSS, JS), 1.357,5 KiB descompactado, 377,4 KiB zipado (386.413 bytes), maior path 25, SHA-256 `e7392810…7eed`. `release/` é gitignored.
- **CI/Pages:** `.github/workflows/deploy.yml` roda typecheck + test + build + smoke e publica `dist/`; **verde no commit de código `8685b72`**. O Pages está em GitHub Actions (`build_type: workflow`).

## 4. O que está pendente

- **Teste da linha ajustada no celular** pelo usuário: espessura 3,5/contorno, comprimento 121, centro ~13,3, cone, força, dedo cobrindo a bola, Aimed, centro/medalha, Sweet/Saver, toggle e modo toque.
- **F10 — calibração pós-teste:** comprimento/espessura/contorno/curva/bônus de entrada/cone/centro; decidir ouro no modo linha, Sweet, Saver, Aimed e cópia do HUD; onboarding/arte.
- **Retomar a rodada de ajustes da 0.12.0** depois do veredito da linha (transição, densidade, elementos, Aimed, ímã, streak, capítulos).
- **N15/N16** (desafio diário e skins) só se o teste mantiver a aprovação.
- **Publicação nos portais** (itch.io → GameFlare → Playgama com Bridge recente → CrazyGames Basic) — só depois do teste e da aprovação humana; tag/release depois.
- Knobs de gameplay marcados `[CONFIRMAR]`/`[TESTE]` no GDD — não fechar sem teste humano.

## 5. Dívidas técnicas / pontos de atenção

- **A linha é experimento:** arte/UI final, cópia do HUD (“CENTER” vs “PERFECT”), onboarding e a decisão de substituir/opcionalizar o toque ficam `[A DEFINIR]`.
- **Espessura/contorno (fix24):** o núcleo é 3,5 u e o contorno escuro soma 3 u por lado; o traço total (~9,5 u) é o que garante leitura. Se o teste achar pesado ou fino demais, a F10 decide se mexe na espessura ou no `OUTLINE_PAD`.
- **Pilar 1:** a linha tensiona “o dedo é o pé”; o GDD registra a tensão e não reescreve o pilar até decisão do usuário.
- **Coordenadas:** a linha é tela; a bola é mundo + `contentAnchor`/zoom. O smoke e o teste visual cobrem o caminho, mas o dedo real no celular é o gate.
- **Dedo na tela:** a linha de 100–121 u fica sob o dedo durante o arrasto; observar se cobre a bola ou atrapalha a leitura.
- **Consumo no primeiro acerto:** é o que evita o loop de quique; não remover sem uma regra de durabilidade/expiração.
- **Defaults do protótipo:** centro/ouro, Sweet fora, Saver filtrado, limpar linha no Aimed e a leitura final de 3,5 u + contorno são `[CONFIRMAR]`; o teste decide.
- **Toggle:** o título troca o modo no toque e persiste; a pausa aplica ao vivo ao voltar. O modo `?control=` vale só na sessão e não altera o save.
- **Rótulo:** mostra o SHA do último commit (docs incluídos); um commit de docs muda o SHA sem mudar o jogo.
- **ZIP local:** mostra `dev` no rótulo; no CI/Pages mostra o SHA. Regenerar com `npm run package` antes de enviar a portal; o SHA muda a cada build por causa dos timestamps.
- **Sem SDK de portal, sem música** e arte geométrica de placeholder continuam.
- **Aimed/arrasto** validado com mouse e no smoke; o dedo real no celular é o gate.

---

## 6. Primeiros 30 minutos (checklist da nova sessão)

1. Leia, nesta ordem: `AGENTS.md` → este handoff → `docs/gdd-keepie-uppie.md` (v1.13) → `docs/plano-controle-linha.md` → `docs/release/fix24-linha-espessura-e-comprimento.md` → `docs/release/f9-controle-linha.md` → `docs/release/fix23-capitulos-visuais-e-densidade.md`.
2. Confira o estado:
   ```bash
   git log --oneline -5
   git status
   npm ci
   npm run typecheck
   npm test          # 293 testes / 20 arquivos
   npm run build
   ```
3. Abra https://rigato.github.io/keepie-uppie/ e confirme o label `F9 · 0.13.1-exp · <sha> · LINHA`. Se o celular mostrar versão antiga, recarregue forçado.
4. **Pergunte ao usuário pelo teste da linha ajustada no celular** (manter/ajustar/eliminar). Não reabra as decisões já registradas sem pedido.
5. Se for implementar: siga a convenção **Fase / Lote / Bloco** e o contrato de entrega do `AGENTS.md`; commit + push ao concluir; atualize `docs/release/` e o GDD; suba a versão (`0.13.2-dev` / `0.14.0-dev`).
6. Não crie tag nem GitHub Release antes de teste humano e aprovação.

## 7. Como rodar, testar, empacotar e publicar

| Comando | O que faz |
|---|---|
| `npm run dev` | Vite com `host: true` (abre no celular na mesma rede) |
| `npm run typecheck` | `tsc --noEmit` |
| `npm test` | Vitest (293 testes / 20 arquivos) |
| `npm run build` | typecheck + build estático em `dist/` |
| `npm run preview` | serve `dist/` (HTTP, nunca `file://`) |
| `npm run test:e2e` | smoke Playwright contra um preview (`BASE_URL=` para outra URL/porta) |
| `npm run package` | build + validação + ZIP/manifest em `release/` |

### Publicação no Pages

- Push em `main` dispara `.github/workflows/deploy.yml` (typecheck + test + build + smoke + deploy).
- A fonte do Pages precisa ser GitHub Actions. Conferir:
  ```bash
  gh api repos/Rigato/keepie-uppie/pages
  ```
  `build_type` deve ser `workflow`.
- O rótulo no rodapé mostra fase, versão, o SHA do commit que gerou o build e o modo (`LINHA`/`TOQUE`).
- `?control=tap` e `?control=line` forçam o modo na sessão de teste; `?resetSave=1` zera o save.

### Pacote para portais

- `npm run package` gera `release/keepie-uppie-v0.13.1-exp.zip` (conteúdo de `dist/` na raiz) + `release/manifest.json`.
- `release/` é **gitignored**; o ZIP fica só local. Regenerar antes de enviar a um portal.
- Para o SHA correto no pacote: `GITHUB_SHA=<commit> npm run package`.
- Publicação futura: itch.io → GameFlare → Playgama → CrazyGames Basic. Na Playgama, vendorizar a Bridge mais recente e registrar versão + hash.

---

## 8. Mapa do repositório (delta 0.13.1-exp)

```text
src/
  core/
    control-scheme.ts      # NOVO: 'tap'|'line', default, resolução URL>save>default
    line-kick.ts           # NOVO: clamp, swept, espelho/cone, força, centro
    line-input-state.ts    # NOVO: máquina de estado da linha (pura)
    interactive-spawner.ts # allowSweet=false no modo linha
    kick.ts                # inalterado (modo toque)
  game/
    build-info.ts          # F9 / 0.13.1-exp; buildLabel(scheme)
    tuning.ts              # bloco TUNING.line (aditivo, [TESTE])
    debug-state.ts         # controlScheme/line*
    events.ts              # evento 'control-scheme'
    features.ts            # CONTROL_OVERRIDE (?control=)
  platform/storage.ts      # SaveV1.controlScheme aditivo
  ui/
    line-input.ts          # NOVO: desenho da linha (Phaser)
  scenes/
    PlayScene.ts           # integração da linha; caminho tap intocado
    TitleScene.ts          # toggle + hint + label do modo
    PauseScene.ts          # toggle + persistência
    ShopScene.ts           # rótulo com modo
    DebugOverlay.ts        # linha de debug
  main.ts                  # resolve controlScheme no boot; registry
scripts/
  smoke.mjs                # dois fluxos: tap 14 + line 4
  package.mjs              # aceita -exp (build 'exp')
tests/                     # 20 arquivos / 293 testes (3 novos de linha/controle)
docs/
  handoff-v3.1.md          # ESTE
  gdd-keepie-uppie.md      # v1.13 (experimento em §3.13/§7.5)
  plano-controle-linha.md  # plano/fonte do experimento (status F9 implementada)
  release/f9-controle-linha.md                  # histórico 0.13.0
  release/fix24-linha-espessura-e-comprimento.md # 0.13.1
  old/handoff-v3.0.md      # histórico (0.12.0)
```

**Arquivos que não devem ser tocados sem cuidado:**
- `PlayScene.ts` é o hub de integração: linha, `applyKick`, estamina, Chutão, Aimed, centro/medalha, Sweet/Saver e label passam por ele.
- `create()` resolve o `controlScheme` do registry (já resolvido no `main`); o `tap` path não pode ser refatorado por causa da linha.
- A linha é `scrollFactor 0` e depth 8.5: não a coloque dentro de `contentFront` nem acima do HUD.
- `chapter` no `spawner.ts` é 1-based; as regras de variante dependem disso.
- O `ThemeBackdrop`/`Parallax`/grid continuam separados; o scrim do topo é claro de propósito.

**Padrões que continuam valendo:**
- **Tuning é fonte única:** números de gameplay em `src/game/tuning.ts`; a linha está em `TUNING.line`.
- **Core puro:** regras de chute, câmera, colisão, spawn, mira, streak, estamina, economia, capítulos e linha não importam Phaser e têm teste.
- **Entidades não conhecem áudio/score/HUD:** devolvem um contato; a cena aplica e emite evento.
- **Plataforma:** o gameplay nunca pergunta o host; `PlatformService` com fallback (localStorage + memória). Bridge/CrazyGames ainda não integrados.
- **Save:** chave `save`; schema v1 aditivo: `bestMeters`, `totalCoins`, `muted`, `inventory`, `loadout`, `chapters`, `controlScheme`. `?resetSave=1` zera.
- **Áudio:** WebAudio sintetizado; unlock no primeiro gesto; suspende com a aba oculta.
- **Zoom de conteúdo:** `contentAnchor(cameraY, scale)` puro; câmera em 1; só `contentBack`/`contentFront` escalam, ancorados no centro da tela.
- **Pause/HUD:** HUD é `scrollFactor 0`; o pause abre pelo `pauseRect` no `pointerdown`.

---

## 9. Calibração atual (snapshot)

| Grupo | Valores |
|---|---|
| Mundo | 540×1080 · 20 u = 1 m · paredes 14 |
| Bola | raio 30 · rolagem 0,42 · teto 18 rad/s · giro de chute 5,5 · backspin 0,65 |
| Física | gravidade 1300 · queda máx. 900, +75 a cada 500 m até 1200 |
| Chute (toque) | 500–2200 · full drop 850 · fundo 626→872 +400 (curva 1,3) · lateral 0,75 · Perfect +60 |
| Toque/ângulo | alvo 75 · ângulo 75 · zona morta 6 · curva 0,8 · ápice 120 · buffer 160 ms · perfect 22% |
| Linha (F9 + fix24) | 20–121 u · espessura 3,5 · centro 22% (~13,3 u) · cone 20° · 500→2200 (curva 0,7) · fundo 80% +400 (1,3) · entrada 1200/+12% · cap 3000 · contorno +3 u/lado |
| Câmera | catraca 0,22 · follow 6 · topo 14% · zoom: gatilho 50%, máx. 12%, abre 8/s, fecha 4,5/s |
| Capítulos | C1 80/70 · C2 72/62 · C3 62/54 · C4 48/44 · C5 35/36 · Lenda 35/34 (obstáculo/interativo) |
| Medalhas | C1 15/3 · C2 40/6 · C3 80/10 · C4 120/15 · C5 200/20 (moedas/perfects) |
| Barreira | 152×32 · 0,72 · subida 620 · lateral 300–520 · variantes 2/3/5 |
| Breakable | 106×21 · rompe ≥1800 · reforçado 2400 (+3) · cofre 1500 (+4) |
| Birds | 37×21 / r11 · 240 u/s · bando 4 · grande 6 · mergulhador 120 |
| Bumper / Ramp | r34 · 0,9 · cd 350 / 120×14 a 35° · 0,95 · móvel ±60 · ramp dupla 200×150 |
| Zonas | vento 120×320 força 520 · nuvem 150×64 damp 0,55 lift −120 · shutter 170×22/2,4 s/150 · poço 112×112 r56 pull 900 |
| Coleta | moeda r13 · especial r18 valor 5 a partir de 400 m · mola 2850 · diagonal ±1200/2400 (30% após 250) · pickup r21 |
| Interativos | 1º em 18 m · passo 70→34 · pesos 12/12/8/7/7/4 · gates mira 300, pena 500, escudo 600, sweet 700 |
| Aimed | 3 s · 1200–3300 · arrasto 220 · zona morta 24 · default 50% · FIRE/timer no arrasto |
| Powerups | Magnet 15 s / r144 / pull 620 / captura 52 · Shield 12 s / −750 · Sweet 10 s / ×1,8 / ×1,5 · Pena 5 s / ×0,7 |
| Consumíveis | Magnet 45 s · Safety Net 1500/180 · Chutão 3025 · preços 125/75/100/60 · loadout 3 |
| Gol | 1º em 300 m · gap 400–600 m · vão 180×120 · postes 14 · +15 · estreito 500+/120/+25 |
| Streak | NICE 3 · GREAT 6 · ON FIRE 10 · febre 8 s ×2 · aura 56 · força +0,5%/chute até +5% |
| Estamina | 100 · custo 30 · regen 24/s · exaustão 1,2 s |
| UI | margem 28 · capítulo no topo (texto 24 / barra 38) · streak 64/76 · build no rodapé |

---

## 10. O que ler (fonte de verdade)

| Documento | Para quê |
|---|---|
| `AGENTS.md` | Regras permanentes + convenção Fase/Lote/Bloco + contrato de entrega |
| `docs/handoff-v3.1.md` | **Este documento** — estado, mapa e próximos passos |
| `docs/gdd-keepie-uppie.md` | **Design.** Regras, pilares, escopo, experimento em §3.13/§7.5, `[A DEFINIR]` |
| `docs/plano-controle-linha.md` | **Fonte do experimento** — decisões, defaults, arquitetura, F10 |
| `docs/release/fix24-linha-espessura-e-comprimento.md` | Nota da 0.13.1-exp (3,5 u/121 u, gates, teste) |
| `docs/release/f9-controle-linha.md` | Nota histórica da 0.13.0-exp |
| `docs/conteudo-capitulos.md` | Inventário, propostas N1–N16, plano por capítulo |
| `docs/release/fix23-capitulos-visuais-e-densidade.md` | Nota da 0.12.0 |
| `docs/playtest-mvp01.md` | Roteiro/resultado do playtest original |
| `docs/spec-tecnica-publicacao.md` | Requisitos de publicação (referência ativa) |
| `docs/plano-implementacao-mvp01.md` | Escopo do MVP, critérios B1–B5 (histórico) |
| `docs/plano-tecnico-mvp01.md` | Arquitetura e fases F0–F7 (histórico) |
| `docs/old/handoff-v3.0.md` | Handoff anterior (0.12.0, só histórico) |
| `docs/old/handoff-v2.0.md` | Handoff antigo (0.11.1, só histórico) |

---

## 11. Aberto: decisões e dívidas

### 11.1 Teste da 0.13.1-exp (gate imediato)

O usuário vai testar a linha ajustada no celular e devolver o que **manter, ajustar ou eliminar**. Observar:

1. **Desenho:** a linha de 3,5 u + contorno de 3 u por lado lê no claro/escuro? O dedo cobre a bola? Os 121 u são confortáveis?
2. **Direção:** o espelho sai como esperado? O cone de 20° incomoda?
3. **Força:** a altura é previsível? O fundo continua sendo o grande golpe? O bônus de entrada parece justo?
4. **Ritmo:** desenhar a cada chute é ritmo ou trabalho? O consumo no primeiro acerto resolve o quique?
5. **Centro/medalha:** o contador de perfects no modo linha faz sentido? O centro de ~13,3 u é alcançável? O ouro por centro é justo?
6. **Sistemas:** Sweet fora, Saver filtrado, Aimed por toque e linha limpa ao abrir — o que fica?
7. **Modo:** o toggle no título/pause é descoberto? O modo toque continua intacto?
8. **Capítulos/medalha:** o progresso e as medalhas continuam legíveis no modo linha?

### 11.2 Decisões de design em aberto

- `[A DEFINIR]` Se a linha for aprovada: substitui o toque ou vira opção permanente? Atualização do pilar 1 do GDD.
- `[A DEFINIR]` Arte/UI final da linha, onboarding e cópia do HUD (“CENTER” vs “PERFECT”).
- `[CONFIRMAR]` Ouro no modo linha: centro conta para a medalha (default) ou ouro só no toque?
- `[CONFIRMAR]` Streak Saver no modo linha: filtrar (default) ou redesenhar o efeito?
- `[CONFIRMAR]` Sweet Spot no modo linha: não spawnar (default) ou adaptar para o centro da medalha?
- `[CONFIRMAR]` Limpar a linha ao abrir o Aimed (default) ou mantê-la durante a mira?
- `[CONFIRMAR]` Comprimento 121, espessura 3,5 (com contorno de 3 u/lado), cone 20°, bônus de entrada 12%, centro 22% (~13,3 u).
- `[TESTE]` A linha fixa na tela + consumo resolve o feel? O jogador quer o comprimento maior/menor?
- `[A DEFINIR]` Tema/mundo e direção de arte final; áudio/música final; layout desktop.
- `[A DEFINIR]` N15 desafio diário e N16 skins — só depois do teste.
- `[CONFIRMAR]` Preços da loja 125/75/100/60; ímã 45 s vs 15 s; especial 400 m.
- `[CONFIRMAR]` Knobs de feel do toque: 75/75/zona 6/curva 0,8, queda 900→1200, buffer 160 ms, topo 14%, zoom 12%.
- `[CONFIRMAR]` Estamina 100/30/24/1,2 s; barreira 152×32/0,72/620/300–520; Chutão 3025 e Aimed 3300.
- `[TESTE]` Densidade 80→35, piso de 5 moedas, mix/limiares dos elementos novos, medalhas por capítulo.

### 11.3 Dívidas técnicas / limitações

- **Sem SDK de portal:** storage fallback local; Bridge Playgama e adapter CrazyGames não integrados.
- **Sem música** e arte ainda placeholder.
- **E2E local:** `scripts/smoke.mjs` depende de `?debug=1` e dos nomes dos campos da cena (renomear quebra; falha explícita). Rodar com `npm run test:e2e` e um preview em `:4173` (ou `BASE_URL=`).
- **Auto-pausa por visibilidade** não tem teste automatizado.
- **Aimed/arrasto e a linha** validados com mouse e no smoke; o dedo real no celular é o gate.
- **ZIP local** mostra `dev` no rótulo; no CI/Pages mostra o SHA.
- **`release/` é gitignored**; o ZIP não está versionado. Nenhuma tag/release criada.
- **Nextcloud:** é só o nome da pasta; ignorar o sync; não trabalhar fora da pasta do projeto.

---

## 12. Regras de trabalho (resumo do AGENTS)

1. Nome do jogo: **Keepie-Uppie**.
2. Toda documentação em `docs/`; documento substituído vai para `docs/old/` (nunca apagar sem decisão do usuário).
3. **Design é do usuário** (com o agente de design dele). Não feche decisão: registre `[CONFIRMAR]`/`[A DEFINIR]`.
4. **Subagentes:** usar o modelo definido no `AGENTS.md` (`opencode-go/deepseek-v4.1-flash#max`) salvo instrução explícita do usuário em contrário.
5. **Git:** commit + push ao concluir; `main` sempre com a última fase completa e jogável. Pages é o canal de teste do usuário (celular).
6. **Convenção:** Fase (entrega), Lote (trabalho paralelizado), Bloco (critério de aceite).
7. **Contrato de entrega:** fases sem pausa para validação; parar só por dúvida/problema importante; cada fase commit/push; a fase seguinte não entra no `main` até gates verdes; o usuário testa a última publicada e acumula comentários; decisões menores são documentadas.
8. **Unidade:** mundo 540×1080, 20 u = 1 m.

---

## 13. Próximos passos recomendados

1. **Receber o teste da linha** no celular e classificar cada item (desenho, direção, força, ritmo, centro, sistemas, modo).
2. **F10 — calibração/correções da linha** (uma versão, uma nota em `docs/release/`), com gates verdes, commit e push.
3. **Retomar a rodada de ajustes da 0.12.0** (transição, densidade, elementos, Aimed, ímã, streak, capítulos) depois do veredito da linha.
4. **Repetir o ciclo curto** até o veredito de "pronto para publicar".
5. **N15/N16** só se o teste mantiver a aprovação.
6. **Publicação nos portais:** itch.io → GameFlare → Playgama (vendorizar a Bridge mais recente) → CrazyGames Basic; gerar o ZIP com o SHA correto e validar cada upload.
7. Só depois da aprovação humana: tag e GitHub Release.

---

## 14. Prompt de kickoff (copiar para a nova sessão)

```text
Você é o agente de implementação do Keepie-Uppie, um arcade HTML5 vertical em Phaser 3 + TypeScript + Vite, no diretório /mnt/SSD-Secundario/Nextcloud/5-GameProjects/5-keepie-uppie.

A build atual é a 0.13.1-exp (F9 + fix24, código 8685b72), publicada em https://rigato.github.io/keepie-uppie/. A F9 entrega o experimento de controle por linha: o jogador desenha uma linha na tela e a bola é chutada ao cair contra ela; o build abre em LINHA e o toggle no título/pausa volta para TOQUE. O fix24 deixou a linha com 3,5 u de espessura e 121 u de comprimento máximo. O modo toque é o jogo aprovado da 0.12.0 e o fallback. A rodada de ajustes da 0.12.0 está pausada por este experimento. Está aguardando o teste do usuário no celular.

Antes de qualquer coisa:
1. Leia AGENTS.md, docs/handoff-v3.1.md, docs/gdd-keepie-uppie.md (v1.13), docs/plano-controle-linha.md, docs/release/fix24-linha-espessura-e-comprimento.md e docs/release/f9-controle-linha.md.
2. Rode git log --oneline -5, git status, npm ci, npm run typecheck e npm test (293 testes / 20 arquivos). Confira o rótulo F9 · 0.13.1-exp · <sha> · LINHA.
3. Não refaça as decisões aprovadas do toque (capítulos B, argolas removidas, Aimed dois estágios/3 s, teto 3300, Chutão 3025). Não feche decisão de design: registre [CONFIRMAR]/[A DEFINIR].
4. Siga a convenção Fase/Lote/Bloco e o contrato de entrega do AGENTS.md (commit + push ao concluir; main sempre jogável).
5. Subagentes: use o modelo definido no AGENTS.md salvo instrução explícita do usuário em contrário.
6. O primeiro passo é perguntar ao usuário pelo teste da linha ajustada no celular (manter/ajustar/eliminar) e transformar em F10; não comece features novas antes do feedback.

Quando for implementar, mantenha os números de gameplay em src/game/tuning.ts (linha em TUNING.line), a lógica pura em src/core/ com testes, e documente cada correção em docs/release/ com versão e SHA. Não crie tag nem GitHub Release antes de teste humano e aprovação.
```

---

## 15. Histórico recente (referência)

```text
8685b72 fix(0.13.1-exp): linha mais fina e curta (fix24)
c669c59 docs(0.13.0-exp): nota da F9, GDD v1.12 e handoff v3.1
1195779 feat(0.13.0-exp): controle por linha (experimento F9)
4deca9b docs(handoff): estado da 0.12.0 e proximos passos
23993e1 feat(0.12.0): capitulos, identidade visual, densidade e elementos novos
44dd815 docs(conteudo): mapa de capitulos, inventario e propostas de conteudo
48bd633 docs(playtest): registra rodada 1 e proposta de progressao
eb6fdb0 docs: estado da 0.11.1 aprovada e handoff v2.0
```
