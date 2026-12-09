# HANDOFF v2.0 — Keepie-Uppie

| | |
|---|---|
| **Documento** | Handoff de sessão (estado + próximos passos) |
| **Data** | 28/11/2026 |
| **Build publicada** | `0.11.1-mvp1` · F7 |
| **Commit de código** | `d2b93e2` (o SHA exibido no rodapé é o do último commit, inclusive docs — o build verificado no ar saiu de `d23000c`) |
| **Jogar** | https://rigato.github.io/keepie-uppie/ |
| **Pacote** | `release/keepie-uppie-v0.11.1-mvp1.zip` · 363,0 KiB · SHA-256 `1f7c64e5642454e003c4fbcb9c98b0adf06cf5a6e9987033133c3b2943993840` |
| **Status** | MVP01 (F0–F7) implementado e em ciclo de ajustes. A rodada **0.11.1** (zoom de conteúdo no centro da tela) foi **aprovada no celular em 28/11/2026** — usuário: "resolvido". Próximo marco: **playtest formal das 6 perguntas**. |
| **Fonte de design** | `docs/gdd-keepie-uppie.md` v1.9 — o GDD vence qualquer conflito com este documento |

Este handoff é autossuficiente para uma nova sessão continuar sem o histórico da conversa. Leia também `AGENTS.md`. O handoff anterior (v1.0, estado da 0.1.3) está em `docs/old/handoff-v1.0.md` e serve só como histórico.

> **Atualização 29/11/2026:** o playtest formal foi respondido (kick 4, perturbar 3, rota 2, streak 4, aimed 4, magnet 4). O usuário escolheu **B — capítulos dentro da run**, mantendo o endless; argolas removidas; Aimed em dois estágios com janela de 3 s; teto +10% no Aimed e no Chutão. O estado atual está em `docs/playtest-mvp01.md`, no GDD §7 e em `docs/conteudo-capitulos.md`; as seções 8.1 e 10 abaixo são o snapshot de 28/11 e estão superadas por esta nota.
>
> **Atualização 29/11/2026 (2):** a **0.12.0-mvp1 (F8)** implementou capítulos B, identidades visuais com transição de 60 m, densidade 80→35 m, os elementos aprovados N1–N13 e os ajustes do playtest. Está **aguardando teste no celular**; ver `docs/release/fix23-capitulos-visuais-e-densidade.md`. As seções 8.1 e 10 continuam sendo o snapshot de 28/11.

---

## 0. TL;DR

- O jogo é uma **embaixadinha vertical infinita**: a bola cai, o jogador toca para lançá-la; a altitude em metros é o placar.
- **F0–F7 estão concluídas e publicadas.** Depois do MVP vieram as rodadas 0.1.1–0.11.1, todas publicadas no Pages — a última (zoom de conteúdo) foi aprovada no celular em 28/11.
- O estado atual é **jogável e estável**: 221 testes, smoke 14/14 local e live, CI verde, pacote validado.
- **O próximo passo é o playtest formal das 6 perguntas** (`docs/playtest-mvp01.md`), com o usuário no celular. Depois: rodada consolidada de ajustes → publicação nos portais.
- **Não refaça F0–F7.** Não feche decisão de design: o design é do usuário (registre `[CONFIRMAR]`/`[A DEFINIR]`).
- Não crie tag nem GitHub Release antes do teste humano e da aprovação explícita.

---

## 1. O jogo em uma página

- **Gênero:** arcade de skill/timing, endless vertical, um input (toque/mouse).
- **Core:** só se chuta a bola **em queda**; o ângulo é oposto ao lado do toque; a força vem da queda desde o ápice (ápice curto, queda cheia alto). A partir de 80% da tela o ganho cresce — o chute no fundo é o "grande golpe".
- **Morte:** a bola cruza o fundo da tela. Nenhum obstáculo mata: ele perturba, desvia, quica ou drena.
- **Conteúdo atual:** barreira de 4 jogadores, breakable, birds/bando, bumper, ramp; moedas (incluindo a especial de 5), argolas, molas, pickups; Magnet e Aimed Shot; Perfect, streak e febre; gol com bônus; loja com 4 consumíveis e loadout de 3; barra de ativáveis; estamina.
- **Leitura de força:** chutes acima de 50% encolhem só o conteúdo de gameplay até 12%, **em torno do centro da tela**; campo, fundo, linha de morte e HUD ficam parados (câmera sempre em zoom 1).
- **Meta:** melhor altitude, moedas totais, inventário e loadout no dispositivo.
- **Plataforma:** HTML5 estático (Phaser 3 + TypeScript + Vite), mobile-first portrait; um ZIP para portais.

