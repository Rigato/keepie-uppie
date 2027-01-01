# HANDOFF v4.0 — Keepie-Uppie

| | |
|---|---|
| **Documento** | Handoff de sessão (estado + próximos passos) |
| **Data** | 17/12/2026 |
| **Build** | `0.12.0-mvp1` · F8 (controle de toque) · código `23993e1` (árvore de docs `4deca9b`) |
| **Jogar** | https://rigato.github.io/keepie-uppie/ |
| **Label** | `F8 · 0.12.0-mvp1 · <sha>` — sem sufixo `LINHA`/`TOQUE`. O rodapé mostra o SHA do **último commit** (inclusive docs); o código continua `23993e1`; o último commit conhecido antes deste handoff é `6542d07`, e este próprio handoff gera um novo commit docs-only. |
| **Pacote** | `release/keepie-uppie-v0.12.0-mvp1.zip` · 3 arquivos · 372,6 KiB zipado (381.558 B) · 1.342,9 KiB descompactado (1.375.148 B) · SHA-256 `051ddcfef8a748ae2496437b38cee160bed6e6e389232b097ba2089e2d365fb7` |
| **Status** | **0.12.0 restaurada e publicada; aguardando a lista de ajustes da 0.12.0 do usuário no celular.** O experimento F9 (controle por linha) foi **rejeitado e arquivado**; a rodada de ajustes da 0.12.0, que ficou pausada por ele, volta a ser o foco. |
| **F9 (linha)** | Arquivada fora da `main`/Pages: branch `experiment/controle-linha` em `4cbe7bc` (0.13.1-exp), docs em `docs/old/` e notas históricas `docs/release/f9-controle-linha.md` e `docs/release/fix24-linha-espessura-e-comprimento.md`. |
| **Fonte de design** | `docs/gdd-keepie-uppie.md` v1.14 (toque vigente + histórico F9 em §7.5) · rollback: `docs/release/fix25-volta-ao-toque.md` |

Este handoff é autossuficiente para uma nova sessão continuar sem o histórico da conversa. Leia também `AGENTS.md`. O handoff anterior (v3.2) foi movido para `docs/old/handoff-v3.2.md`; os anteriores (v3.1, v3.0, v2.0 e v1.0) também estão em `docs/old/` e servem só como histórico.

---

## 0. TL;DR

- **A `main` e o Pages estão na 0.12.0 (toque).** Os 4 commits da F9 foram revertidos em ordem reversa; a árvore de código, testes, scripts e package é idêntica à 0.12.0 (`4deca9b` / código `23993e1`).
- **O experimento F9 (controle por linha) foi rejeitado pelo usuário em 17/12/2026.** A linha tem vantagens (ex.: preparar uma superfície para bolas rápidas/laterais), mas é mais contra-intuitiva; o toque permanece. O experimento está arquivado no branch `experiment/controle-linha` (`4cbe7bc`, 0.13.1-exp), em `docs/old/` e nas notas `f9`/`fix24` de `docs/release/`. O código da linha **não** está na `main`.
- **Próximo foco:** receber a lista de ajustes da 0.12.0 (manter/ajustar/eliminar) e transformar em uma rodada consolidada; depois, se o usuário quiser, explorar mecânicas que **complementem o toque** (`[A DEFINIR]`). Não reabrir a F9 sem pedido explícito.
- **Gates atuais da `main`:** 237 testes em 17 arquivos, typecheck limpo, build ok, smoke 14/14 (fluxo único de toque), pacote `0.12.0-mvp1` validado, CI/Pages verde, `build_type: workflow`. Os gates da F9 (293 testes / 18 passos de smoke) pertencem ao branch arquivado, **não** à `main`.
- **Sem tag e sem GitHub Release** antes de teste humano e aprovação. Saves da 0.13.x continuam válidos na 0.12.0 (o `controlScheme` extra é ignorado; progresso preservado).

---

## 1. O jogo em uma página

- **Gênero:** arcade de skill/timing, endless vertical, um input (toque/mouse). Um input por vez; mobile-first portrait.
- **Core (vigente, aprovado):** só se chuta a bola **em queda**; o ângulo é oposto ao lado do toque (tocar na esquerda → sobe para a direita; centro = reto); a força vem da queda desde o ápice. De 80% da tela para baixo o ganho cresce — o fundo é o "grande golpe".
- **Morte:** a bola cruza o fundo. Nenhum obstáculo mata: ele quique, desvia, drena ou empurra.
- **Whiff:** toque que erra a bola não faz nada (sem chute, sem penalidade; custo = tempo/pânico).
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
- **Meta:** melhor altitude, moedas totais, inventário e loadout no dispositivo; melhor altitude e medalha por capítulo.
- **Leitura de força (0.11.1, aprovada):** chutes acima de 50% encolhem só o conteúdo de gameplay até 12%, **em torno do centro da tela**; campo, fundo, linha de morte e HUD ficam parados (câmera em 1). Aprovado em 28/11.
- **Plataforma:** HTML5 estático (Phaser 3 + TypeScript + Vite), mobile-first portrait; um ZIP para portais.

