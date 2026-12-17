# HANDOFF v3.0 — Keepie-Uppie

| | |
|---|---|
| **Documento** | Handoff de sessão (estado + próximos passos) |
| **Data** | 09/12/2026 (build de 29/11/2026) |
| **Build** | `0.12.0-mvp1` · F8 · código `23993e1` |
| **Jogar** | https://rigato.github.io/keepie-uppie/ |
| **Pacote** | `release/keepie-uppie-v0.12.0-mvp1.zip` · 372,6 KiB · SHA-256 `7b64d5193b8d59f08697c476397a7ee502018204954d311749800d49fc6206db` |
| **Status** | 0.12.0 implementada, publicada e **aguardando teste no celular**. A próxima etapa é a rodada consolidada de ajustes do teste — **não começar features novas antes do feedback**. |
| **Fonte de design** | `docs/gdd-keepie-uppie.md` v1.11 · conteúdo: `docs/conteudo-capitulos.md` |

Este handoff é autossuficiente para uma nova sessão continuar sem o histórico da conversa. Leia também `AGENTS.md`. O handoff anterior (v2.0, estado da 0.11.1) está em `docs/old/handoff-v2.0.md` e serve só como histórico.

> **Sobre o rótulo:** o rodapé mostra o SHA do **último commit** (inclusive docs). Um commit só de docs muda o SHA sem mudar o jogo. O código da 0.12.0 é `23993e1`; se o rodapé mostrar outro SHA, confira o commit de docs.

---

## 0. TL;DR

- **0.12.0-mvp1 (F8) está no ar** com capítulos B, identidades visuais com transição de 60 m, densidade 80→35 m, os elementos aprovados N1–N13 e os ajustes do playtest.
- O core continua o mesmo: embaixadinha vertical infinita; a altura em metros é o placar; obstáculos perturbam, não matam.
- **237 testes**, smoke **14/14 local e live**, CI/Pages verde, pacote validado (3 arquivos, 1.342,9 KiB descompactado, 372,6 KiB zipado).
- **Próximo passo:** o usuário testa no celular e devolve a lista de manter/ajustar/eliminar (transição, densidade, elementos, Aimed, ímã, streak). Depois: uma rodada consolidada, uma nota em `docs/release/`, gates verdes, commit/push.
- **Não refaça as decisões aprovadas:** capítulos B, argolas removidas, Aimed em dois estágios/3 s, teto Aimed 3300 e Chutão 3025.
- **Não crie tag nem GitHub Release** antes do teste humano e da aprovação explícita.
- **Fora desta build:** desafio diário (N15), skins (N16), tema/arte final, música, publicação nos portais.

---

## 1. O jogo em uma página

- **Gênero:** arcade de skill/timing, endless vertical, um input (toque/mouse).
- **Core:** só se chuta a bola **em queda**; o ângulo é oposto ao lado do toque; a força vem da queda desde o ápice. De 80% da tela para baixo o ganho cresce — o fundo é o "grande golpe".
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
- **Meta:** melhor altitude, moedas totais, inventário e loadout no dispositivo; agora também **melhor altitude e medalha por capítulo**.
- **Plataforma:** HTML5 estático (Phaser 3 + TypeScript + Vite), mobile-first portrait; um ZIP para portais.

---

## 2. O que a 0.12.0 entregou

### 2.1 Capítulos B + medalhas + save

- Dados/funções puros em `src/core/chapters.ts`: `CHAPTERS`, `chapterAt`, `chapterProgressAt`, `chapterBlendAt`, `obstacleStepAt`, `interactiveStepAt`, `medalFor`.
- A run continua na meta: `CHAPTER COMPLETE` + medalha + banner do próximo capítulo; sem pausar input.
- HUD de capítulo no topo (nome + barra até a meta) em `src/ui/chapter-hud.ts`; banner curto de entrada/conclusão (~1,6 s) com placa local.
- Medalhas: bronze = chegar à meta; prata = meta + moedas; ouro = meta + moedas + perfects (números por capítulo em `TUNING.chapters`).
- Save: `SaveV1.chapters` (aditivo, saves antigos ganham `{}`); melhor altitude e melhor medalha por capítulo. O título mostra o capítulo mais alto e a medalha; a tela de morte mostra o capítulo e as medalhas da run.
- O primeiro banner do C1 **não** é disparado no boot (evita cobrir a bola no spawn); o HUD já anuncia o C1.