---

## 2. Onde o projeto está

### Fases concluídas (não refazer)

| Fase | Entrega | Commit |
|---|---|---|
| F0 | Fundação (Vite/Phaser, shell, save, áudio synth, Pages) | `568f97d` · `2a7b08d` |
| F1 | Core loop: chute, catraca, paredes, morte, retry | `f513078` |
| F2 | Hard/soft/breakable/birds + spawner por altitude | `bda2735` |
| F3 | Moedas, argolas, molas, pickups | `ff7cb2d` |
| F4 | Magnet e Aimed Shot (mira de 2 s) | `6539236` |
| F5 | Perfect, streak e febre | `b74aa74` |
| F6 | Pausa/mute, rastro, hit-stop, E2E | `44c32b2` |
| F7 | ZIP + validador + manifest, release, playtest | `1955c73` |
| Docs | Status do MVP e playtest | `300a66f` |

### Rodadas pós-MVP

| Versão | O que mudou | Veredito |
|---|---|---|
| **0.1.1** (`6287c4c`) | Alvo de toque 26→100, anel visível, queda mais lenta | "hitbox absurdamente difícil" |
| **0.1.2** (`be95a33`) | Alvo 100→60, anel oculto, flag `?ring=1` | "melhorou muito, mas ficou fácil; não precisa ser visível" |
| **0.1.3** (`dc4abe7`) | Elementos −20%, hard 150→100, câmera com folga | "ainda difícil e não divertido" |
| **0.1.4** (`0c913da`) | Queda máx. 900, toque 75, buffer de ápice 160 ms, câmera 26% | aprovada |
| **0.1.5** (`d10e06c`) | Céu claro, paleta de contraste, paralaxe de 2 camadas | aprovada |
| **0.1.6** (`1e7b610`) | Nuvens + Aimed Shot estilingue | aprovada |
| **0.1.7** (`c808312`) | Força do chute pela queda desde o ápice | aprovada |
| **0.1.8** (`30949e2`) | Bola mais alta na tela + metade de baixo 30%+ | aprovada ("ficou beeeem melhor") |
| **0.1.9** (`ceda973`) | Segundo estágio do fundo (80%→linha de morte) | aprovada ("ficou bom, vamos manter") |
| **0.2.0** (`5c46ef7`) | Dificuldade por ritmo: +75 u/s a cada 500 m, teto 1200 | aprovada (testou até 1200 m) |
| **0.3.0** (`b3a0d98`) | Bola de futebol, damping lateral 0,8, loja | cobertas pelo teste que gerou as rodadas 0.9+ |
| **0.4.0** (`a362935`) | Ativáveis na run, Bumper/Ramp/Shield/Sweet/Streak/Goal | idem |
| **0.4.1** (`440cc34`) | Rotação livre da bola em 3 camadas | idem |
| **0.5.0** (`90acf1c`) | Spawn sem sobreposição, padrões de moeda, especial, ímã 45 s | idem |
| **0.6.0** (`80d7fb3`) | Estamina contra farm + força do streak (+0,5%/chute até +5%) | idem — knobs `[TESTE]` |
| **0.7.0** (`0f3b592`) | Folhagem no lugar do soft + preços 2,5× (125/75/100/60) | idem — a folhagem virou barreira na 0.8 |
| **0.8.0** (`17bb239`) | Barreira de 4 jogadores + zoom por força | idem |
| **0.9.0** (`a737fe3`) | Câmera de transmissão 4%, HUD com contra-escala, moldura | substituída pela 0.11.0 |
| **0.10.0** (`043ae2a`) | Recuo de 12% no chute, volta no ápice | aprovou os elementos 12% menores; reprovou as barras laterais e o pause |
| **0.11.0** (`2bf936d`) | Campo fixo, só o conteúdo encolhe; pause consertado | aceito, mas o zoom ancorado na bola deslizava de lado |
| **0.11.1** (`d2b93e2`) | Zoom ancorado no centro da tela, sem deslize lateral | **aprovada no celular em 28/11 — "resolvido"** |

Notas de cada rodada em `docs/release/fix1…fix22`.

### O que está comprovado