---

## 2. O que está no ar (0.12.0 / F8)

### 2.1 Capítulos B, medalhas e save

- Dados/funções puros em `src/core/chapters.ts`: `CHAPTERS`, `chapterAt`, `chapterProgressAt`, `chapterBlendAt`, `obstacleStepAt`, `interactiveStepAt`, `medalFor`.
- A run continua na meta: `CHAPTER COMPLETE` + medalha + banner do próximo capítulo; sem pausar input.
- HUD de capítulo no topo (nome + barra até a meta); banner curto de entrada/conclusão (~1,6 s) com placa local. O primeiro banner do C1 não dispara no boot (evita cobrir a bola no spawn).
- Medalhas: bronze = chegar à meta; prata = meta + moedas; ouro = meta + moedas + perfects (números por capítulo em `TUNING.chapters`).
- Save: `SaveV1.chapters` (aditivo, saves antigos ganham `{}`); melhor altitude e melhor medalha por capítulo. Título mostra o capítulo mais alto e a medalha; a tela de morte mostra o capítulo e as medalhas da run.

### 2.2 Identidade visual e transição

- `src/game/chapter-themes.ts`: paleta por capítulo (céu, arquibancada, paredes, grid, nuvens, estrelas, astro e accent) + `blendThemes`/`themeAt` puros.
- Transição **contínua numa faixa de 60 m** em torno da fronteira (`190–310`, `440–560`, `940–1060`, `1440–1560`, `1940–2060`); o mix de conteúdo também entra suavemente nos primeiros 60 m do capítulo.
- `src/ui/theme-backdrop.ts`: fundo temático sem grid; o grid animado do `PlayScene` usa `theme.grid`/`theme.gridStrong`; `src/ui/parallax.ts`: nuvens, estrelas determinísticas, sol/lua/planeta e riscos de vento com as cores do tema. O título usa o tema C3 por padrão.
- O **scrim do topo continua claro** e o HUD escuro em todos os capítulos; chips de powerup com fundo mais opaco. O rótulo de build fica no rodapé (título no topo) porque o topo é do capítulo/streak.

### 2.3 Densidade

- Obstáculos **80 m no C1 → 35 m no C5/Lenda**, com gradiente dentro de cada capítulo; interativos 70→34 m.
- **Piso de densidade** em `PlayScene.updateDensityFloor`: se a faixa visível não tem obstáculo, interativo nem gol, injeta uma trilha de 5 moedas na faixa (corrige o "pior momento" do playtest).
- O passo antigo era 200→110 m (3,7→2 telas); a tela tem 54 m.

### 2.4 Elementos novos (primeira passada, todos aprovados em 29/11)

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

- Mix por capítulo em `TUNING.spawn.chapterMix`; variantes em `TUNING.spawn.variantChance`. N15 (desafio diário) e N16 (skins) **não entraram**; ficam para a próxima leva se o teste mantiver a aprovação.
- **Atenção:** em `src/core/spawner.ts` a variável `chapter` é **1-based** (C1=1); as regras de variante usam `>=2`, `>=3`, `>=4`.

### 2.5 Ajustes do playtest

- **Aimed Shot em dois estágios:** 1º toque na bola arma/congela; soltar não dispara; arrastar inicia a janela de 3 s; 2º toque no **FIRE** dispara; timeout auto-dispara com força média se necessário. Teto 3000→**3300**.
- **Chutão:** 2750→**3025** (Perfect +60 = 3085; passa da mola, `[TESTE]`).
- **Ímã confiável:** lead do alvo (`magnetLeadSeconds 0.03`) + captura garantida dentro de `magnetCaptureRadius 52`.
- **Assist de direção:** raio do ângulo 60→**75**, zona morta 6, curva 0,8; seta curta no sentido do chute (~170 ms) como feedback pós-ação, sem preview.
- **Streak visual:** barra de 10 pips com marcos em 3/6/10 + texto `STREAK N · TIER · +x%`.
- **Argolas removidas** do spawn; o peso foi redistribuído (mola/ímã/mira/escudo/sweet/pena = 12/12/8/7/7/4).
- **Mira:** `AimUi` com painel claro atrás dos textos e botão FIRE; o primeiro toque não dispara.

---

## 3. Experimento F9 (controle por linha) — rejeitado e arquivado