### 2.2 Identidade visual e transição

- `src/game/chapter-themes.ts`: paleta por capítulo (céu, arquibancada, paredes, grid, nuvens, estrelas, astro e accent) + `blendThemes`/`themeAt` puros.
- A transição é **contínua numa faixa de 60 m** em torno da fronteira (`190–310`, `440–560`, `940–1060`, `1440–1560`, `1940–2060`). O mix de conteúdo também entra suavemente nos primeiros 60 m do capítulo.
- `src/ui/theme-backdrop.ts`: fundo temático (mesma geometria do antigo) sem grid; o grid animado do `PlayScene` usa `theme.grid`/`theme.gridStrong`.
- `src/ui/parallax.ts`: nuvens, estrelas determinísticas, sol/lua/planeta e riscos de vento com as cores do tema; o título usa o tema C3 por padrão.
- O **scrim do topo continua claro** e o HUD escuro em todos os capítulos; os chips de powerup ganharam fundo mais opaco para ler no escuro.
- O **rótulo de build foi para o rodapé** (com fundo claro), porque o topo agora é do capítulo/streak.

### 2.3 Densidade

- Obstáculos **80 m no C1 → 35 m no C5/Lenda**, com gradiente dentro de cada capítulo; interativos 70→34 m.
- **Piso de densidade** em `PlayScene.updateDensityFloor`: se a faixa visível não tem obstáculo, interativo nem gol, injeta uma trilha de 5 moedas na faixa. Corrige o "pior momento" do playtest (tela vazia).
- O passo antigo era 200→110 m (3,7→2 telas); a tela tem 54 m.

### 2.4 Elementos novos (primeira passada, todos aprovados)

| ID | Elemento | Como entra |
|---|---|---|
| N1 | Barreira 2/3/5 jogadores | `spec.variant` `'2'|'3'|'5'`; `spec.width` = count×38 |
| N2 | Breakable reforçado | `variant:'reinforced'`; `breakSpeed 2400`; +3 moedas |
| N13 | Cofre/piñata | `variant:'vault'`; `breakSpeed 1500`; +4 moedas |
| N3 | Bando maior / mergulhador | `flockSize 6` / `variant:'dive'` (C4) |
| N4 | Bumper móvel | `moveAmplitude 60` + `moveSpeed 1.15` |
| N5 | Ramp dupla | `kind:'rampDouble'` (o spawner troca `ramp`+`'double'`) |
| N6 | Rajada de vento | `kind:'wind'`; `forceX ±520` |
| N7 | Nuvem macia | `kind:'cloud'`; contato `damp` + `cloudLift` |
| N8 | Shutter rítmico | `kind:'shutter'`; sobe/desce em 2,4 s |
| N9 | Poço gravitacional | `kind:'well'`; atração 900 u/s² em r56 |
| N10 | Goal estreito | `variant:'narrow'`; vão 120; +25 moedas; a partir de 500 m |
| N11 | Pena (queda lenta) | `pickupFeather`; 5 s; queda ×0,7 |
| N12 | Mola diagonal | `variant:'diagonal'`; `launchX ±1200`, `launchY −2400` |

- O mix por capítulo está em `TUNING.spawn.chapterMix`; as variantes em `TUNING.spawn.variantChance`.
- **Atenção:** em `src/core/spawner.ts` a variável `chapter` é **1-based** (C1=1); as regras de variante usam `>=2`, `>=3`, `>=4`. Não troque por índice 0-based sem ajustar as condições.
- **N15 (desafio diário) e N16 (skins)** não entraram; ficam para a próxima leva se o teste mantiver a aprovação.

### 2.5 Ajustes do playtest

- **Aimed Shot em dois estágios:** 1º toque na bola arma/congela; **soltar não dispara**; arrastar inicia a janela de 3 s; 2º toque no **FIRE** dispara; timeout auto-dispara com força média se necessário. Teto 3000→**3300**.
- **Chutão:** 2750→**3025** (Perfect +60 = 3085; passa da mola, `[TESTE]`).
- **Ímã confiável:** lead do alvo (`magnetLeadSeconds 0.03`) + captura garantida dentro de `magnetCaptureRadius 52`; a bola rápida não deixa a moeda para trás.
- **Assist de direção:** raio do ângulo 60→**75**, zona morta 6, curva 0,8; seta curta no sentido do chute (~170 ms) como feedback pós-ação, sem preview.
- **Streak visual:** barra de 10 pips com marcos em 3/6/10 + texto `STREAK N · TIER · +x%`.
- **Argolas removidas** do spawn; o peso foi redistribuído (mola/ímã/mira/escudo/sweet/pena = 12/12/8/7/7/4).
- **Mira:** o `AimUi` ganhou painel claro atrás dos textos e o botão FIRE; o primeiro toque não dispara.