- **221 testes unitários** em 16 arquivos (`npm test`), typecheck limpo.
- **Smoke E2E 14/14** em 390×844, local e live, zero erro de console.
- Build de produção ok (o aviso de chunk > 500 kB é pré-existente e aceito).
- **CI/Pages verde** no último commit (`d23000c`).
- Pacote validado: 3 arquivos, ~1,31 MB descompactado, 363,0 KiB zipado, maior path 25.
- Live com o label `F7 · 0.11.1-mvp1`; o SHA exibido (`d23000c`) é o do último commit de docs — o código é `d2b93e2`.
- Pages em GitHub Actions (`build_type: workflow`).

### O que está pendente

- **Playtest formal das 6 perguntas** (`docs/playtest-mvp01.md`): nenhuma resposta registrada ainda.
- Rodada consolidada de ajustes pós-playtest (nova versão + nota em `docs/release/`).
- **Publicação nos portais** (itch.io → GameFlare → Playgama com Bridge recente → CrazyGames Basic) — só depois do playtest e da aprovação humana; tag/release depois.
- Knobs de gameplay marcados `[CONFIRMAR]`/`[TESTE]` no GDD — não fechar sem teste humano.

### Dívidas técnicas conhecidas

- Auto-pausa por visibilidade existe, mas não tem teste automatizado.
- `arcApexY` não reseta no quique da barreira (mesmo comportamento do bumper) — observar no playtest.
- Arco de ~4,0 s no chute do fundo e degrau de 500 m em runs curtas — em observação.
- Bundle > 500 kB (aviso do Vite, pré-existente).
- Efeitos transitórios (`popLabel`, `showMiss`, `burst`) e o `aimUi` não escalam junto com o zoom de conteúdo.
- `BACKDROP_BLEED` 80 continua no código, mas a câmera em zoom 1 nunca o revela.

---

## 3. Primeiros 30 minutos (checklist da nova sessão)

1. Leia, nesta ordem: `AGENTS.md` → este handoff → `docs/gdd-keepie-uppie.md` → `docs/playtest-mvp01.md`. Os planos (`plano-implementacao-mvp01.md`, `plano-tecnico-mvp01.md`) são históricos da execução F0–F7.
2. Confira o estado:
   ```bash
   git log --oneline -8
   git status
   npm ci
   npm run typecheck
   npm test          # 221 testes
   npm run build
   ```
3. Abra https://rigato.github.io/keepie-uppie/ e confirme o rótulo `F7 · 0.11.1-mvp1 · <sha>`. Se o celular mostrar versão antiga, recarregue forçado.
4. **Pergunte ao usuário se é hora de começar o playtest formal** (as 6 perguntas) ou se há mais algum ajuste acumulado do teste no celular. O zoom da 0.11.1 já foi aprovado — não reabra esse assunto sem pedido.
5. Se for implementar: siga a convenção **Fase / Lote / Bloco** e o contrato de entrega do `AGENTS.md`; commit + push ao concluir; atualize `docs/release/` e suba a versão (`0.11.2-dev` / `0.11.2-mvp1`).
6. Não crie tag nem GitHub Release antes de teste humano e aprovação.

---

## 4. Como rodar, testar, empacotar e publicar

| Comando | O que faz |
|---|---|
| `npm run dev` | Vite com `host: true` (abre no celular na mesma rede) |
| `npm run typecheck` | `tsc --noEmit` |
| `npm test` | Vitest (221 testes / 16 arquivos) |
| `npm run build` | typecheck + build estático em `dist/` |
| `npm run preview` | serve `dist/` (HTTP, nunca `file://`) |
| `npm run test:e2e` | smoke Playwright contra um preview em `:4173` (`BASE_URL=` para outra URL) |
| `npm run package` | build + validação + ZIP/manifest em `release/` |

### Publicação no Pages

- Push em `main` dispara `.github/workflows/deploy.yml` (typecheck + test + build + smoke + deploy).
- **A fonte do Pages precisa ser GitHub Actions.** Se voltar para "Deploy from a branch", o site publica o `index.html` de origem e quebra. Conferir com:
  ```bash
  gh api repos/Rigato/keepie-uppie/pages
  ```
  `build_type` deve ser `workflow`. Já houve um incidente assim; corrigido na F2.
- O rótulo no rodapé mostra fase, versão e o SHA do commit que gerou o build. Commits docs-only também mudam o SHA exibido.

### Pacote para portais