### 3.1 O que foi testado (contexto)

- Entre 09/12 e 17/12/2026, as builds `0.13.0-exp` e `0.13.1-exp` trocaram o gesto de chute por uma **linha desenhada na tela**: o jogador arrasta e cria uma linha; a bola em queda colide e é chutada. Direção = espelho da velocidade de entrada em torno da linha, com cone mínimo de 20°; força = curva pela altura do impacto (500→2200 u/s, +400 u/s no fundo) + bônus de até 12% pela velocidade de entrada; uma linha por vez, consumida no primeiro acerto; sem Perfect (centro contava só para a medalha); Sweet não spawnava; Streak Saver filtrado; Aimed continuava por toque; toggle título/pausa e `?control=line|tap`.
- O **fix24 (0.13.1-exp)** ajustou a linha para **3,5 u de espessura** e **121 u de comprimento máximo** (centro ~13,3 u), com contorno escuro de 3 u por lado.

### 3.2 Veredito do usuário (17/12/2026)

> "acho melhor voltarmos atrás no toque mesmo. A linha até tem suas vantagens mas é mais contra intuitiva. Depois podemos pensar em outras mecânicas que complementem o toque."

- **Decisão do usuário:** F9 rejeitada; **toque vigente**; futuras mecânicas devem **complementar o toque**, não substituí-lo.
- **Achados do teste (registro):** vantagens da linha — preparar uma superfície para bolas rápidas/laterais; contra — mais contra-intuitiva que tocar na bola.
- Nenhuma decisão de design do toque aprovado foi reaberta; o GDD v1.14 mantém o design da 0.12.0 e registra a F9 só no histórico (§7.5).

### 3.3 Onde está arquivado (não está na `main`/Pages)

- **Branch remoto:** `experiment/controle-linha` em `4cbe7bc297c19462382fb103d03bd00c7e1c9ff6` (`0.13.1-exp`, F9 + fix24), intacto; não fazer merge/deleção sem nova decisão do usuário; **não** é publicado no Pages.
- **Documentos na árvore atual:**
  - `docs/old/plano-controle-linha.md` — plano/fonte do experimento;
  - `docs/old/handoff-v3.1.md` — handoff do estado 0.13.1-exp;
  - `docs/old/gdd-keepie-uppie-v1.13-linha.md` — GDD v1.13 da F9;
  - `docs/old/readme-keepie-uppie-v0.13.1-exp.md` — readme executivo da versão F9;
  - `docs/release/f9-controle-linha.md` — nota histórica da 0.13.0-exp;
  - `docs/release/fix24-linha-espessura-e-comprimento.md` — nota histórica da 0.13.1-exp;
  - GDD v1.14 §7.5 — registro curto do experimento rejeitado.
- **Saves da 0.13.x:** o sanitize da 0.12.0 ignora `controlScheme` e preserva best, moedas, inventário, loadout e capítulos; nenhum progresso é perdido. A build atual **não** tem `?control=` nem toggle de controle.

---

## 4. Organização de `docs/`

A raiz de `docs/` contém somente os documentos válidos e atualizados:

| Caminho | Papel |
|---|---|
| `docs/gdd-keepie-uppie.md` | **Fonte única de design** (v1.14; 0.12.0/toque vigente + histórico F9 em §7.5) |
| `docs/conteudo-capitulos.md` | Inventário/propostas de conteúdo e capítulos (N1–N16; N15/N16 pendentes) |
| `docs/spec-tecnica-publicacao.md` | Referência ativa de requisitos técnicos para publicação (herdada do projeto anterior) |
| `docs/readme-keepie-uppie.md` | Readme executivo atual do projeto |
| `docs/handoff-v4.0.md` | Este handoff (substitui o v3.2) |
| `docs/old/` | Documentos históricos/substituídos, mantidos sem edição de links antigos |
| `docs/release/` | Registro cronológico de builds (f0..f6, v0.1.0, fix1..fix23, f9, fix24, fix25) |

- **`docs/old/` (histórico):** handoffs v1.0, v2.0, v3.0, v3.1, v3.2; `plano-controle-linha.md`; `gdd-keepie-uppie-v1.13-linha.md`; `readme-keepie-uppie-v0.13.1-exp.md`; `playtest-mvp01.md`; `proposta-conteudo-0.3.md`; `proposta-progressao.md`; `plano-implementacao-mvp01.md`; `plano-tecnico-mvp01.md`.
- **`docs/release/`:** registro cronológico de builds; **não mover nem apagar**. As notas `f9-controle-linha.md` e `fix24-linha-espessura-e-comprimento.md` são históricas dos builds experimentais; `fix25-volta-ao-toque.md` é o rollback.
- **Branch F9:** `experiment/controle-linha` em `4cbe7bc` guarda o código/docs do experimento (0.13.1-exp).