---

## 3. O que está comprovado

- **237 testes** em 17 arquivos (`npm test`), typecheck limpo.
- **Smoke E2E 14/14** em 390×844, local e live, zero erro de console.
- Build de produção ok (aviso de chunk > 500 kB é pré-existente e aceito).
- **CI/Pages verde** no commit `23993e1`; live com o label `F8 · 0.12.0-mvp1`.
- Pacote validado: 3 arquivos, 1.342,9 KiB descompactado, 372,6 KiB zipado, maior path 25; SHA-256 `7b64…06db`.
- Pages em GitHub Actions (`build_type: workflow`).
- Teste visual headless em altitudes 240/260/400/510/700/1010/1200/1510/1800/2050: capítulos, temas, nuvens/estrelas, sol/lua/planeta, wind/well/shutter/rampDouble/feather/spring/goal renderizam; sem pageerror.

## 4. O que está pendente

- **Teste da 0.12.0 no celular** pelo usuário: transição, densidade, elementos, Aimed dois estágios, ímã, barra de streak, capítulos/metas.
- **Rodada consolidada de ajustes** pós-teste (uma versão + nota em `docs/release/`), com gates verdes, commit e push.
- **N15/N16** (desafio diário e skins) só se continuarem aprovados depois do teste.
- **Publicação nos portais** (itch.io → GameFlare → Playgama com Bridge recente → CrazyGames Basic) — só depois do teste e da aprovação humana; tag/release depois.
- Knobs de gameplay marcados `[CONFIRMAR]`/`[TESTE]` no GDD — não fechar sem teste humano.

## 5. Dívidas técnicas / pontos de atenção

- Nomes e paletas dos capítulos são **de trabalho**; o tema/arte final continua `[A DEFINIR]`.
- Os elementos N1–N13 são **primeira passada**; densidade, mix, força e leitura precisam do teste no celular.
- O banner de capítulo (~1,6 s) pode cobrir um trecho do topo; já foi reduzido, mas observar se atrapalha.
- O Aimed em dois estágios congela o jogo até o jogador arrastar/tocar FIRE; o hint `DRAG TO AIM · TAP FIRE` é a saída. Se o teste mostrar hesitação, adicionar um CANCEL ou um timeout de segurança na próxima rodada.
- `chapters`/medalhas só acompanham a passagem normal; um teleporte de debug que pula capítulos pode completar só o capítulo anterior (não é caso de jogo).
- O `Chutão` com Perfect (3085) supera a mola (2850); balanceamento `[TESTE]`.
- O `ThemeBackdrop` só redesenha quando o tema muda; o `Parallax` desenha todo frame; o grid é redesenhado no update.
- `?debug=1` mostra o painel de debug, inclusive o build/estado; o build normal não tem.
- O ZIP local é gitignored; regenerar com `npm run package` antes de enviar a um portal. O label do ZIP local mostra `dev`; no CI/Pages mostra o SHA.
- O rótulo do rodapé agora fica no **rodapé**; o topo é capítulo/streak. O debug overlay cobre o canto inferior esquerdo.
- Ainda sem SDK de portal, sem música e com arte geométrica de placeholder.

---

## 6. Primeiros 30 minutos (checklist da nova sessão)

1. Leia, nesta ordem: `AGENTS.md` → este handoff → `docs/gdd-keepie-uppie.md` (v1.11) → `docs/conteudo-capitulos.md` → `docs/release/fix23-capitulos-visuais-e-densidade.md` → `docs/playtest-mvp01.md`.
2. Confira o estado:
   ```bash
   git log --oneline -5
   git status
   npm ci
   npm run typecheck
   npm test          # 237 testes
   npm run build
   ```