- `npm run package` gera `release/keepie-uppie-vX.Y.Z-mvp1.zip` (conteúdo de `dist/` na raiz) + `release/manifest.json`.
- A pasta `release/` é **gitignored**; o ZIP fica só local. Regenerar antes de enviar a um portal.
- Para o SHA correto no pacote: `GITHUB_SHA=<commit> npm run package`.
- Limites validados: 3 arquivos, ~1,31 MB descompactado, ~363 KB zipado, maior path 25.
- Publicação futura: itch.io → GameFlare → Playgama → CrazyGames Basic. **Na Playgama, vendorizar a Bridge mais recente** (`github.com/Playgama/bridge`) e registrar versão + hash — um projeto anterior foi avaliado com warning de Bridge desatualizada.

---

## 5. Mapa do repositório

```text
src/
  main.ts                 # shell, escolha do adapter, boot do Phaser, registry
  styles.css              # shell portrait + rails desktop
  platform/               # boot.ts, fallback.ts, storage.ts, types.ts
  game/
    tuning.ts             # TODOS os números de gameplay (fonte única)
    features.ts           # flags de apresentação (?ring=1)
    contracts.ts          # BallLike, EntityKind, ObstacleSpawn, InteractiveSpawn...
    events.ts             # event bus tipado
    palette.ts / config.ts / build-info.ts / debug-state.ts
  core/                   # lógica pura sem Phaser (testável)
    kick.ts camera.ts collision.ts math.ts
    spawner.ts interactive-spawner.ts spawn-layout.ts coin-patterns.ts
    aim.ts streak.ts stamina.ts difficulty.ts
    ball-spin.ts consumables.ts shop.ts goal.ts
  objects/
    goal.ts
    obstacles/            # barrier, breakable, birds, bumper, ramp + registry
    interactives/         # coin, ring, spring, pickup + registry
  scenes/
    TitleScene.ts (Boot+Title) PlayScene.ts PauseScene.ts ShopScene.ts DebugOverlay.ts
  ui/                     # hud, powerup-hud, stamina-bar, consumable-bar,
                          # consumable-icons, aim, backdrop, ball, parallax,
                          # shop-card, shop-loadout
  fx/audio.ts             # WebAudio sintetizado, sem arquivos
tests/                    # 16 arquivos Vitest (221 testes)
scripts/
  smoke.mjs               # E2E Playwright
  package.mjs             # validador + ZIP + manifest
docs/                     # GDD, handoff-v2.0, playtest, planos, spec, release/, old/
```

**Padrões importantes:**

- **Tuning é fonte única:** qualquer número de gameplay vive em `src/game/tuning.ts`. Não hardcodar em cena/entidade.
- **Core puro:** regras que decidem o jogo (chute, câmera, colisão, spawn, mira, streak, estamina, economia) não importam Phaser e têm teste.
- **Entidades não conhecem áudio/score/HUD:** devolvem um contato (result + normal/impulso); a cena aplica e emite evento.
- **Contratos de entidade:** `objects/obstacles/types.ts` e `objects/interactives/types.ts`; registries em `index.ts`.
- **Plataforma:** o gameplay nunca pergunta o host; `PlatformService` com fallback (localStorage + memória). Bridge/CrazyGames ainda não integrados.
- **Save:** chave `save` (prefixo `keepie.` no fallback), schema v1: `bestMeters`, `totalCoins`, `muted`, `inventory`, `loadout`. `?resetSave=1` zera.
- **Áudio:** WebAudio sintetizado; nada de arquivo; unlock no primeiro gesto; suspende com a aba oculta.
- **Zoom de conteúdo:** `contentAnchor(cameraY, scale)` puro em `src/core/camera.ts`; a câmera fica em 1 e só `contentBack`/`contentFront` escalam, ancorados no centro da tela. Não volte a ancorar na bola (foi o bug da 0.11.0).
- **Pause/HUD:** nada de contêiner de tela com contra-escala (quebrou o hit-test na 0.9.0). HUD é `scrollFactor 0` normal; o pause abre pelo `pauseRect` no `pointerdown`, com a câmera em qualquer posição.

---

## 6. Calibração atual (snapshot)