---

## 5. O que está comprovado (main / 0.12.0)

- **237 testes em 17 arquivos** (`npm test`); typecheck limpo (`npm run typecheck`).
- **Build de produção ok** (`npm run build`; 73 módulos; JS 1.371,79 kB / gzip 381,52 kB; aviso de chunk > 500 kB pré-existente e aceito).
- **Smoke E2E 14/14** em 390×844, fluxo único de toque, URL `?debug=1&resetSave=1` (sem `?control`), zero erro de console.
- **Verificação visual** em 390×844: título `TAP TO PLAY` e sem toggle de controle; Play com `TAP THE BALL`; label local `F8 · 0.12.0-mvp1 · dev`; cena sem `controlScheme`/`lineInput`/toggle.
- **Pacote local:** `release/keepie-uppie-v0.12.0-mvp1.zip` — 3 arquivos (`index.html`, CSS, JS), 1.342,9 KiB descompactado (1.375.148 B), 372,6 KiB zipado (381.558 B), maior path 25, SHA-256 `051ddcfe…5fb7`; manifest `version: 0.12.0-mvp1`, `build: mvp1`. `release/` é gitignored.
- **CI/Pages:** `.github/workflows/deploy.yml` verde nos commits do rollback/docs (`21f60e2` e `6542d07`); Pages em GitHub Actions (`build_type: workflow`).
- **Label live:** `F8 · 0.12.0-mvp1 · <sha>` (sem `LINHA`/`TOQUE`); o SHA é o do último commit, inclusive docs.
- **Ciência:** os gates da F9 citados em notas antigas (**293 testes / 20 arquivos** e **18 passos de smoke**, incluindo o fluxo linha) são do branch arquivado `experiment/controle-linha`, **não** da `main`. A `main` tem 237 testes / 17 arquivos e 14 passos de smoke.

---

## 6. O que está pendente

- **Lista de ajustes da 0.12.0 do usuário (gate imediato):** a rodada consolidada (manter/ajustar/eliminar) ficou pausada pelo experimento F9 e volta a ser o foco — transição, densidade, elementos N1–N13, Aimed em dois estágios, ímã, streak, capítulos/metas/medalhas.
- **Próximas mecânicas que complementem o toque:** direção do usuário; nenhuma mecânica definida — `[A DEFINIR]`. Não reabrir a linha como controle base.
- **N15/N16** (desafio diário e skins) só depois do teste, se fizer sentido e o usuário aprovar.
- **Publicação nos portais:** itch.io → GameFlare → Playgama (vendorizar a Bridge mais recente e registrar versão + hash) → CrazyGames Basic — só depois do teste e da aprovação humana.
- **Tag/GitHub Release:** só depois de aprovação humana; nada foi criado.
- **Knobs marcados `[CONFIRMAR]`/`[TESTE]` no GDD:** não fechar sem teste humano.

---

## 7. Dívidas técnicas / pontos de atenção

- **Experimento arquivado:** `experiment/controle-linha` deve ficar intacto; não fazer merge/deleção sem pedido explícito. O código restaurado é exatamente a 0.12.0; não reintroduzir `controlScheme`/`?control=`/toggle sem decisão do usuário.
- **Nomes e paletas dos capítulos** são de trabalho; o tema/arte final continua `[A DEFINIR]`.
- **Elementos N1–N13** são primeira passada; densidade, mix, força e leitura precisam do teste no celular.
- **Banner de capítulo** (~1,6 s) pode cobrir um trecho do topo; observar se atrapalha.
- **Aimed em dois estágios** congela o jogo até o jogador arrastar/tocar FIRE; o hint `DRAG TO AIM · TAP FIRE` é a saída. Se o teste mostrar hesitação, adicionar um CANCEL ou um timeout de segurança na próxima rodada.
- **`chapters`/medalhas** só acompanham a passagem normal; um teleporte de debug que pula capítulos pode completar só o capítulo anterior (não é caso de jogo).
- **Chutão com Perfect (3085)** supera a mola (2850); balanceamento `[TESTE]`.
- **`ThemeBackdrop`** só redesenha quando o tema muda; o **`Parallax`** desenha todo frame; o **grid** é redesenhado no update.
- **`?debug=1`** mostra o painel de debug; o build normal não tem.
- **ZIP local** mostra `dev` no rótulo; no CI/Pages mostra o SHA. O ZIP é gitignored; regenerar com `npm run package` antes de enviar a um portal.
- **Rótulo no rodapé/overlay:** o rótulo fica no topo (título) e no rodapé (Play); o debug overlay cobre o canto inferior esquerdo.
- **Ainda sem SDK de portal, sem música e com arte geométrica de placeholder.**
- **Nextcloud:** é só o nome da pasta; ignorar o sync; não trabalhar fora da pasta do projeto.