3. Abra https://rigato.github.io/keepie-uppie/ e confirme o label `F8 · 0.12.0-mvp1 · <sha>`. Se o celular mostrar versão antiga, recarregue forçado.
4. **Pergunte ao usuário pela lista de ajustes do teste da 0.12.0** (manter/ajustar/eliminar). Não reabra decisões já aprovadas sem pedido.
5. Se for implementar: siga a convenção **Fase / Lote / Bloco** e o contrato de entrega do `AGENTS.md`; commit + push ao concluir; atualize `docs/release/` e suba a versão (`0.12.1-dev` / `0.12.1-mvp1`).
6. Não crie tag nem GitHub Release antes de teste humano e aprovação.

## 7. Como rodar, testar, empacotar e publicar

| Comando | O que faz |
|---|---|
| `npm run dev` | Vite com `host: true` (abre no celular na mesma rede) |
| `npm run typecheck` | `tsc --noEmit` |
| `npm test` | Vitest (237 testes / 17 arquivos) |
| `npm run build` | typecheck + build estático em `dist/` |
| `npm run preview` | serve `dist/` (HTTP, nunca `file://`) |
| `npm run test:e2e` | smoke Playwright contra um preview em `:4173` (`BASE_URL=` para outra URL) |
| `npm run package` | build + validação + ZIP/manifest em `release/` |

### Publicação no Pages

- Push em `main` dispara `.github/workflows/deploy.yml` (typecheck + test + build + smoke + deploy).
- A fonte do Pages precisa ser GitHub Actions. Se voltar para "Deploy from a branch", o site publica o `index.html` de origem e quebra. Conferir:
  ```bash
  gh api repos/Rigato/keepie-uppie/pages
  ```
  `build_type` deve ser `workflow`.
- O rótulo no rodapé mostra fase, versão e o SHA do commit que gerou o build; commits docs-only também mudam o SHA.

### Pacote para portais

- `npm run package` gera `release/keepie-uppie-vX.Y.Z-mvp1.zip` (conteúdo de `dist/` na raiz) + `release/manifest.json`.
- `release/` é **gitignored**; o ZIP fica só local. Regenerar antes de enviar a um portal.
- Para o SHA correto no pacote: `GITHUB_SHA=<commit> npm run package`.
- Publicação futura: itch.io → GameFlare → Playgama → CrazyGames Basic. Na Playgama, vendorizar a Bridge mais recente e registrar versão + hash.

---

## 8. Mapa do repositório (delta 0.12.0)

```text
src/
  core/
    chapters.ts            # NOVO: dados/funções puras dos capítulos
    spawner.ts             # mix por capítulo, densidade 80→35, variantes
    interactive-spawner.ts # sem argola; pena; mola diagonal; gates
    kick.ts                # assist de direção (raio 75, zona morta, curva)
  game/
    chapter-themes.ts      # NOVO: paletas + blendThemes/themeAt
    tuning.ts              # capítulos, elementos novos, Aimed 3s/3300, Chutão 3025
    contracts.ts           # novos kinds/fields (wind/cloud/shutter/well/rampDouble/feather)
  objects/
    obstacles/
      ramp-double.ts       # NOVO
      ramp-visual.ts       # NOVO (helper de desenho)
      wind.ts cloud.ts shutter.ts well.ts   # NOVOS
      barrier.ts breakable.ts birds.ts bumper.ts ramp.ts  # variantes
    interactives/
      pickup.ts            # pena (pickupFeather)
      spring.ts            # mola diagonal
      index.ts
  ui/
    chapter-hud.ts         # NOVO: rótulo/barra/banners/medalhas
    theme-backdrop.ts      # NOVO: fundo temático
    parallax.ts            # nuvens + estrelas + sol/lua/planeta
    aim.ts                 # FIRE, dois estágios, 3 s
    powerup-hud.ts         # chip da pena
  scenes/
    PlayScene.ts           # integração de capítulos, temas, piso, força/damp/moedas/pena
    TitleScene.ts          # capítulo/medalha no título
  platform/storage.ts      # SaveV1.chapters (aditivo)
tests/                     # 17 arquivos / 237 testes (chapter-themes novo)
docs/
  handoff-v3.0.md          # ESTE
  gdd-keepie-uppie.md      # v1.11
  conteudo-capitulos.md    # mapa/inventário/propostas
  release/fix23-capitulos-visuais-e-densidade.md
  playtest-mvp01.md
  release/fix1…fix22       # histórico
  old/handoff-v2.0.md      # histórico (0.11.1)
```

