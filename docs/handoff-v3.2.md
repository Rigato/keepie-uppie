# HANDOFF v3.2 — Keepie-Uppie

| | |
|---|---|
| **Documento** | Handoff de sessão (estado + próximos passos) |
| **Data** | 17/12/2026 |
| **Build** | `0.12.0-mvp1` · F8 (toque restaurado) · código restaurado `23993e1` (árvore `4deca9b`) |
| **Jogar** | https://rigato.github.io/keepie-uppie/ |
| **Pacote** | `release/keepie-uppie-v0.12.0-mvp1.zip` · 3 arquivos · 372,6 KiB zipado (381.558 B) · 1.342,9 KiB descompactado (1.375.148 B) · SHA-256 `051ddcfef8a748ae2496437b38cee160bed6e6e389232b097ba2089e2d365fb7` |
| **Status** | **0.12.0 (toque) restaurada e publicada; aguardando teste/ajustes no celular.** A rodada de ajustes da 0.12.0, que ficou pausada pelo experimento F9, volta a ser o foco. |
| **F9 (linha)** | **Rejeitada no teste em 17/12/2026 e arquivada** (não está na `main`/Pages): branch `experiment/controle-linha` em `4cbe7bc`; docs em `docs/old/`; notas históricas `docs/release/f9-controle-linha.md` e `docs/release/fix24-linha-espessura-e-comprimento.md` |
| **Fonte de design** | `docs/gdd-keepie-uppie.md` v1.14 · rollback: `docs/release/fix25-volta-ao-toque.md` |

Este handoff é autossuficiente para uma nova sessão continuar sem o histórico da conversa. Leia também `AGENTS.md`. O handoff anterior (v3.1, estado do experimento F9) está em `docs/old/handoff-v3.1.md`; o v3.0 (0.12.0 antes do experimento) está em `docs/old/handoff-v3.0.md` — ambos só como histórico.

> **Sobre o rótulo:** o rodapé mostra o SHA do **último commit** (inclusive docs). O código restaurado da 0.12.0 é `23993e1`; o push do rollback tem os reverts até `21f60e2` e o commit de docs do fix25. O build publicado não tem sufixo de modo: o label é `F8 · 0.12.0-mvp1 · <sha>`.

---

## 0. TL;DR

- **A `main` e o Pages voltaram para a 0.12.0 (toque).** Os 4 commits da F9 (`1195779`, `c669c59`, `8685b72`, `4cbe7bc`) foram revertidos em ordem reversa; a árvore de código/tests/scripts/package é **idêntica a `4deca9b`**.
- **O experimento F9 (controle por linha) não foi apagado:** está íntegro no branch `experiment/controle-linha` em `4cbe7bc` (remoto) e em `docs/old/`; as notas `f9` e `fix24` ficam em `docs/release/` como histórico. O branch **não** é publicado no Pages.
- **Veredito do usuário (17/12/2026):** a linha tem vantagens (ex.: preparar superfície para bolas rápidas/laterais), mas é mais contra-intuitiva; volta o toque. Próximas mecânicas devem **complementar o toque** — quais ainda `[A DEFINIR]`.
- **Gates:** 237 testes em 17 arquivos, typecheck limpo, build ok, smoke **14/14** (fluxo único de toque), visual 390×844 sem toggle, pacote `0.12.0-mvp1` validado, CI/Pages verde.
- **Próximo passo:** retomar a rodada consolidada de ajustes da 0.12.0 (manter/ajustar/eliminar) e/ou explorar mecânicas que complementem o toque; depois N15/N16 se fizer sentido e publicação nos portais. **Sem tag e sem GitHub Release.**

---

## 1. O jogo em uma página

- **Gênero:** arcade de skill/timing, endless vertical, um input (toque/mouse).
- **Core (vigente, aprovado):** só se chuta a bola **em queda**; o ângulo é oposto ao lado do toque; a força vem da queda desde o ápice. De 80% da tela para baixo o ganho cresce — o fundo é o "grande golpe".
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

## 2. O que o rollback entregou (fix25)