---

## 8. Primeiros 30 minutos (checklist da nova sessão)

1. Leia, nesta ordem: `AGENTS.md` → este handoff (`docs/handoff-v4.0.md`) → `docs/gdd-keepie-uppie.md` (v1.14) → `docs/conteudo-capitulos.md` → `docs/spec-tecnica-publicacao.md` → `docs/readme-keepie-uppie.md`. Se precisar de histórico, use `docs/old/`; não edite documentos históricos em `docs/old/`/`docs/release/` para corrigir links antigos.
2. Confira o estado:
   ```bash
   git log --oneline -8
   git status
   npm ci
   npm run typecheck
   npm test          # 237 testes / 17 arquivos
   npm run build
   ```
3. Abra https://rigato.github.io/keepie-uppie/ e confirme o label `F8 · 0.12.0-mvp1 · <sha>` (sem `LINHA`/`TOQUE`) e o título `TAP TO PLAY`. Se o celular mostrar 0.13.x, recarregue forçado (cache do Pages).
4. **Não reabra a F9** (linha) nem decisões já aprovadas sem pedido explícito; o experimento está arquivado no branch `experiment/controle-linha` (`4cbe7bc`) e em `docs/old/`.
5. **Pergunte ao usuário pela lista de ajustes da 0.12.0** (manter/ajustar/eliminar) e transforme em uma rodada consolidada.
6. Se for implementar: siga a convenção **Fase / Lote / Bloco** e o contrato de entrega do `AGENTS.md`; commit + push ao concluir; atualize `docs/release/` e o GDD; suba a versão (`0.12.1-dev` / `0.12.1-mvp1`).
7. Não crie tag nem GitHub Release antes de teste humano e aprovação.

---

## 9. Como rodar, testar, empacotar e publicar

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
- O rótulo no rodapé mostra fase, versão e o SHA do commit que gerou o build. **Um commit só de docs muda o SHA sem mudar o jogo** (o código da 0.12.0 continua `23993e1`). A 0.12.0 não tem sufixo de modo.
- Não há `?control=` na build atual; `?resetSave=1` zera o save. O branch `experiment/controle-linha` não dispara deploy.

### Pacote para portais

- `npm run package` gera `release/keepie-uppie-v0.12.0-mvp1.zip` (conteúdo de `dist/` na raiz) + `release/manifest.json` (`build: mvp1`).
- `package.json` local é `0.12.0-dev`; o script converte `-dev` → `-mvp1` no nome/manifest do ZIP.
- `release/` é **gitignored**; o ZIP fica só local. Regenerar antes de enviar a um portal.
- Para o SHA correto no pacote: `GITHUB_SHA=<commit> npm run package`.
- Publicação futura: itch.io → GameFlare → Playgama → CrazyGames Basic. Na Playgama, vendorizar a Bridge mais recente e registrar versão + hash.

---

## 10. Mapa do repositório (delta atual 0.12.0 + arquivo F9)

```text
src/
  core/
    chapters.ts            # capítulos B (CHAPTERS, chapterAt, medalFor...)
    spawner.ts             # mix/densidade 80→35, variantes (chapter 1-based)
    interactive-spawner.ts # sem argola; pena; mola diagonal; gates
    kick.ts                # assist de direção (raio 75, zona morta 6, curva 0,8)
    ...                    # sem line-kick/control-scheme/line-input-state
  game/
    chapter-themes.ts      # paletas + blendThemes/themeAt
    tuning.ts              # capítulos, elementos, Aimed 3s/3300, Chutão 3025 (sem TUNING.line)
    contracts.ts           # kinds/fields (wind/cloud/shutter/well/rampDouble/feather)
    build-info.ts          # F8 / 0.12.0-mvp1 (sem sufixo de modo)
  objects/
    obstacles/             # ramp-double, ramp-visual, wind, cloud, shutter, well, variantes
    interactives/          # pickup (pena), spring (diagonal), index
  ui/
    chapter-hud.ts         # rótulo/barra/banners/medalhas
    theme-backdrop.ts      # fundo temático
    parallax.ts            # nuvens/estrelas/astro/riscos de vento
    aim.ts                 # FIRE, dois estágios, 3 s
    powerup-hud.ts         # chip da pena
    # sem line-input.ts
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
  handoff-v4.0.md          # ESTE
  gdd-keepie-uppie.md      # v1.14 (0.12.0/toque + histórico F9 em §7.5)
  conteudo-capitulos.md
  spec-tecnica-publicacao.md
  readme-keepie-uppie.md
  release/f0…f6, v0.1.0-mvp1, fix1…fix23  # histórico de builds
  release/f9-controle-linha.md                    # histórico 0.13.0
  release/fix24-linha-espessura-e-comprimento.md  # histórico 0.13.1
  release/fix25-volta-ao-toque.md                 # rollback F9
  old/handoff-v3.2.md      # handoff anterior (0.12.0)
  old/handoff-v3.1.md      # histórico (0.13.1-exp, F9)
  old/handoff-v3.0.md      # histórico (0.12.0)
  old/plano-controle-linha.md
  old/gdd-keepie-uppie-v1.13-linha.md
  old/readme-keepie-uppie-v0.13.1-exp.md
  old/playtest-mvp01.md
  old/proposta-conteudo-0.3.md
  old/proposta-progressao.md
  old/plano-implementacao-mvp01.md
  old/plano-tecnico-mvp01.md
  old/handoff-v2.0.md / handoff-v1.0.md
branch experiment/controle-linha # 4cbe7bc (0.13.1-exp, F9 + fix24), fora da main/Pages
```