| Grupo | Valores atuais |
|---|---|
| Mundo | 540×1080 · 20 u = 1 m · paredes 14 |
| Bola | raio 30 · rolagem 0,42 · teto 18 rad/s · giro de chute 5,5 · backspin 0,65 · damping 0,8/s |
| Física | gravidade 1300 · queda máx. 900 (sobe em degraus até 1200) |
| Chute | 500–2200 u/s · curva 0,7 · queda cheia 850 · fundo 626→872 +400 (curva 1,3) · lateral 0,75 · perfect +60 |
| Toque | alvo 75 · ângulo 60 · tolerância de ápice 120 · buffer 160 ms · janela perfect 22% |
| Câmera | catraca 0,22 · follow 6 · topo 14% · zoom de conteúdo: gatilho 50%, máx. 12%, abre 8/s, fecha 4,5/s |
| Barreira | 152×32 · restitution 0,72 · subida mín. 620 · lateral 300+12% até 520 |
| Breakable | 106×21 · rompe ≥1800 |
| Birds | 37×21 / r11 · 240 u/s · bando 4 por 3,6 s · desvio 260 |
| Bumper / Ramp | r34 · 0,9 · cd 350 / 120×14 a 35° · 0,95 |
| Spawn | 1º em 28 m · passo 200→110 até 1500 m · folga 12 · 16 tentativas · 4 níveis |
| Mix de obstáculos | `[barrier, breakable, bird, bumper, ramp]` em 0/300/600/1200 = `[67,33,0,0,0]` / `[42,33,25,0,0]` / `[25,28,24,14,9]` / `[17,23,25,19,16]` |
| Coleta | moeda r13 · especial r18 valor 5 a partir de 400 m · argola r50/aro 8/pass 55% · burst 8 · mola 70×18 (2850, cd 350) · pickup r21 |
| Interativos | 1º em 18 m · passo 70→36 até 1200 m · padrões 34/18/16/16/9/7 · peso da moeda 50→55→60 |
| Aimed | janela 2 s · arrasto 220 · zona morta 24 · 1200–3000 · default 50% |
| Powerups | Magnet 15 s / r144 / 620 · Shield 12 s / −750 · Sweet 10 s / ×1,8 / ×1,5 |
| Consumíveis | Magnet 45 s · Safety Net 1500 / 180 · Chutão 2750 · preços 125/75/100/60 · loadout 3 · 1 carga/tipo/run |
| Gol | 1º em 200 m · gap 400–600 m · vão 180×120 · postes 14 · +15 moedas |
| Streak | NICE 3 · GREAT 6 · ON FIRE 10 · febre 8 s ×2 · aura 56 · força +0,5%/chute até +5% |
| Estamina | 100 · custo 30 · regen 24/s · exaustão 1,2 s |
| UI | margem 28 |

---

## 7. O que ler (fonte de verdade)

| Documento | Para quê |
|---|---|
| `AGENTS.md` | Regras permanentes + convenção Fase/Lote/Bloco + contrato de entrega |
| `docs/handoff-v2.0.md` | **Este documento** — estado, mapa e próximos passos |
| `docs/gdd-keepie-uppie.md` | **Design.** Regras, pilares, escopo, `[A DEFINIR]` |
| `docs/playtest-mvp01.md` | Roteiro e formulário das 6 perguntas |
| `docs/plano-implementacao-mvp01.md` | Escopo do MVP, critérios B1–B5 (histórico) |
| `docs/plano-tecnico-mvp01.md` | Arquitetura e fases F0–F7 (histórico de execução) |
| `docs/spec-tecnica-publicacao.md` | Requisitos de publicação (referência ativa) |
| `docs/release/f0.md` … `f6.md` | Nota de cada fase |
| `docs/release/fix1…fix22` | Histórico dos ajustes pós-MVP |
| `docs/readme-keepie-uppie.md` | Readme executivo (status) |
| `docs/old/handoff-v1.0.md` | Handoff antigo (estado da 0.1.3, só histórico) |

---

## 8. Aberto: decisões e dívidas

### 8.1 Playtest formal (6 perguntas)

1. O kick é gostoso?
2. Perturbar > matar?
3. Rota com propósito?
4. Streak puxa "mais uma run"?
5. Aimed Shot é poder, não freio?
6. Magnet dá suco?

Formulário e roteiro em `docs/playtest-mvp01.md`. **Nenhuma resposta registrada ainda.** O playtest é o gate para a publicação.

### 8.2 Decisões de design em aberto