### 2.1 Veredito e decisão do usuário

- O usuário testou a linha e pediu: *"acho melhor voltarmos atrás no toque mesmo. A linha até tem suas vantagens mas é mais contra intuitiva. Depois podemos pensar em outras mecânicas que complementem o toque."*
- **Decisão do usuário:** F9 rejeitada; **toque vigente**; próximas mecânicas complementam o toque, não substituem. Nenhuma decisão de design do toque aprovado foi reaberta.

### 2.2 Reverts na `main`

| Commit | O que desfez |
|---|---|
| `61ad6e0` | docs do fix24 (nota, GDD v1.13, plano, handoff v3.1, readme) |
| `164f717` | tuning fix24 da linha (3,5 u / 121 u) |
| `318e47a` | docs da F9 (nota, GDD v1.12, handoff v3.1, readme) |
| `21f60e2` | feat do controle por linha (código, testes, tuning, smoke, save/URL/toggle, pacote `-exp`) |

Conferência: `git diff 4deca9b -- src tests scripts package.json package-lock.json` vazio antes do commit de docs. Saíram da build: `controlScheme`, `?control=line|tap`, toggle no título/pausa, sufixo `LINHA`/`TOQUE` no label, `TUNING.line`, `LineInput`/`LineKick`/`ControlScheme`, testes de linha/controle e o fluxo linha do smoke. Voltaram: `F8 · 0.12.0-mvp1`, 237 testes em 17 arquivos, smoke 14 passos, `package.json` `0.12.0-dev` → ZIP `0.12.0-mvp1`.

### 2.3 Onde o experimento F9 está arquivado

- **Branch remoto:** `experiment/controle-linha` em `4cbe7bc297c19462382fb103d03bd00c7e1c9ff6` (`0.13.1-exp`, F9 + fix24), intacto; não fazer merge na `main` sem nova decisão do usuário; não é publicado no Pages.
- **Na árvore atual (`main`):**
  - `docs/release/f9-controle-linha.md` — nota histórica da 0.13.0-exp;
  - `docs/release/fix24-linha-espessura-e-comprimento.md` — nota histórica da 0.13.1-exp;
  - `docs/old/plano-controle-linha.md` — plano/fonte do experimento;
  - `docs/old/handoff-v3.1.md` — handoff do estado 0.13.1-exp;
  - `docs/old/gdd-keepie-uppie-v1.13-linha.md` — GDD v1.13 da F9;
  - `docs/old/readme-keepie-uppie-v0.13.1-exp.md` — readme executivo da versão F9;
  - `docs/old/handoff-v3.0.md` — handoff histórico da 0.12.0;
  - GDD v1.14 §7.5 — registro curto do experimento rejeitado.
- **Achados do teste da linha (registro):** vantagens — preparar uma superfície para bolas rápidas/laterais; contra — mais contra-intuitiva que o tocar na bola; o ajuste fix24 (3,5 u / 121 u) foi testado antes da decisão.

---

## 3. O que está comprovado

- **237 testes em 17 arquivos** (`npm test`), typecheck limpo (`npm run typecheck`).
- **Build de produção ok** (`npm run build`; 73 módulos; JS 1.371,79 kB / gzip 381,52 kB; aviso de chunk > 500 kB pré-existente e aceito).
- **Smoke E2E 14/14** em 390×844, fluxo único de toque, URL `?debug=1&resetSave=1` (sem `?control`), zero erro de console.
- **Verificação visual** em 390×844: título `TAP TO PLAY` e sem toggle de controle (`CONTROLE`/`TAP TO SWITCH`); Play com `TAP THE BALL`; build local `F8 · 0.12.0-mvp1 · dev`; cena sem `controlScheme`, `lineInput` ou toggle.
- **Pacote local:** 3 arquivos (`index.html`, CSS, JS), 1.342,9 KiB descompactado, 372,6 KiB zipado (381.558 B), maior path 25, SHA-256 `051ddcfe…5fb7`; manifest `version: 0.12.0-mvp1`, `build: mvp1`. `release/` é gitignored.
- **CI/Pages:** `.github/workflows/deploy.yml` verde no commit de reverts `21f60e2` (typecheck + test + build + smoke + deploy); o commit de docs do fix25 reexecuta o mesmo workflow. Pages em GitHub Actions (`build_type: workflow`).
- **Label live:** `F8 · 0.12.0-mvp1 · <sha>` (sem `LINHA`/`TOQUE`).