**Arquivos que não devem ser tocados sem cuidado:**
- `PlayScene.ts` é o hub de integração; o caminho de toque é o único input da run.
- `chapter` no `spawner.ts` é 1-based; as regras de variante dependem disso.
- O `ThemeBackdrop` e o `Parallax` são separados: o primeiro desenha céu/arquibancada/paredes/linha; o segundo desenha nuvens/estrelas/astro/riscos. O grid é do `PlayScene`.
- O `scrim` do topo é claro de propósito; o HUD é escuro. Não coloque conteúdo de gameplay que precise de leitura sob o scrim.
- O branch `experiment/controle-linha` é o arquivo do experimento; não faça merge/deleção sem nova decisão.

**Padrões que continuam valendo:**
- **Tuning é fonte única:** números de gameplay em `src/game/tuning.ts`; não hardcodar em cena/entidade.
- **Core puro:** regras de chute, câmera, colisão, spawn, mira, streak, estamina, economia e capítulos não importam Phaser e têm teste.
- **Entidades não conhecem áudio/score/HUD:** devolvem um contato; a cena aplica e emite evento.
- **Contratos de entidade:** `objects/obstacles/types.ts` e `objects/interactives/types.ts`; registries em `index.ts`.
- **Plataforma:** o gameplay nunca pergunta o host; `PlatformService` com fallback (localStorage + memória). Bridge/CrazyGames ainda não integrados.
- **Save:** chave `save`; schema v1 aditivo: `bestMeters`, `totalCoins`, `muted`, `inventory`, `loadout`, `chapters`. `?resetSave=1` zera.
- **Áudio:** WebAudio sintetizado; nada de arquivo; unlock no primeiro gesto; suspende com a aba oculta.
- **Zoom de conteúdo:** `contentAnchor(cameraY, scale)` puro; câmera em 1; só `contentBack`/`contentFront` escalam, ancorados no centro da tela. Não volte a ancorar na bola.
- **Pause/HUD:** HUD é `scrollFactor 0`; o pause abre pelo `pauseRect` no `pointerdown`. Nada de contêiner de tela com contra-escala.

---

## 11. Calibração atual (snapshot 0.12.0)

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

*(A linha/F9 **não** está nesta build; os valores dela — 121 u/3,5 u no fix24, etc. — existem só no branch arquivado `experiment/controle-linha` e em `docs/old/plano-controle-linha.md`.)*

---

## 12. O que ler (fonte de verdade)