- `[A DEFINIR]` Tema/mundo e direção de arte final (MVP é minimalismo geométrico).
- `[A DEFINIR]` Áudio/música final (MVP tem SFX sintetizados; sem música).
- `[A DEFINIR]` Layout desktop: hoje portrait-first; em 16:9 o campo fica estreito (255 px em 907×510; 360 em 1280×720).
- `[A DEFINIR]` Tier "Depois" da proposta 0.3 (Crosswind, Shutter, Midas, Volley, Biome, Daily Modifier) — só entra com aprovação do usuário.
- `[CONFIRMAR]` Preços da loja 125/75/100/60; duração do ímã 45 s (consumível) vs 15 s (pickup); especial a partir de 400 m.
- `[CONFIRMAR]` Knobs de feel: toque 75, ângulo 60, queda 900→1200, buffer 160 ms, topo 14%, zoom 12%.
- `[CONFIRMAR]` Estamina: 100/30/24/1,2 s — se o farm ainda compensar, endurecer `kickCost` ou `recoverMs`.
- `[CONFIRMAR]` Barreira: 152×32, quique 0,72, subida 620, lateral 300–520.

### 8.3 Dívidas técnicas / limitações

- **Sem SDK de portal:** storage fallback local; Bridge Playgama e adapter CrazyGames não integrados. Publicação é o próximo grande bloco.
- **Sem música** e arte ainda placeholder.
- **E2E local, fora do CI local:** `scripts/smoke.mjs` depende de `?debug=1` e dos nomes dos campos da cena (renomear quebra; falha explícita). Rodar com `npm run test:e2e` e um preview em `:4173`. No CI ele roda contra o build.
- **Auto-pausa por visibilidade** não tem teste automatizado.
- **Aimed Shot/arrasto** validado com mouse e no smoke; falta o dedo real no playtest.
- **ZIP local** mostra `dev` no rótulo; no CI/Pages mostra o SHA.
- **`release/` é gitignored**; o ZIP não está versionado. Nenhuma tag/release criada.
- **Nextcloud:** é só o nome da pasta; o usuário pediu para ignorar o sync. Não trabalhar fora da pasta do projeto.

---

## 9. Regras de trabalho (resumo do AGENTS)

1. Nome do jogo: **Keepie-Uppie**.
2. Toda documentação em `docs/`; documento substituído vai para `docs/old/` (nunca apagar sem decisão do usuário).
3. **Design é do usuário** (com o agente de design dele). Não feche decisão: registre `[CONFIRMAR]`/`[A DEFINIR]`.
4. **Subagentes:** `opencode-go/deepseek-v4.1-flash#max`, salvo pedido explícito do usuário. A regra é do `AGENTS.md`; nas rodadas 0.5–0.8 e 0.11 rodou HY4 free high sem limite, com fallback para o DeepSeek.
5. **Git:** commit + push ao concluir; `main` sempre com a última fase completa e jogável. Pages é o canal de teste do usuário (celular).
6. **Convenção:** Fase (entrega), Lote (trabalho paralelizado), Bloco (critério de aceite).
7. **Contrato de entrega:** fases sem pausa para validação; parar só por dúvida/problema importante; cada fase commit/push; a fase seguinte não entra no `main` até gates verdes; o usuário testa a última publicada e acumula comentários; decisões menores são documentadas.
8. **Unidade:** mundo 540×1080, 20 u = 1 m.

---

## 10. Próximos passos recomendados

1. **Rodar o playtest formal das 6 perguntas** com o usuário no celular (`docs/playtest-mvp01.md`); registrar as respostas no próprio documento.
2. Transformar as respostas em uma **rodada consolidada de ajustes** (uma versão, uma nota em `docs/release/`), com gates verdes, commit e push.
3. Repetir o ciclo curto de teste no celular até o veredito de "pronto para publicar".
4. **Publicação nos portais:** itch.io → GameFlare → Playgama (vendorizar a Bridge mais recente) → CrazyGames Basic; gerar o ZIP com o SHA correto e validar cada upload.
5. Só depois da aprovação humana: tag e GitHub Release.
6. Pós-MVP (fora do escopo atual): tema/biomas, música, save-AD, multiball, online, itens do tier "Depois".

---

## 11. Prompt de kickoff (copiar para a nova sessão)