## 4. O que está pendente

- **Teste/ajustes da 0.12.0 no celular:** a rodada consolidada (manter/ajustar/eliminar) ficou pausada pelo experimento F9 e volta a ser o foco — transição, densidade, elementos N1–N13, Aimed em dois estágios, ímã, streak, capítulos/metas/medalhas.
- **Próximas mecânicas que complementem o toque:** direção do usuário; nenhuma mecânica definida — `[A DEFINIR]`. Não reabrir a linha como controle base.
- **N15/N16** (desafio diário e skins) só se o teste mantiver a aprovação.
- **Publicação nos portais** (itch.io → GameFlare → Playgama com Bridge recente → CrazyGames Basic) — só depois do teste e da aprovação humana; tag/release depois.
- Knobs de gameplay marcados `[CONFIRMAR]`/`[TESTE]` no GDD — não fechar sem teste humano.

## 5. Dívidas técnicas / pontos de atenção

- **Experimento arquivado:** `experiment/controle-linha` deve ficar intacto; não fazer merge/deleção sem pedido explícito. O código restaurado é exatamente a 0.12.0; não reintroduzir `controlScheme`/`?control=`/toggle sem decisão do usuário.
- Nomes e paletas dos capítulos são **de trabalho**; o tema/arte final continua `[A DEFINIR]`.
- Os elementos N1–N13 são **primeira passada**; densidade, mix, força e leitura precisam do teste no celular.
- O banner de capítulo (~1,6 s) pode cobrir um trecho do topo; observar se atrapalha.
- O Aimed em dois estágios congela o jogo até o jogador arrastar/tocar FIRE; o hint `DRAG TO AIM · TAP FIRE` é a saída. Se o teste mostrar hesitação, adicionar um CANCEL ou um timeout de segurança na próxima rodada.
- `chapters`/medalhas só acompanham a passagem normal; um teleporte de debug que pula capítulos pode completar só o capítulo anterior (não é caso de jogo).
- O `Chutão` com Perfect (3085) supera a mola (2850); balanceamento `[TESTE]`.
- O `ThemeBackdrop` só redesenha quando o tema muda; o `Parallax` desenha todo frame; o grid é redesenhado no update.
- `?debug=1` mostra o painel de debug; o build normal não tem.
- O ZIP local é gitignored; regenerar com `npm run package` antes de enviar a um portal. O label do ZIP local mostra `dev`; no CI/Pages mostra o SHA.
- O rótulo fica no topo (título) e no rodapé (Play); o debug overlay cobre o canto inferior esquerdo.
- Ainda sem SDK de portal, sem música e com arte geométrica de placeholder.
- **Saves da 0.13.x:** o sanitize da 0.12.0 ignora `controlScheme` e preserva best, moedas, inventário, loadout e capítulos; nenhum progresso é perdido.

---

## 6. Primeiros 30 minutos (checklist da nova sessão)

1. Leia, nesta ordem: `AGENTS.md` → este handoff → `docs/gdd-keepie-uppie.md` (v1.14) → `docs/release/fix25-volta-ao-toque.md` → `docs/release/fix23-capitulos-visuais-e-densidade.md` → `docs/conteudo-capitulos.md` → `docs/playtest-mvp01.md`. Só abra a F9 se precisar de histórico (`docs/old/`).
2. Confira o estado:
   ```bash
   git log --oneline -8
   git status
   npm ci
   npm run typecheck
   npm test          # 237 testes / 17 arquivos
   npm run build
   ```
