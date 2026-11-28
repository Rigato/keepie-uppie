# Fix 21 — Campo fixo, só o conteúdo encolhe e pause consertado

| | |
|---|---|
| **Data** | 28/11/2026 |
| **Build** | `0.11.0-mvp1` · F7 · `2bf936d` |
| **Pacote** | `release/keepie-uppie-v0.11.0-mvp1.zip` · 363,0 KiB · SHA-256 `606d33e6899cb8a4a755a3952498f18e60e65d9e9c5d365fcffa91cc692a15f5` |
| **URL** | https://rigato.github.io/keepie-uppie/ |

> **Correção posterior (0.11.1):** a escala ancorada na bola fazia o conteúdo deslizar lateralmente
> junto com ela. A 0.11.1 ancora a escala no centro da tela —
> `docs/release/fix22-zoom-no-centro-da-tela.md`.

## O pedido

> "ficou mais perceptível a redução do tamanho dos elementos. Mas gostaria que a área de jogo não
> sofresse essa redução (essa barras laterais que aparecem). Outro problema é que o botão de pause
> parece não funcionar mais."

O tamanho dos elementos da 0.10.0 foi **aprovado**. O que reprovou:

1. o **campo encolhia junto** com o zoom da câmera e revelava a arquibancada nas laterais — as
   "barras laterais";
2. o **pause parou de responder**.

## O que estava errado na 0.10

- **Campo encolhendo.** O efeito era `cameras.main.setZoom`, que escala o mundo inteiro — paredes,
  grid, fundo e elementos — em torno do centro da tela. Para o zoom não mostrar vazio, o backdrop
  transbordava (`BACKDROP_BLEED` 80) e as laterais revelavam a faixa de `stands`. Era exatamente a
  leitura de "barras laterais".
- **Pause quebrado.** Regressão da 0.9.0, não do efeito novo: o HUD vivia num `uiRoot` com
  contra-escala e os filhos eram reparentados com `setScrollFactor(1)` para o hit-test do Phaser
  continuar funcionando. Quando a câmera rolava, o toque deixava de cair no botão. Reproduzido com a
  câmera em `cameraY 0` (abria), `-544` (não abria) e `-2219` (não abria), mesmo com o zoom já
  fechado.

## A 0.11

### Campo fixo, conteúdo ancorado na bola

A câmera **nunca muda de zoom** (fica em 1). O backdrop, as paredes, o grid, o parallax, o scrim, a
linha de morte e o HUD ficam exatamente onde estavam — nenhuma barra lateral aparece.

Só o **conteúdo de gameplay** encolhe, dentro de dois containers de mundo:

- `contentBack` (depth 6.9, atrás do scrim): gols (4), obstáculos (5) e moedas/interativos (6);
- `contentFront` (depth 9, à frente do scrim): febre (8), rastro/anel/aura do ímã (9), bola (10) e
  escudo (11). A ordem interna é reordenada por `sort('depth')` para preservar os depths de antes.

A transformação é `T(p) = B + s·(p − B)`, com `B` o centro da bola e `s` a escala (0,88 no chute
cheio). A função pura `contentAnchor(ballX, ballY, scale)` devolve a posição do container:

```
x = ballX · (1 − s)
y = ballY · (1 − s)
```

A bola fica **ancorada no mesmo ponto da tela**; o resto se aproxima dela pelo mesmo fator. Como
bola e obstáculo recebem a mesma escala em torno da bola, a distância visual entre as bordas é a
distância de colisão multiplicada por `s` — o contato visual continua acontecendo no mesmo instante
da hitbox. Física, mira, catraca, spawn e colisão não mudaram.

Fases, gatilho e tempos continuam os da 0.10: acima de **50%** da força, escala alvo **0,88**,
abertura **8/s**, fechamento **4,5/s**, fechando no ápice (`vy >= 0`). Em escala 1 os containers
ficam em escala 1 e posição 0 — o quadro é o mesmo de antes do efeito. Create, retry e morte resetam
para 1.

### Pause

O `uiRoot` e o loop de reparentação saem. O HUD volta a ser um conjunto normal de objetos
`scrollFactor 0`, depth 100/101/102, sem contra-escala. O toque no `pauseRect` agora abre o menu
**direto no `pointerdown`**, descontando só o scroll vertical (`screenY = y − cameraY`); o
`pauseZone` continua existindo e o guard de `openPause` evita abrir duas vezes. Funciona com a
câmera no topo, no meio ou em `cameraY -2219`.