**Arquivos que não devem ser tocados sem cuidado:**
- `PlayScene.ts` é o hub de integração; mudanças de tema/capítulo/spawner passam por ele.
- `chapter` no `spawner.ts` é 1-based; as regras de variante dependem disso.
- O `ThemeBackdrop` e o `Parallax` são separados: o primeiro desenha céu/arquibancada/paredes/linha; o segundo desenha nuvens/estrelas/astro/riscos. O grid é do `PlayScene`.
- O `scrim` do topo é claro de propósito; o HUD é escuro. Não coloque conteúdo de gameplay que precise de leitura sob o scrim.

**Padrões que continuam valendo:**
- **Tuning é fonte única:** números de gameplay em `src/game/tuning.ts`; não hardcodar em cena/entidade.
- **Core puro:** regras de chute, câmera, colisão, spawn, mira, streak, estamina, economia e capítulos não importam Phaser e têm teste.
- **Entidades não conhecem áudio/score/HUD:** devolvem um contato; a cena aplica e emite evento.
- **Contratos de entidade:** `objects/obstacles/types.ts` e `objects/interactives/types.ts`; registries em `index.ts`.
- **Plataforma:** o gameplay nunca pergunta o host; `PlatformService` com fallback (localStorage + memória). Bridge/CrazyGames ainda não integrados.
- **Save:** chave `save`; schema v1 aditivo: `bestMeters`, `totalCoins`, `muted`, `inventory`, `loadout`, `chapters`. `?resetSave=1` zera.
- **Áudio:** WebAudio sintetizado; nada de arquivo; unlock no primeiro gesto; suspende com a aba oculta.
- **Zoom de conteúdo:** `contentAnchor(cameraY, scale)` puro; câmera em 1; só `contentBack`/`contentFront` escalam, ancorados no centro da tela. Não volte a ancorar na bola.
- **Pause/HUD:** nada de contêiner de tela com contra-escala; HUD é `scrollFactor 0`; o pause abre pelo `pauseRect` no `pointerdown`.

---

## 9. Calibração atual (snapshot)

| Grupo | Valores |
|---|---|
| Mundo | 540×1080 · 20 u = 1 m · paredes 14 |
| Bola | raio 30 · rolagem 0,42 · teto 18 rad/s · giro de chute 5,5 · backspin 0,65 |
| Física | gravidade 1300 · queda máx. 900, +75 a cada 500 m até 1200 |
| Chute | 500–2200 · full drop 850 · fundo 626→872 +400 (curva 1,3) · lateral 0,75 · Perfect +60 |
| Toque/ângulo | alvo 75 · ângulo 75 · zona morta 6 · curva 0,8 · ápice 120 · buffer 160 ms · perfect 22% |
| Câmera | catraca 0,22 · follow 6 · topo 14% · zoom: gatilho 50%, máx. 12%, abre 8/s, fecha 4,5/s |
| Capítulos | C1 80/70 · C2 72/62 · C3 62/54 · C4 48/44 · C5 35/36 · Lenda 35/34 (obstáculo/interativo) |
| Medalhas | C1 15/3 · C2 40/6 · C3 80/10 · C4 120/15 · C5 200/20 (moedas/perfects) |
| Barreira | 152×32 · 0,72 · subida 620 · lateral 300–520 · variantes 2/3/5 |
| Breakable | 106×21 · rompe ≥1800 · reforçado 2400 (+3) · cofre 1500 (+4) |
| Birds | 37×21 / r11 · 240 u/s · bando 4 · grande 6 · mergulhador 120 |
| Bumper / Ramp | r34 · 0,9 · cd 350 / 120×14 a 35° · 0,95 · móvel ±60 · ramp dupla 200×150 |
| Zonas | vento 120×320 força 520 · nuvem 150×64 damp 0,55 lift −120 · shutter 170×22/2,4 s/150 · poço 112×112 r56 pull 900 |
| Coleta | moeda r13 · especial r18 valor 5 a partir de 400 m · argola **removida** · mola 2850 · diagonal ±1200/2400 (30% após 250) · pickup r21 |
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
| `docs/handoff-v3.0.md` | **Este documento** — estado, mapa e próximos passos |
| `docs/gdd-keepie-uppie.md` | **Design.** Regras, pilares, escopo, `[A DEFINIR]` |
| `docs/conteudo-capitulos.md` | Inventário, propostas N1–N16, plano por capítulo |
| `docs/release/fix23-capitulos-visuais-e-densidade.md` | Nota da 0.12.0 |
| `docs/playtest-mvp01.md` | Roteiro/resultado do playtest original |
| `docs/spec-tecnica-publicacao.md` | Requisitos de publicação (referência ativa) |
| `docs/plano-implementacao-mvp01.md` | Escopo do MVP, critérios B1–B5 (histórico) |
| `docs/plano-tecnico-mvp01.md` | Arquitetura e fases F0–F7 (histórico) |
| `docs/old/handoff-v2.0.md` | Handoff anterior (0.11.1, só histórico) |
| `docs/old/handoff-v1.0.md` | Handoff antigo (0.1.3, só histórico) |