3. Abra https://rigato.github.io/keepie-uppie/ e confirme o label `F8 · 0.12.0-mvp1 · <sha>` (sem `LINHA`/`TOQUE`) e o título `TAP TO PLAY`. Se o celular mostrar 0.13.x, recarregue forçado.
4. **Pergunte ao usuário pela lista de ajustes da 0.12.0** (manter/ajustar/eliminar) — a rodada ficou pausada pelo experimento. Não reabra a linha nem decisões já aprovadas sem pedido.
5. Se for implementar: siga a convenção **Fase / Lote / Bloco** e o contrato de entrega do `AGENTS.md`; commit + push ao concluir; atualize `docs/release/` e o GDD; suba a versão (`0.12.1-dev` / `0.12.1-mvp1`).
6. Não crie tag nem GitHub Release antes de teste humano e aprovação.

## 7. Como rodar, testar, empacotar e publicar

| Comando | O que faz |
|---|---|
| `npm run dev` | Vite com `host: true` (abre no celular na mesma rede) |
| `npm run typecheck` | `tsc --noEmit` |
| `npm test` | Vitest (237 testes / 17 arquivos) |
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
- O rótulo mostra fase, versão e o SHA do commit que gerou o build; a 0.12.0 não tem sufixo de modo.
- Não há `?control=` na build atual; `?resetSave=1` zera o save. O branch `experiment/controle-linha` não dispara deploy.

### Pacote para portais

- `npm run package` gera `release/keepie-uppie-v0.12.0-mvp1.zip` (conteúdo de `dist/` na raiz) + `release/manifest.json` (`build: mvp1`).
- `release/` é **gitignored**; o ZIP fica só local. Regenerar antes de enviar a um portal.
- Para o SHA correto no pacote: `GITHUB_SHA=<commit> npm run package`.
- Publicação futura: itch.io → GameFlare → Playgama → CrazyGames Basic. Na Playgama, vendorizar a Bridge mais recente e registrar versão + hash.

---

## 8. Mapa do repositório (estado atual 0.12.0 + arquivo F9)

```text
src/
  core/
    chapters.ts            # capítulos B
    spawner.ts             # mix/densidade/variantes
    interactive-spawner.ts # sem argola; pena; mola diagonal; gates
    kick.ts                # assist de direção
    ...                    # (sem line-kick/control-scheme/line-input-state)
  game/
    chapter-themes.ts      # paletas + blendThemes/themeAt
    tuning.ts              # capítulos, elementos, Aimed 3s/3300, Chutão 3025 (sem TUNING.line)
    contracts.ts           # kinds/fields
    build-info.ts          # F8 / 0.12.0-mvp1 (sem sufixo de modo)
  objects/
    obstacles/             # rampDouble, wind, cloud, shutter, well, variantes
    interactives/          # pickup (pena), spring (diagonal), index
  ui/
    chapter-hud.ts         # rótulo/barra/banners/medalhas
    theme-backdrop.ts      # fundo temático
    parallax.ts            # nuvens/estrelas/astro/riscos
    aim.ts                 # FIRE, dois estágios, 3s
    powerup-hud.ts         # chip da pena
    # (sem line-input.ts)
  scenes/
    PlayScene.ts           # capítulos, temas, piso, força/damp/moedas/pena (sem linha/toggle)
    TitleScene.ts          # capítulo/medalha; sem toggle de controle
    PauseScene.ts          # pause (sem toggle de controle)
    ShopScene.ts           # loja (label sem modo)
    DebugOverlay.ts        # painel de debug (sem linha)
  platform/storage.ts      # SaveV1.chapters (sem controlScheme)
scripts/
  smoke.mjs                # fluxo único de toque, 14 passos
  package.mjs              # -dev → -mvp1; manifest build mvp1
tests/                     # 17 arquivos / 237 testes
docs/
  handoff-v3.2.md          # ESTE
  gdd-keepie-uppie.md      # v1.14 (0.12.0/toque + histórico F9 em §7.5)
  conteudo-capitulos.md
  playtest-mvp01.md
  release/fix25-volta-ao-toque.md   # rollback F9
  release/fix23-capitulos-visuais-e-densidade.md # 0.12.0
  release/f9-controle-linha.md                    # histórico 0.13.0
  release/fix24-linha-espessura-e-comprimento.md  # histórico 0.13.1
  release/fix1…fix22               # histórico
  old/handoff-v3.1.md      # histórico (0.13.1-exp, F9)
  old/handoff-v3.0.md      # histórico (0.12.0)
  old/plano-controle-linha.md
  old/gdd-keepie-uppie-v1.13-linha.md
  old/readme-keepie-uppie-v0.13.1-exp.md
  old/handoff-v2.0.md / handoff-v1.0.md  # histórico antigo
```