```text
Você é o agente de implementação do Keepie-Uppie, um arcade HTML5 vertical em Phaser 3 + TypeScript + Vite, no diretório /mnt/SSD-Secundario/Nextcloud/5-GameProjects/5-keepie-uppie.

O MVP01 (F0–F7) está implementado e publicado em https://rigato.github.io/keepie-uppie/. A build atual é 0.11.1-mvp1 (código d2b93e2; docs d23000c) e o zoom de conteúdo centrado na tela foi aprovado no celular em 28/11. O próximo marco é o playtest formal das 6 perguntas.

Antes de qualquer coisa:
1. Leia AGENTS.md, docs/handoff-v2.0.md, docs/gdd-keepie-uppie.md e docs/playtest-mvp01.md.
2. Rode git log --oneline -8, git status, npm ci, npm run typecheck e npm test (221 testes). Confira o rótulo publicado (F7 · 0.11.1-mvp1 · <sha>).
3. Não refaça as fases F0–F7. Não feche decisão de design: o design é do usuário; registre [CONFIRMAR]/[A DEFINIR].
4. Siga a convenção Fase/Lote/Bloco e o contrato de entrega do AGENTS.md (commit + push ao concluir; main sempre jogável; subagentes em opencode-go/deepseek-v4.1-flash#max, salvo pedido do usuário).
5. O primeiro passo é perguntar ao usuário se é hora de começar o playtest das 6 perguntas ou se há ajustes acumulados. O zoom da 0.11.1 está aprovado — não reabra sem pedido.

Quando for implementar, mantenha os números de gameplay em src/game/tuning.ts, a lógica pura em src/core/ com testes, e documente cada correção em docs/release/ com versão e SHA do pacote. Não crie tag nem GitHub Release antes de teste humano e aprovação.
```

---

## 12. Histórico de commits recentes (referência)

```text
d23000c docs(0.11.1): GDD v1.8, readme e nota do fix22
d2b93e2 fix(0.11.1): ancora o zoom do conteudo no centro da tela
e610dfd docs(release): label da 0.11.0 acompanha o ultimo commit de docs
030a872 docs(release): confirma 0.11.0 no Pages e smoke live
3e72e6c docs(0.11.0): GDD v1.7, readme e nota do fix21
2bf936d fix(0.11.0): campo fixo, conteudo encolhe em torno da bola e pause consertado
7371a95 docs(0.10.0): GDD v1.6, readme e nota do fix20
043ae2a 0.10.0: camera recua 12% no chute e volta no apice
0325d62 docs(0.8.0): GDD v1.4, readme e nota do fix18
17bb239 0.8.0: barreira de jogadores e zoom por forca
```

---

## 13. Gotchas e troubleshooting

| Sintoma | Causa provável / o que fazer |
|---|---|
| Site sem estilo/JS, HTML com `src/main.ts` | Pages voltou para "Deploy from a branch"; pôr em GitHub Actions e reexecutar o Deploy |
| Celular mostra build antigo | cache do Pages; recarregar forçado; conferir o rótulo `F7 · 0.11.1-mvp1 · sha` |
| Objetos "deslizam" no zoom do chute | a âncora voltou a seguir a bola; o correto é `contentAnchor(cameraY, scale)` no centro da tela (`270, cameraY + 540`) |
| Objetos param na borda no zoom | câmera voltou a dar zoom; ela deve ficar em 1 e só o conteúdo escalar |
| Anel de pontos não aparece | é o padrão (build publicável); `?ring=1` liga |
| `window.keepie` undefined | precisa de `?debug=1`; o smoke usa isso |
| Save antigo/lixo | `?resetSave=1` |
| E2E falha no boot | precisa de preview em `:4173` (`BASE_URL=`) e Chromium (`CHROME_PATH` ou `/usr/bin/chromium`) |
| `npm run package` falha "dist/index.html ausente" | rodar `npm run build` antes (o script `package` já faz) |
| ZIP rejeitado por path/arquivos | o validador falha antes; ver `release/manifest.json` |
| Áudio sem som no iOS | primeiro gesto destrava; não criar AudioContext no load |
| Mute não persiste | conferir o save e o botão da pausa |
| Bola "presa" no topo | conferir `camera.ratchetAt/maxTop` (0,22/0,14) |
| Pause não abre com a câmera rolada | o HUD não pode ter contêiner com contra-escala; o pause usa `screenY = y − cameraY` no `pointerdown` |
| Chute fraco no fundo | conferir `deepStartDrop/deepFullDrop/deepBonus` (626/872/400) |
| Farm de toques no ápice | conferir estamina (`kickCost` 30, `recoverMs` 1200) |