---

## 11. Aberto: decisões e dívidas

### 11.1 Teste da 0.12.0 (gate imediato)

O usuário vai testar no celular e devolver o que **manter, ajustar ou eliminar**. Observar especialmente:

1. **Transição entre capítulos** (190–310, 440–560, 940–1060, 1440–1560, 1940–2060): suave o bastante? O banner atrapalha?
2. **Densidade**: a tela ainda fica vazia? O piso aparece demais? O passo 80→35 é confortável?
3. **Elementos novos**: quais ficam, quais mudam, quais saem? A leitura de vento/nuvem/shutter/poço/pena é clara?
4. **Aimed em dois estágios**: o FIRE é descoberto? O timer no arrasto é justo? A pausa inicial incomoda?
5. **Ímã**: a bola rápida ainda perde moeda? O puxão parece confiável?
6. **Streak**: a barra de 10 pips ensina o próximo marco?
7. **Capítulos/metas/medalhas**: a meta é visível? A medalha motiva? O save/título/death mostram o progresso?

### 11.2 Decisões de design em aberto

- `[A DEFINIR]` Tema/mundo e direção de arte final (a 0.12.0 usa placeholders por capítulo).
- `[A DEFINIR]` Áudio/música final (SFX sintetizados; sem música).
- `[A DEFINIR]` Layout desktop (portrait-first; 16:9 estreito).
- `[A DEFINIR]` N15 desafio diário e N16 skins — só depois do teste.
- `[A DEFINIR]` O gancho de longo prazo B funciona? O teste decide se continua, se muda para A (campanha) ou C (meta).
- `[CONFIRMAR]` Preços da loja 125/75/100/60; ímã 45 s vs 15 s; especial 400 m.
- `[CONFIRMAR]` Knobs de feel: toque 75, ângulo 75/zona 6/curva 0,8, queda 900→1200, buffer 160 ms, topo 14%, zoom 12%.
- `[CONFIRMAR]` Estamina 100/30/24/1,2 s; barreira 152×32/0,72/620/300–520.
- `[CONFIRMAR]` Chutão 3025 e Aimed 3300 (o Perfect do Chutão passa da mola).
- `[TESTE]` Densidade 80→35, piso de 5 moedas, mix/limiares dos elementos novos, medalhas por capítulo.

### 11.3 Dívidas técnicas / limitações

- **Sem SDK de portal:** storage fallback local; Bridge Playgama e adapter CrazyGames não integrados. Publicação é o próximo grande bloco.
- **Sem música** e arte ainda placeholder.
- **E2E local, fora do CI local:** `scripts/smoke.mjs` depende de `?debug=1` e dos nomes dos campos da cena (renomear quebra; falha explícita). Rodar com `npm run test:e2e` e um preview em `:4173`. No CI ele roda contra o build.
- **Auto-pausa por visibilidade** não tem teste automatizado.
- **Aimed/arrasto** validado com mouse e no smoke; o dedo real no celular é o gate.
- **ZIP local** mostra `dev` no rótulo; no CI/Pages mostra o SHA.
- **`release/` é gitignored**; o ZIP não está versionado. Nenhuma tag/release criada.
- **Nextcloud:** é só o nome da pasta; ignorar o sync; não trabalhar fora da pasta do projeto.

---

## 12. Regras de trabalho (resumo do AGENTS)

