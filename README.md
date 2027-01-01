# Keepie-Uppie

Embaixadinha vertical infinita: a bola cai, você toca para lançá-la ao alto e a altitude em metros é o placar.

## Stack

- [Phaser 3.90](https://phaser.io/) + TypeScript 5.9 + Vite 7.3
- Vitest para a lógica pura
- Node.js 24 (LTS)

## Como rodar

```bash
npm ci
npm run dev
```

O Vite sobe o servidor com `host: true`, então a página também abre pelo celular na mesma rede.

| Script | O que faz |
|---|---|
| `npm run dev` | servidor de desenvolvimento |
| `npm run typecheck` | checagem de tipos (`tsc --noEmit`) |
| `npm run test` | testes unitários (Vitest) |
| `npm run build` | typecheck + build estático em `dist/` |
| `npm run preview` | serve o build de `dist/` |
| `npm run test:e2e` | smoke E2E com Playwright contra um preview (Chromium do sistema ou instalado via `playwright-core`) |
| `npm run package` | build + validação + ZIP e manifest em `release/` |

## Estrutura

| Pasta | Conteúdo |
|---|---|
| `src/platform` | adaptador de plataforma, armazenamento local e boot |
| `src/game` | configuração, tuning, eventos, contratos e estado da run |
| `src/core` | lógica pura, sem Phaser (chute, câmera, spawner) |
| `src/scenes` | cenas do Phaser e painel de debug |
| `src/ui` | HUD, loja, Pit-Stop e elementos de interface |
| `src/fx` | áudio sintetizado (WebAudio), partículas e shake |
| `public/assets` | assets PNG `Golden Hour Pelada` (`balls/`, `icons/`, `props/`, `sprites/`) |
| `store` | capas oficiais de portais (`1920×1080`, `800×1200`, `800×800`), fora do build/ZIP |
| `tests` | testes unitários (Vitest) |
| `scripts` | smoke E2E e empacotamento |
| `release` | artefatos gerados (ZIP + manifest), fora do git |

## Publicação

Push em `main` dispara `.github/workflows/deploy.yml`: instala com `npm ci`, roda `typecheck`, `test`, `build` e o **smoke E2E** (Chromium via Playwright), e só então publica `dist/` no GitHub Pages — https://rigato.github.io/keepie-uppie/

A fonte do Pages precisa estar em **GitHub Actions**. Se voltar para "Deploy from a branch", o Pages publica o `index.html` de origem (que aponta para `/src/main.ts`) e o site quebra.

O workflow também pode ser disparado manualmente (`workflow_dispatch`). Se o celular mostrar uma versão antiga, recarregue forçado: o Pages tem cache de CDN.

## Estado do projeto

**Build publicada (`W9.3 · 0.21.0-mvp1`):** evolução v2 concluída (`W1–W5.1`) e evolução v3 em andamento (`W6`, `W7`, `W8.1`, `W8.1.1`, `W8.2`, `W9.1`, `W9.2` e `W9.3` concluídas). Jogável em https://rigato.github.io/keepie-uppie/.

Principais destaques atuais:
- **Core & Game Feel:** toque direto na bola em queda, estamina com safeguard de emergência (`y >= 70%`), `CLUTCH!` nos 20% inferiores, `VOLLEY!`/`BANK!`, `ON FIRE!` (Fever com breakables comuns quebrando em qualquer velocidade), `Aimed Shot` estilingue 100% força, `MAGNET` com fisgada (`latch`), feedback completo nos pássaros (`birdHit` + cambalhota + penas) e `Goal` esmaecido/sem colisão após pontuar.
- **Progressão & Economia:** 6 cenários (`STREET` `0–800 m`, `ROOFS` `800–1600 m`, `SKY` `1600–2400 m`, `STRATOSPHERE` `2400–3500 m`, `SPACE` `3500–5000 m`, `LEGEND` `5000 m+`), **Pit-Stop Shop a cada `1000 m`** com inflação progressiva e retomada segura (`TAP TO RESUME`), 7 consumíveis (2 passivos automáticos — `SAFETY NET` e `COIN DOUBLER` a `200 COINS` — + 5 ativáveis para 3 slots), 3 missões rotativas + `RANK`, Desafio Diário (`DAILY`) e resumo financeiro completo no `GAME OVER` (`EARNED / SPENT / NET / BANK`).
- **Powerups do mundo (9 pickups) e 8 combos (`W9.3`):** Magnet, Aimed Shot, Bounce Floor, Sweet Spot, Feather, Coin Trail (moedas à frente da bola), Wrecking Ball (estilhaça breakables e atravessa barreiras/pássaros), Adrenaline (sem dreno de estamina + streak) e Giant Ball (bola ×1,35). Combinar dois powerups ativos dispara **`GOLDEN VACUUM`**, **`MIDAS ROCKET`**, **`BULLET TIME`**, **`PINBALL JACKPOT`**, **`SNIPER SHOT`**, **`MOON GRAVITY`**, **`GUIDED MISSILE`** (míssil steerado pelo ponteiro) ou **`TITAN SMASH`**, com banner `COMBO! <NOME>`, chip dedicado no HUD e registro de combos descobertos.
- **Desafio Diário (`DAILY ×2 COINS`):** mesmo traçado e modificador do dia para todos, sem Pit-Stop, com **moedas ×2** cumulativas a Fever e Coin Doubler, selo `2× COINS` no card e no banner da partida.
- **Título e Guide (`W9.3`):** novo `TitleScene` em grade `344 u` (perfil compacto, `PLAY`, card `DAILY CHALLENGE`, `SHOP` + `? GUIDE`) e overlay **`GUIDE`** com 4 abas (`MODES`, `BOOSTS`, `POWERUPS`, `COMBOS`), ícones/medalhões PNG reais e `✓` nos combos descobertos, acessível do Title e do Pause.
- **Arte `Golden Hour Pelada` (pipeline híbrido PNG + procedural):** 6 bolas PNG, 7 ícones PNG de consumíveis, 5 props (incluindo skyline integrado `C1–C2`, pardal, pipa, satélite), 18 sprites (6 da Leva 1, 3 breakables e 9 pickups `128×128`) e 3 capas de portal em `store/`.
- **Qualidade:** `647` testes unitários (`42` arquivos), smoke E2E `23/23`, ZIP validado em `~1,59 MiB` (caminhos 100% relativos, zero requests externos).

## Documentação

- `docs/plano-evolucao-v3.md` — roadmap ativo da v3 (`W6–W9`) e decisões aprovadas
- `docs/direcao-de-arte.md` — guia oficial `Golden Hour Pelada` e inventário de assets PNG
- `docs/gdd-keepie-uppie.md` — GDD vigente (congelado até consolidação na `W9`)
- `docs/spec-tecnica-publicacao.md` — requisitos técnicos de publicação HTML5 (itch.io, GameFlare, Playgama, CrazyGames)
- `docs/release/` — registro cronológico de todas as builds (até `w9.3`)
- `docs/old/` — documentos históricos, planos anteriores (`v2`, `mvp01`), handoffs antigos e prompts executados
- `AGENTS.md` / `GEMINI.md` — regras de trabalho do fluxo duplo (Antigravity + OpenChamber)

Repositório: https://github.com/Rigato/keepie-uppie