**Arquivos que não devem ser tocados sem cuidado:**
- `PlayScene.ts` é o hub de integração; o caminho de toque é o único input da run.
- `chapter` no `spawner.ts` é 1-based; as regras de variante dependem disso.
- O `ThemeBackdrop` e o `Parallax` são separados; o grid é do `PlayScene`.
- O `scrim` do topo é claro de propósito; o HUD é escuro.
- O branch `experiment/controle-linha` é o arquivo do experimento; não faça merge/deleção sem nova decisão.

**Padrões que continuam valendo:**
- **Tuning é fonte única:** números de gameplay em `src/game/tuning.ts`; não hardcodar em cena/entidade.
- **Core puro:** regras de chute, câmera, colisão, spawn, mira, streak, estamina, economia e capítulos não importam Phaser e têm teste.
- **Entidades não conhecem áudio/score/HUD:** devolvem um contato; a cena aplica e emite evento.
- **Contratos de entidade:** `objects/obstacles/types.ts` e `objects/interactives/types.ts`; registries em `index.ts`.
- **Plataforma:** o gameplay nunca pergunta o host; `PlatformService` com fallback (localStorage + memória). Bridge/CrazyGames ainda não integrados.
- **Save:** chave `save`; schema v1 aditivo: `bestMeters`, `totalCoins`, `muted`, `inventory`, `loadout`, `chapters`. `?resetSave=1` zera.
- **Áudio:** WebAudio sintetizado; nada de arquivo; unlock no primeiro gesto; suspende com a aba oculta.
- **Zoom de conteúdo:** `contentAnchor(cameraY, scale)` puro; câmera em 1; só `contentBack`/`contentFront` escalam, ancorados no centro da tela.
- **Pause/HUD:** HUD é `scrollFactor 0`; o pause abre pelo `pauseRect` no `pointerdown`.

---

## 9. Calibração atual (snapshot 0.12.0)

| Grupo | Valores |
|---|---|
| Mundo | 540×1080 · 20 u = 1 m · paredes 14 |
| Bola | raio 30 · rolagem 0,42 · teto 18 rad/s · giro de chute 5,5 · backspin 0,65 |
| Física | gravidade 1300 · queda máx. 900, +75 a cada 500 m até 1200 |
| Chute | 500–2200 · full drop 850 · fundo 626→872 +400 (curva 1,3) · lateral 0,75 · Perfect +60 |
| Toque/ângulo | alvo 75 · ângulo 75 · zona morta 6 · curva 0,8 · ápice 120 · buffer 160 ms · perfect 22% |
| Câmera | catraca 0,22 · follow 6 · topo 14% · zoom conteúdo: gatilho 50%, máx. 12%, abre 8/s, fecha 4,5/s |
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

*(A linha/F9 não está nesta build; os valores dela estão preservados no branch `experiment/controle-linha` e em `docs/old/plano-controle-linha.md`.)*

---

## 10. O que ler (fonte de verdade)