1. Nome do jogo: **Keepie-Uppie**.
2. Toda documentação em `docs/`; documento substituído vai para `docs/old/` (nunca apagar sem decisão do usuário).
3. **Design é do usuário** (com o agente de design dele). Não feche decisão: registre `[CONFIRMAR]`/`[A DEFINIR]`.
4. **Subagentes:** preferência atual do usuário (e da memória): `opencode/hy4-flash-free#high` primeiro; se a quota acabar/falhar, `opencode-go/deepseek-v4.1-flash#max`. O `AGENTS.md` ainda diz DeepSeek como padrão, mas a instrução explícita do usuário vence.
5. **Git:** commit + push ao concluir; `main` sempre com a última fase completa e jogável. Pages é o canal de teste do usuário (celular).
6. **Convenção:** Fase (entrega), Lote (trabalho paralelizado), Bloco (critério de aceite).
7. **Contrato de entrega:** fases sem pausa para validação; parar só por dúvida/problema importante; cada fase commit/push; a fase seguinte não entra no `main` até gates verdes; o usuário testa a última publicada e acumula comentários; decisões menores são documentadas.
8. **Unidade:** mundo 540×1080, 20 u = 1 m.

---

## 13. Próximos passos recomendados

1. **Receber o teste da 0.12.0** no celular e classificar cada item (transição, densidade, elemento, Aimed, ímã, streak, capítulo).
2. **Rodada consolidada de ajustes** (uma versão, uma nota em `docs/release/`), com gates verdes, commit e push.
3. **Repetir o ciclo curto** até o veredito de "pronto para publicar".
4. **N15/N16** só se o teste mantiver a aprovação.
5. **Publicação nos portais:** itch.io → GameFlare → Playgama (vendorizar a Bridge mais recente) → CrazyGames Basic; gerar o ZIP com o SHA correto e validar cada upload.
6. Só depois da aprovação humana: tag e GitHub Release.

---

## 14. Prompt de kickoff (copiar para a nova sessão)

```text
Você é o agente de implementação do Keepie-Uppie, um arcade HTML5 vertical em Phaser 3 + TypeScript + Vite, no diretório /mnt/SSD-Secundario/Nextcloud/5-GameProjects/5-keepie-uppie.

A build atual é a 0.12.0-mvp1 (F8, código 23993e1), publicada em https://rigato.github.io/keepie-uppie/. A 0.12.0 entregou capítulos B dentro do endless, identidades visuais com transição de 60 m, densidade 80→35 m, os elementos aprovados N1–N13 e os ajustes do playtest (Aimed em dois estágios/3 s, Chutão 3025, ímã confiável, assist de direção, barra de streak, argolas removidas). Está aguardando o teste do usuário no celular.

Antes de qualquer coisa:
1. Leia AGENTS.md, docs/handoff-v3.0.md, docs/gdd-keepie-uppie.md, docs/conteudo-capitulos.md e docs/release/fix23-capitulos-visuais-e-densidade.md.
2. Rode git log --oneline -5, git status, npm ci, npm run typecheck e npm test (237 testes). Confira o rótulo F8 · 0.12.0-mvp1 · <sha>.
3. Não refaça as decisões aprovadas (capítulos B, argolas removidas, Aimed dois estágios/3 s, teto 3300, Chutão 3025). Não feche decisão de design: registre [CONFIRMAR]/[A DEFINIR].
4. Siga a convenção Fase/Lote/Bloco e o contrato de entrega do AGENTS.md (commit + push ao concluir; main sempre jogável).
5. Subagentes: use opencode/hy4-flash-free#high primeiro; se a quota acabar/falhar, opencode-go/deepseek-v4.1-flash#max.
6. O primeiro passo é perguntar ao usuário pela lista de ajustes do teste da 0.12.0 (manter/ajustar/eliminar) e transformar em uma rodada consolidada. Não comece features novas antes do feedback.

Quando for implementar, mantenha os números de gameplay em src/game/tuning.ts, a lógica pura em src/core/ com testes, e documente cada correção em docs/release/ com versão e SHA. Não crie tag nem GitHub Release antes de teste humano e aprovação.
```

---

## 15. Histórico recente (referência)

```text
23993e1 feat(0.12.0): capitulos, identidade visual, densidade e elementos novos
44dd815 docs(conteudo): mapa de capitulos, inventario e propostas de conteudo
48bd633 docs(playtest): registra rodada 1 e proposta de progressao
eb6fdb0 docs: estado da 0.11.1 aprovada e handoff v2.0
d23000c docs(0.11.1): GDD v1.8, readme e nota do fix22
d2b93e2 fix(0.11.1): ancora o zoom do conteudo no centro da tela
```
