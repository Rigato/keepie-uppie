# Fix 22 — Zoom do conteúdo ancorado no centro da tela

| | |
|---|---|
| **Data** | 28/11/2026 |
| **Build** | `0.11.1-mvp1` · F7 · `d2b93e2` |
| **Pacote** | `release/keepie-uppie-v0.11.1-mvp1.zip` · 363,0 KiB · SHA-256 `1f7c64e5642454e003c4fbcb9c98b0adf06cf5a6e9987033133c3b2943993840` |
| **URL** | https://rigato.github.io/keepie-uppie/ |
| **Veredito** | **aprovado no celular em 28/11/2026** — usuário: "resolvido" |

## O pedido

> "melhorou mas não ficou perfeito. O ato de zoom out e zoom in está fazendo os objetos parecerem
> se mover lateralmente."

O campo fixo e o pause da 0.11.0 foram aceitos. O que reprovou foi a **direção do movimento** do
conteúdo durante a escala.

## A causa

A 0.11.0 ancorava a escala na bola: `âncora = bola · (1 − s)`. Com a bola fora do centro, todo ponto
do conteúdo ganha o mesmo deslocamento lateral em relação a um zoom centrado:

```
A + s·P = bola + s·(P − bola)
        = [C + s·(P − C)] + (1 − s)·(bola − C)
```

ou seja, um **dolly** (a câmera mantém o sujeito parado e o fundo desliza), não um **zoom** (tudo se
abre ou fecha em torno do centro do quadro). Com a bola em `x = 430`, centro em 270 e `s = 0,88`,
todos os pontos ganhavam **+19,2 px** de deslocamento lateral uniforme. Em jogo a bola ainda tem
`vx`, então a âncora se movia junto e o arrasto aumentava.

## A correção

`contentAnchor` passou a receber `cameraY` e a escala, e devolve o centro visual da tela:

```
x = (largura / 2) · (1 − s)
y = (cameraY + altura / 2) · (1 − s)
```

Com isso os objetos se aproximam do centro **radialmente e simetricamente** quando a escala abre, e
se afastam quando fecha — a leitura de uma câmera recuando, sem nada deslizando de lado. O campo,
as paredes, o grid, o fundo, a linha de morte e o HUD continuam fixos; a câmera continua em zoom 1.

**Efeito colateral assumido:** a bola também se desloca na direção do centro — até 12% da distância
dela ao centro (com a bola em `x = 430`, 19,2 px). É o comportamento de qualquer objeto num zoom
real. No momento do toque o recuo já está fechando e perto de 1, e o alvo de 75 u continua cobrindo
a bola visual com folga.

## Prova

### Trace do chute com a bola fora do centro (`x = 430`, 45 amostras, ~40 ms)

- `cameras.main.zoom` **mín = máx = 1** em todas as amostras.
- Escala mínima **0,88000001**; `contentFront` e `contentBack` com a mesma escala.
- Erro da âncora em X e Y (frente e fundo): **0** contra a fórmula do centro da tela.
- No quadro de escala máxima (`cameraY = -2200,6`):

| Ponto | Em escala 1 | 0.11.0 (âncora na bola) | 0.11.1 (centro da tela) |
|---|---:|---:|---:|
| `x = 100` | 100 | 139,6 | **120,4** |
| `x = 440` | 440 | 438,8 | **419,6** |
| bola (`x = 430`) | 430 | 430 | **410,8** |

A 0.11.0 somava **+19,2 px** nos dois pontos (deslize). A 0.11.1 dá **+20,4** à esquerda e **−20,4**
à direita: simétrico em torno de 270. A bola anda −19,2 px, como qualquer objeto.

### Pixels e capturas

- **Paredes:** amostras em x≈2 e x≈537 em 5 alturas → **10/10 pares idênticos** entre a cena em 0,88
  e em 1; cor exata de `wall`, zero `stands`. Campo e grid não mudam de posição.
- **Pause:** com a câmera em `cameraY -2219` o menu abre e o RESUME volta.
- Capturas em `/tmp/opencode/`: `zoomcenter-1.png` (bola em 430,700 em escala 1),
  `zoomcenter-wide.png` (mesma cena em 0,88) e `zoomcenter-pause.png`.

### Smoke

O passo da barra agora usa a bola em `x = 430` e falha se a âncora voltar a seguir a bola: confere
`contentFront.x/y` contra o centro da tela e a câmera em 1. Texto do passo:
`conteúdo ×0.883→0.998 (âncora 31.6, … câmera 1)`.

### Gates

| Gate | Resultado |
|---|---|
| `npm run typecheck` | limpo |
| `npm test` | **221/221** (16 arquivos) |
| `npm run build` | ok (aviso de chunk > 500 kB pré-existente) |
| Smoke 390×844 local | **14/14**, zero erro de console |
| Smoke live | **14/14**, zero erro de console |
| CI (Pages) | verde |
| `git diff --check` | limpo |

## Publicação

- Live em https://rigato.github.io/keepie-uppie/ com o label `F7 · 0.11.1-mvp1` (o sha exibido é o
  do último commit de docs; o código é `d2b93e2`).
- Pacote gerado com `GITHUB_SHA=d2b93e2`.

## Veredito

Testado no celular em 28/11/2026: **aprovado**. O usuário respondeu "resolvido" — o abrir/fechar
agora lê como câmera recuando, sem o deslize lateral da 0.11.0. O deslocamento residual da bola em
direção ao centro (até 12% da distância) não foi apontado como incômodo.

## Knobs

`kickZoomMax` 0,12 · `kickZoomThreshold` 0,5 · `zoomOpenSpeed` 8 · `zoomCloseSpeed` 4,5 — inalterados
e `[TESTE]`. O que mudou foi só o ponto de ancoragem da escala.

No teste no celular, observar se o abrir/fechar agora lê como câmera recuando (sem deslize lateral)
e se o pequeno deslocamento da bola em direção ao centro incomoda. Se incomodar, a alternativa é
reduzir `kickZoomMax`; manter a âncora na bola não é opção, porque é ela que causa o deslize.