## Prova

### Trace do chute cheio (130 amostras, ~40 ms)

| t (ms) | escala conteúdo | âncora front x / y | zoom da câmera | bola y | vy | fase |
|---:|---:|---:|---:|---:|---:|---|
| 702 | 1,0000 | 0,00 / 0,00 | 1 | 950 | −2660 | open |
| 1152 | 0,8838 | 31,38 / −8,63 | 1 | −74 | −2098 | open |
| 1319 | 0,8810 | 32,13 / −48,00 | 1 | −403 | −1882 | open |
| 2802 | 0,9042 | 25,87 / −167,51 | 1 | −1748 | 44 | closing |
| 3835 | 0,9991 | 0,25 / −1,00 | 1 | −1093 | 900 | closing |
| 6702 | 1,0000 | 0,00 / 0,00 | 1 | 1487 | 900 | closing |

- `cameras.main.zoom` **mín = máx = 1** em todos os 130 frames.
- Escala mínima **0,88000001** (12%) e volta a > 0,99 no ápice/queda, com a curva da 0.10.
- Erro máximo da âncora (`front/back x/y` vs `ball·(1 − escala)`) = **0**.
- O `ballView` na tela não se move: `max |screenX − ball.x| = 0` e
  `max |screenY − (ball.y − cameraY)| = 2,3e−13`.

### Pixels (capturas em `/tmp/opencode/`)

- **Paredes:** 40 amostras em x≈2 e x≈537 → **40/40 idênticas** entre a cena em 0,88 e em 1; 31 com
  a cor exata de `wall`, **0 com cor de `stands`**. Fundo e grid também não mudam de posição.
- **Bola:** 78×77 px na cena encolhida vs 88×87 px em escala 1 → razão **0,886 / 0,885**; centro
  idêntico nas duas.
- **Moeda:** 33 px vs 37 px → razão **0,892**.
- **HUD:** bboxes idênticos em posição e tamanho (pause, ALTITUDE, stamina).
- Capturas: `content-wide.png`, `content-zoom1.png`, `content-apex.png`, `content-back.png` e
  `pause-scrolled.png`.

### Pause

Repro com a câmera em `-2219`, `-500` e `0`: **abriu e o RESUME voltou** nas três. O smoke cobre o
caso de `cameraY -500` a cada execução.

### Gates

| Gate | Resultado |
|---|---|
| `npm run typecheck` | limpo |
| `npm test` | **220/220** (16 arquivos; 4 novos de `contentAnchor`) |
| `npm run build` | ok (aviso de chunk > 500 kB pré-existente) |
| Smoke 390×844 local | **14/14**, zero erro de console |
| Smoke live | **14/14**, zero erro de console |
| CI (Pages) | verde — run `46185420788` |
| `git diff --check` | limpo |

## Publicação

- CI do Pages verde no código (`2bf936d`): typecheck, **220 testes**, build e smoke 14/14; as rodadas
  seguintes, só de docs, também ficaram verdes (`46185420788` e `46185630570`).
- Live em https://rigato.github.io/keepie-uppie/ com o label `F7 · 0.11.0-mvp1` — o sha exibido é o
  do último commit de docs; o código é `2bf936d`. O JS live confirma `0.11.0-mvp1` e `contentFront`;
  smoke live 14/14, zero erro.
- Pacote gerado com `GITHUB_SHA=2bf936d`.

## Knobs e o que observar

`kickZoomMax` 0,12 · `kickZoomThreshold` 0,5 · `zoomOpenSpeed` 8 · `zoomCloseSpeed` 4,5 — todos
`[TESTE]` e inalterados. O que mudou é **onde** a escala é aplicada, não a dose.

No teste no celular, observar:

- se o encolhimento ancorado na bola dá a sensação de afastamento sem mexer no campo;
- se algum elemento fica visualmente "solto" da hitbox perto das paredes (a bola encolhida pode
  parecer quicar ~2 u antes da parede — o raio visual é 12% menor durante o efeito);
- o pause em qualquer ponto da run, principalmente depois de subir bastante.

Efeitos transitórios (`popLabel`, `showMiss`, `burst`) e o `aimUi` ficam fora dos containers e não
escalam — são efêmeros/HUD. O `BACKDROP_BLEED` 80 continua no código, mas com a câmera em 1 nunca é
revelado.