| Documento | Para quê |
|---|---|
| `AGENTS.md` | Regras permanentes + convenção Fase/Lote/Bloco + contrato de entrega |
| `docs/handoff-v3.2.md` | **Este documento** — estado, mapa e próximos passos |
| `docs/gdd-keepie-uppie.md` | **Design vigente (v1.14, 0.12.0/toque)** + histórico F9 em §7.5 |
| `docs/release/fix25-volta-ao-toque.md` | Nota do rollback F9 (17/12/2026) e do estado arquivado |
| `docs/conteudo-capitulos.md` | Inventário, propostas N1–N16, plano por capítulo |
| `docs/release/fix23-capitulos-visuais-e-densidade.md` | Nota da 0.12.0 |
| `docs/playtest-mvp01.md` | Roteiro/resultado do playtest original |
| `docs/spec-tecnica-publicacao.md` | Requisitos de publicação (referência ativa) |
| `docs/release/f9-controle-linha.md` | Nota histórica da 0.13.0-exp (linha) |
| `docs/release/fix24-linha-espessura-e-comprimento.md` | Nota histórica da 0.13.1-exp (linha) |
| `docs/old/plano-controle-linha.md` | Plano/fonte do experimento F9 (histórico) |
| `docs/old/handoff-v3.1.md` | Handoff do experimento (0.13.1-exp, histórico) |
| `docs/old/gdd-keepie-uppie-v1.13-linha.md` | GDD v1.13 da F9 (histórico) |
| `docs/old/handoff-v3.0.md` | Handoff anterior da 0.12.0 (histórico) |
| `docs/old/handoff-v2.0.md` / `v1.0.md` | Handoffs antigos (histórico) |

---

## 11. Aberto: decisões e dívidas

### 11.1 Teste da 0.12.0 (gate imediato)

O usuário testa a 0.12.0 no celular e devolve o que **manter, ajustar ou eliminar**. Observar:

1. **Transição entre capítulos** (190–310, 440–560, 940–1060, 1440–1560, 1940–2060): suave o bastante? O banner atrapalha?
2. **Densidade:** a tela ainda fica vazia? O piso aparece demais? O passo 80→35 é confortável?
3. **Elementos novos:** quais ficam, quais mudam, quais saem? A leitura de vento/nuvem/shutter/poço/pena é clara?
4. **Aimed em dois estágios:** o FIRE é descoberto? O timer no arrasto é justo? A pausa inicial incomoda?
5. **Ímã:** a bola rápida ainda perde moeda? O puxão parece confiável?
6. **Streak:** a barra de 10 pips ensina o próximo marco?
7. **Capítulos/metas/medalhas:** a meta é visível? A medalha motiva? O save/título/death mostram o progresso?
8. **Toque (vigente):** o controle direto na bola segue confortável e sem regressão após o rollback?

### 11.2 Decisões de design em aberto

- `[A DEFINIR]` Próximas mecânicas que **complementem o toque** (direção do usuário em 17/12/2026; nenhuma proposta definida).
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
- **E2E local:** `scripts/smoke.mjs` depende de `?debug=1` e dos nomes dos campos da cena (renomear quebra; falha explícita). Rodar com `npm run test:e2e` e um preview em `:4173` (ou `BASE_URL=`).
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
4. **Subagentes:** usar o modelo definido no `AGENTS.md` (`opencode-go/deepseek-v4.1-flash#max`) salvo instrução explícita do usuário em contrário.
5. **Git:** commit + push ao concluir; `main` sempre com a última fase completa e jogável. Pages é o canal de teste do usuário (celular).
6. **Convenção:** Fase (entrega), Lote (trabalho paralelizado), Bloco (critério de aceite).
7. **Contrato de entrega:** fases sem pausa para validação; parar só por dúvida/problema importante; cada fase commit/push; a fase seguinte não entra no `main` até gates verdes; o usuário testa a última publicada e acumula comentários; decisões menores são documentadas.
8. **Unidade:** mundo 540×1080, 20 u = 1 m.

---

## 13. Próximos passos recomendados

1. **Receber o teste/lista de ajustes da 0.12.0** no celular e classificar cada item (transição, densidade, elemento, Aimed, ímã, streak, capítulo).
2. **Rodada consolidada de ajustes da 0.12.0** (uma versão, uma nota em `docs/release/`), com gates verdes, commit e push.
3. **Se surgir uma nova mecânica:** avaliar como **complemento do toque**, não substituto; registrar proposta e decisão do usuário antes de implementar.
4. **Repetir o ciclo curto** até o veredito de "pronto para publicar".
5. **N15/N16** só se o teste mantiver a aprovação.
6. **Publicação nos portais:** itch.io → GameFlare → Playgama (vendorizar a Bridge mais recente) → CrazyGames Basic; gerar o ZIP com o SHA correto e validar cada upload.
7. Só depois da aprovação humana: tag e GitHub Release. O branch `experiment/controle-linha` não deve ser publicado no Pages nem mesclado sem nova decisão.