| Documento | Para quê |
|---|---|
| `AGENTS.md` | Regras permanentes + convenção Fase/Lote/Bloco + contrato de entrega |
| `docs/handoff-v4.0.md` | **Este documento** — estado, organização, mapa e próximos passos |
| `docs/gdd-keepie-uppie.md` | **Design vigente (v1.14, 0.12.0/toque)** + histórico F9 em §7.5 |
| `docs/conteudo-capitulos.md` | Inventário, propostas N1–N16, plano por capítulo |
| `docs/spec-tecnica-publicacao.md` | Requisitos de publicação (referência ativa) |
| `docs/readme-keepie-uppie.md` | Readme executivo atual |
| `docs/release/fix25-volta-ao-toque.md` | Nota do rollback F9 (17/12/2026) e do estado arquivado |
| `docs/release/fix23-capitulos-visuais-e-densidade.md` | Nota da 0.12.0 |
| `docs/release/f9-controle-linha.md` | Nota histórica da 0.13.0-exp (linha) |
| `docs/release/fix24-linha-espessura-e-comprimento.md` | Nota histórica da 0.13.1-exp (linha) |
| `docs/old/plano-controle-linha.md` | Plano/fonte do experimento F9 (histórico) |
| `docs/old/handoff-v3.1.md` | Handoff do experimento (0.13.1-exp, histórico) |
| `docs/old/gdd-keepie-uppie-v1.13-linha.md` | GDD v1.13 da F9 (histórico) |
| `docs/old/readme-keepie-uppie-v0.13.1-exp.md` | Readme executivo da versão F9 (histórico) |
| `docs/old/handoff-v3.2.md` / `v3.0.md` | Handoffs anteriores da 0.12.0 (histórico) |
| `docs/old/playtest-mvp01.md` | Roteiro/resultado do playtest original (histórico) |
| `docs/old/proposta-conteudo-0.3.md` / `proposta-progressao.md` | Propostas antigas (histórico) |
| `docs/old/plano-implementacao-mvp01.md` / `plano-tecnico-mvp01.md` | Planos antigos do MVP (histórico) |
| Branch `experiment/controle-linha` (`4cbe7bc`) | Histórico executável do experimento F9 (não é publicado) |

---

## 13. Aberto: decisões e dívidas

### 13.1 Teste da 0.12.0 (gate imediato)

O usuário testa a 0.12.0 no celular e devolve o que **manter, ajustar ou eliminar**. Observar:

1. **Transição entre capítulos** (190–310, 440–560, 940–1060, 1440–1560, 1940–2060): suave o bastante? O banner atrapalha?
2. **Densidade:** a tela ainda fica vazia? O piso aparece demais? O passo 80→35 é confortável?
3. **Elementos novos:** quais ficam, quais mudam, quais saem? A leitura de vento/nuvem/shutter/poço/pena é clara?
4. **Aimed em dois estágios:** o FIRE é descoberto? O timer no arrasto é justo? A pausa inicial incomoda?
5. **Ímã:** a bola rápida ainda perde moeda? O puxão parece confiável?
6. **Streak:** a barra de 10 pips ensina o próximo marco?
7. **Capítulos/metas/medalhas:** a meta é visível? A medalha motiva? O save/título/death mostram o progresso?
8. **Toque (vigente):** o controle direto na bola segue confortável e sem regressão após o rollback?

### 13.2 Decisões de design em aberto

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

### 13.3 Dívidas técnicas / limitações

- **Sem SDK de portal:** storage fallback local; Bridge Playgama e adapter CrazyGames não integrados. Publicação é o próximo grande bloco.
- **Sem música** e arte ainda placeholder.
- **E2E local:** `scripts/smoke.mjs` depende de `?debug=1` e dos nomes dos campos da cena (renomear quebra; falha explícita). Rodar com `npm run test:e2e` e um preview em `:4173` (ou `BASE_URL=`).
- **Auto-pausa por visibilidade** não tem teste automatizado.
- **Aimed/arrasto** validado com mouse e no smoke; o dedo real no celular é o gate.
- **ZIP local** mostra `dev` no rótulo; no CI/Pages mostra o SHA.
- **`release/` é gitignored**; o ZIP não está versionado. Nenhuma tag/release criada.
- **Nextcloud:** é só o nome da pasta; ignorar o sync; não trabalhar fora da pasta do projeto.

---

## 14. Regras de trabalho (resumo do AGENTS)

1. Nome do jogo: **Keepie-Uppie**.
2. Toda documentação em `docs/`; documento substituído vai para `docs/old/` (nunca apagar sem decisão do usuário). A raiz de `docs/` mantém só documentos vigentes; `docs/release/` é o registro cronológico de builds.
3. **Design é do usuário** (com o agente de design dele). Não feche decisão: registre `[CONFIRMAR]`/`[A DEFINIR]`.
4. **Subagentes:** preferência atual (memória) é `opencode/hy4-flash-free#high` primeiro; se a quota acabar/falhar, usar `opencode-go/deepseek-v4.1-flash#max`. O `AGENTS.md` ainda diz DeepSeek como padrão, mas a instrução explícita do usuário vence. Nesta sessão a quota hy4 free esgotou e a entrega foi feita no fallback.
5. **Git:** commit + push ao concluir; `main` sempre com a última fase completa e jogável. Pages é o canal de teste do usuário (celular).
6. **Convenção:** Fase (entrega), Lote (trabalho paralelizado), Bloco (critério de aceite).
7. **Contrato de entrega:** fases sem pausa para validação; parar só por dúvida/problema importante; cada fase commit/push; a fase seguinte não entra no `main` até gates verdes; o usuário testa a última publicada e acumula comentários; decisões menores são documentadas.
8. **Unidade:** mundo 540×1080, 20 u = 1 m.