---

## 14. Prompt de kickoff (copiar para a nova sessão)

```text
Você é o agente de implementação do Keepie-Uppie, um arcade HTML5 vertical em Phaser 3 + TypeScript + Vite, no diretório /mnt/SSD-Secundario/Nextcloud/5-GameProjects/5-keepie-uppie.

A build atual é a 0.12.0-mvp1 (F8, código restaurado 23993e1, árvore 4deca9b), publicada em https://rigato.github.io/keepie-uppie/. O controle vigente é o TOQUE: a 0.12.0 foi restaurada após o experimento F9 de controle por linha (0.13.0-exp/0.13.1-exp) ser rejeitado no teste pelo usuário em 17/12/2026 (a linha tem vantagens, mas é mais contra-intuitiva). O experimento está arquivado no branch remoto experiment/controle-linha (4cbe7bc) e em docs/old/; não faz parte da main nem do Pages. O usuário quer que futuras mecânicas complementem o toque, não substituí-lo. A rodada de ajustes da 0.12.0 ficou pausada pelo experimento e volta a ser o foco. Está aguardando teste/ajustes no celular.

Antes de qualquer coisa:
1. Leia AGENTS.md, docs/handoff-v3.2.md, docs/gdd-keepie-uppie.md (v1.14), docs/release/fix25-volta-ao-toque.md e docs/release/fix23-capitulos-visuais-e-densidade.md.
2. Rode git log --oneline -8, git status, npm ci, npm run typecheck e npm test (237 testes / 17 arquivos). Confira o rótulo F8 · 0.12.0-mvp1 · <sha>, sem sufixo LINHA/TOQUE.
3. Não reintroduza a linha na main; não refaça as decisões aprovadas (capítulos B, argolas removidas, Aimed dois estágios/3 s, teto 3300, Chutão 3025). Não feche decisão de design: registre [CONFIRMAR]/[A DEFINIR].
4. Siga a convenção Fase/Lote/Bloco e o contrato de entrega do AGENTS.md (commit + push ao concluir; main sempre jogável).
5. Subagentes: use o modelo definido no AGENTS.md salvo instrução explícita do usuário em contrário.
6. O primeiro passo é perguntar ao usuário pela lista de ajustes da 0.12.0 (manter/ajustar/eliminar) e transformar em uma rodada consolidada. Não comece features novas antes do feedback.

Quando for implementar, mantenha os números de gameplay em src/game/tuning.ts, a lógica pura em src/core/ com testes, e documente cada correção em docs/release/ com versão e SHA. Não crie tag nem GitHub Release antes de teste humano e aprovação.
```

---

## 15. Histórico recente (referência)

```text
21f60e2 revert(0.13.0-exp): remove o controle por linha (volta ao toque)
318e47a revert(0.13.0-exp): remove nota da F9, GDD v1.12 e handoff v3.1
164f717 revert(0.13.1-exp): desfaz o tuning da linha (fix24)
61ad6e0 revert(0.13.1-exp): remove a nota do fix24 e desfaz os docs da linha
4cbe7bc docs(0.13.1-exp): nota do fix24, GDD v1.13 e handoff     # branch experiment/controle-linha
8685b72 fix(0.13.1-exp): linha mais fina e curta (fix24)
c669c59 docs(0.13.0-exp): nota da F9, GDD v1.12 e handoff v3.1
1195779 feat(0.13.0-exp): controle por linha (experimento F9)
4deca9b docs(handoff): estado da 0.12.0 e proximos passos
23993e1 feat(0.12.0): capitulos, identidade visual, densidade e elementos novos
```