---

## 15. Próximos passos recomendados

1. **Receber o teste/lista de ajustes da 0.12.0** no celular e classificar cada item (transição, densidade, elemento, Aimed, ímã, streak, capítulo).
2. **Rodada consolidada de ajustes da 0.12.0:** uma versão (`0.12.1-dev` → `0.12.1-mvp1`), nota em `docs/release/`, gates verdes, commit e push.
3. **Repetir o ciclo curto** até o veredito de "pronto para publicar".
4. **N15/N16** só se o teste mantiver a aprovação.
5. **Mecânicas que complementem o toque:** `[A DEFINIR]`; só avançar com proposta e decisão do usuário. Não reabrir a linha/F9 sem pedido explícito.
6. **Publicação nos portais:** itch.io → GameFlare → Playgama (vendorizar a Bridge mais recente) → CrazyGames Basic; gerar o ZIP com o SHA correto e validar cada upload.
7. Só depois da aprovação humana: tag e GitHub Release. O branch `experiment/controle-linha` não deve ser publicado no Pages nem mesclado sem nova decisão.

---

## 16. Prompt de kickoff (copiar para a nova sessão)

```text
Você é o agente de implementação do Keepie-Uppie, um arcade HTML5 vertical em Phaser 3 + TypeScript + Vite, no diretório /mnt/SSD-Secundario/Nextcloud/5-GameProjects/5-keepie-uppie.

A build atual é a 0.12.0-mvp1 (F8, código 23993e1, árvore 4deca9b), publicada em https://rigato.github.io/keepie-uppie/. O controle vigente é o TOQUE. O experimento F9 de controle por linha (0.13.0-exp/0.13.1-exp) foi rejeitado no teste pelo usuário em 17/12/2026 (a linha tem vantagens para bolas rápidas/laterais, mas é mais contra-intuitiva) e está arquivado no branch remoto experiment/controle-linha (4cbe7bc), em docs/old/ e nas notas históricas de docs/release/; não faz parte da main nem do Pages. Não reabra a F9 sem pedido explícito. O usuário quer que futuras mecânicas complementem o toque, não substituí-lo. A rodada de ajustes da 0.12.0 ficou pausada pelo experimento e volta a ser o foco. Está aguardando a lista de ajustes da 0.12.0 no celular.

Antes de qualquer coisa:
1. Leia AGENTS.md, docs/handoff-v4.0.md, docs/gdd-keepie-uppie.md (v1.14), docs/conteudo-capitulos.md, docs/spec-tecnica-publicacao.md e docs/readme-keepie-uppie.md. Se precisar de histórico, use docs/old/ (não edite docs históricos).
2. Rode git log --oneline -8, git status, npm ci, npm run typecheck e npm test (237 testes / 17 arquivos). Abra o Pages e confira o rótulo F8 · 0.12.0-mvp1 · <sha>, sem sufixo LINHA/TOQUE.
3. Não reintroduza a linha na main; não refaça as decisões aprovadas (capítulos B, argolas removidas, Aimed dois estágios/3 s, teto 3300, Chutão 3025). Não feche decisão de design: registre [CONFIRMAR]/[A DEFINIR].
4. Siga a convenção Fase/Lote/Bloco e o contrato de entrega do AGENTS.md (commit + push ao concluir; main sempre jogável).
5. Subagentes: use opencode/hy4-flash-free#high primeiro; se a quota acabar/falhar, use opencode-go/deepseek-v4.1-flash#max (o AGENTS ainda diz DeepSeek, mas a instrução explícita do usuário vence).
6. O primeiro passo é perguntar ao usuário pela lista de ajustes da 0.12.0 (manter/ajustar/eliminar) e transformar em uma rodada consolidada. Não comece features novas antes do feedback.

Quando for implementar, mantenha os números de gameplay em src/game/tuning.ts, a lógica pura em src/core/ com testes, e documente cada correção em docs/release/ com versão e SHA. Não crie tag nem GitHub Release antes de teste humano e aprovação.
```

---

## 17. Histórico recente (referência)

```text
(este commit) docs: organiza a pasta docs e cria o handoff v4.0 (0.12.0)
6542d07 docs(0.12.0): fix25 volta ao toque e arquiva a F9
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
44dd815 docs(conteudo): mapa de capitulos, inventario e propostas de conteudo
48bd633 docs(playtest): registra rodada 1 e proposta de progressao
```

> O SHA do commit que contém este handoff é o que aparece no rótulo live `F8 · 0.12.0-mvp1 · <sha>`; o código da 0.12.0 continua `23993e1`. O branch `experiment/controle-linha` permanece em `4cbe7bc` (`0.13.1-exp`), fora da `main` e do Pages.
