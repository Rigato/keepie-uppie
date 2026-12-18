# W5 — Arte Final, Mundo Vivo e Pré-Portais (build 0.14.0-mvp1)

| | |
|---|---|
| **Build** | `0.14.0-mvp1` · `W5` |
| **Label esperado** | `W5 · 0.14.0-mvp1 · <sha>` (local sem `GITHUB_SHA`: `W5 · 0.14.0-mvp1 · dev`; o sha curto entra no commit/build publicado) |
| **Pacote** | `package.json` / `package-lock.json` `0.14.0-dev` → ZIP `keepie-uppie-v0.14.0-mvp1.zip` via `scripts/package.mjs` |
| **Data** | 18/12/2026 |
| **Onda** | Onda 5 de `docs/plano-evolucao-v2.md` (blocos B5.0–B5.3; B5.4 fica para depois do teste humano) |
| **Status** | Implementada, **todos os gates verdes** e verificação visual aprovada; sem commit/push nesta etapa de verificação (a cargo do orquestrador) |

## Resumo por bloco

- **B5.0 — Higiene pós-Onda 4:** contraste das prévias da aba `GEAR/TRAILS` ajustado em `src/scenes/ShopScene.ts` — os 5 rastros (`CLASSIC`, `CHALK DUST`, `SPARKS`, `SUNSET RIBBON`, `STARDUST`) ficam nítidos dentro do card, inclusive os claros, sobre fundo de contraste suave. Verificado em screenshots mobile e desktop.
- **B5.1 — Mundo vivo `Golden Hour Pelada`:**
  - Novo catálogo puro `src/core/props.ts` (`PROPS`, `PROP_IDS`, `propAssetPath`, `propTextureKey`, `fitPropSize`, `birdSpriteMetrics`, `birdFlapPose`) e pré-carga em `src/ui/props.ts` (`preloadPropAssets`, `loadedPropTextureKey`) com **caminhos estritamente relativos** `./assets/props/<id>.png` e fallback procedural automático se qualquer textura faltar.
  - `public/assets/props/`: `sparrow.png` (160×151), `kite.png` (120×140), `water_tank.png` (160×157), `crate.png` (180×158), `satellite.png` (160×128) — 5 PNGs locais, sem requests externos.
  - **Pássaros (`src/objects/obstacles/birds.ts`):** o PNG do pardal substitui o desenho geométrico; `flipX` acompanha a direção do bando, a escala cabe na hitbox `birdWidth × birdHeight` com folga visual para as asas (`birdVisual`) e a batida é sutil (`rotation`/squash/offset determinísticos em `birdFlapPose`), com o tremor de contato preservado. Bando em V e variante `dive` intactos.
  - **Paralaxe (`src/ui/parallax.ts` + `src/core/parallax-decor.ts`):** silhuetas laterais por capítulo mantendo o centro limpo — `C1 STREET` (lajes, beirais, postes, fios + pipas), `C2 ROOFS` (telhados terracota, platibandas, antenas + caixas d'água e pipas), `C3 SKY` (nuvens em lobos sobrepostos, sem elipses chapadas), `C4 STRATOSPHERE` e `C5/C6` (estrelas, nebulosa sutil, planeta anelado e satélite atravessando o fundo com alpha baixo). A troca de silhuetas/props acompanha `theme.chapterId` no mesmo `t` do blend de capítulo.
- **B5.2 — Linha de morte pulsante e desktop 16:9:**
  - Novo módulo puro `src/core/death-line.ts` (`deathLineUrgency`, `deathLineIntensity`) e view `src/ui/death-line.ts` (`DeathLineView`, depth 9.4 — acima do conteúdo, abaixo da faixa CLUTCH!/HUD/barra). Glow quente âmbar→coral e linha fina coral na borda inferior: sutis em repouso, intensificam suavemente quando a bola **está caindo (`vy > 0`) abaixo de 70% da tela**, com o mesmo pulso do CLUTCH!.
  - Novo `src/ui/page-atmosphere.ts` (`setPageAtmosphere`): o `data-atmosphere` do `<html>` troca entre `golden` (C1–C3) e `night` (C4–C6 e GAME OVER). `src/styles.css` faz o crossfade das camadas do `body` e dos trilhos laterais; em `1280×720` o campo fica centralizado com trilhos laterais coerentes, sem barras azul-claro desconexas ao redor do Espaço.
- **B5.3 — Versão, gates, pacote final e verificação:**
  - `package.json` / `package-lock.json` em `0.14.0-dev`; `src/game/build-info.ts` com `BUILD_PHASE = 'W5'` e `BUILD_VERSION = '0.14.0-mvp1'`; `scripts/smoke.mjs` agora valida o carregamento dos 5 PNGs de props sem 404 (novo passo `Props: 5 PNGs de ./assets/props/ carregados`).
  - Capas em `store/` versionadas à parte, **fora de `public/`, `dist/` e do ZIP** (detalhes abaixo).

## Decisão técnica — `crate.png` nos breakables

O `crate.png` **não foi aplicado** ao breakable normal: a hitbox do obstáculo é `106×21` e a textura (180×158) achataria o caixote de forma ilegível, quebrando a leitura do obstáculo e dos estilhaços/rachaduras. Priorizou-se a legibilidade e manteve-se o **breakable procedural atual** para `normal`, `reinforced` e `vault`. O PNG segue versionado em `public/assets/props/` para uso futuro, sem impacto no build. `[CONFIRMAR]` se o usuário quiser revisitar essa decisão com uma arte em proporção mais próxima de 5:1.

## Gates (execução local em 18/12/2026)

| Gate | Resultado | Detalhe |
|---|---|---|
| `npm run typecheck` | **exit 0** | `tsc --noEmit`, limpo |
| `npm test` | **exit 0** | **30 arquivos, 443 testes**, todos verdes (Vitest 4.1.12) |
| `npm run build` | **exit 0** | 93 módulos; aviso apenas do chunk do Phaser (~1,43 MB), pré-existente |
| `npm run package` | **exit 0** | validação OK; 14 arquivos; ZIP 878,2 KiB; SHA-256 `94ade0e3d53fefa3b91b424789d60139f3ee95aad40584ff36004cc4e4f5db7d` |
| `npm run test:e2e` | **exit 0** | `scripts/smoke.mjs` contra `npm run preview` (porta 4173): **PASS 16/16**, 0 erros de console/pageerror, 0 respostas HTTP ≥ 400 / `requestfailed` |

O E2E cobriu, entre outros, o boot com 6 PNGs de bolas 192×192, os **5 PNGs de props sem 404**, o fluxo `BOOSTS → GEAR/BALLS → GEAR/TRAILS → BACK`, chute/morte/retry/save, estamina (4 toques + bloqueio + recarga + emergência), barra de ativáveis, Pause com câmera rolada, rotação da bola, quique da barreira e GAME OVER nos limiares 59/60 moedas. Preview subido em background e **encerrado ao final** (nenhum servidor ativo em 4173).

## Pacote final

- **Arquivo:** `release/keepie-uppie-v0.14.0-mvp1.zip`
- **Tamanho:** 899.267 bytes (**878,2 KiB ≈ 0,86 MB**) — muito abaixo da meta de 5 MB
- **Conteúdo não comprimido:** 1.944.215 bytes (1.898,6 KiB) · **14 arquivos** · maior path: 30 caracteres
- **SHA-256:** `94ade0e3d53fefa3b91b424789d60139f3ee95aad40584ff36004cc4e4f5db7d` (conferido por `sha256sum` e igual ao `release/manifest.json`)
- **Lista interna (`unzip -l`):**
  - `index.html`
  - `assets/index-BVdv35nA.js`
  - `assets/index-DwwvBRVy.css`
  - `assets/balls/{cosmic_orb,fireball,golden_sunset,legend_gold,retro_70s,street_beat}.png`
  - `assets/props/{crate,kite,satellite,sparrow,water_tank}.png`
- **`store/` e `cover-*.jpg` NÃO entraram no ZIP** (`unzip -Z1 … | grep -Ei 'store|cover'` vazio) e **não foram copiados** para `public/` nem `dist/`. `index.html` e CSS sem URLs absolutas/externas; caminhos relativos preservados (compatível com GitHub Pages e subpastas dos portais).

## Capas de portal (`store/`)

- `store/cover-1920x1080.jpg`
- `store/cover-800x1200.jpg`
- `store/cover-800x800.jpg`

Geradas pelo Antigravity no padrão `Golden Hour Pelada`, seguindo `docs/spec-tecnica-publicacao.md` §8 (sem texto além do título, sem “Play now”/“New”, sem logos de terceiros). Versionadas no git, **fora do build jogável**.

## Verificação visual (Playwright/Chromium, `DebugOverlay` parado)

Método: `game.scene.stop('DebugOverlay')` confirmado inativo antes de cada captura; física/câmera/spawners congelados e paralaxe travada em tempo fixo para poses determinísticas; um único bando de pássaros plantado por cena; tema/HUD sincronizados com o capítulo simulado. Screenshots em `/tmp/opencode/onda5-screens/` (**não versionados**). **0 erros de console/pageerror/404** nas duas sessões.

### Mobile — 390×844 @2x

| Screenshot | Achado |
|---|---|
| `mobile-01-title.png` | Bola PNG nítida, nuvens em lobos suaves, `DAILY · LOW GRAVITY`, `TAP TO PLAY`, `SHOP` e build label legíveis; sem sobreposições. |
| `mobile-02-shop-trails.png` | 5 rastros visíveis; os claros (`CLASSIC`, `CHALK DUST`) nítidos sobre a prévia escura; preços/estados `EQUIPPED`/`BUY` coerentes. |
| `mobile-03-C1-street.png` | `CHAPTER 1 · STREET` com 80 m; pipas e silhuetas de lajes/postes/fios nas bordas; pardal PNG alinhado à hitbox e apontando na direção da travessia; centro limpo e bola legível; linha de morte discreta em repouso. |
| `mobile-04-C1-death-line-danger.png` | Bola em queda a ~89% da tela: glow coral/âmbar sobe da borda com intensidade claramente maior que em repouso, sem cobrir HUD/barra. |
| `mobile-05-C2-roofs.png` | `CHAPTER 2 · ROOFS` 350 m; caixas d'água e telhados terracota nas laterais, pipas, pardal e bola legíveis; centro desafogado. |
| `mobile-06-C5-space.png` | `CHAPTER 5 · SPACE` 1700 m; estrelas nítidas, planeta anelado, satélite PNG visível no fundo, nuvens escuras sutis; HUD claro legível sobre o cosmos. |
| `mobile-07-game-over.png` | Overlay escuro, tipografia e missões legíveis, barra de progresso e badge `!` do SHOP corretos. |

### Desktop — 1280×720 @1x (DPR 1)

| Screenshot | Achado |
|---|---|
| `desktop-01-title.png` / `desktop-02-shop-trails.png` | Campo central 360×720 com trilhos laterais; fundo Golden Hour harmonioso; loja sem cortes. |
| `desktop-03-C1-street.png` | Fundo externo âmbar/creme combinando com C1; pipas, silhuetas e pardal nas bordas/centro sem competir com a bola. |
| `desktop-04-C1-death-line-danger.png` | Glow da linha de morte visível na base sem invadir a barra de consumíveis. |
| `desktop-05-C2-roofs.png` | Telhados/caixas d'água laterais coerentes com o clima quente; legibilidade mantida. |
| `desktop-06-C5-space.png` | **Fundo externo escuro/coerente com o Espaço — sem barras azul-claro desconexas**; HUD, satélite e bola legíveis. |
| `desktop-07-game-over.png` | Fundo `night` harmonioso, botões `PLAY AGAIN`/`SHOP` e missões legíveis em DPR 1. |

Nenhum artefato de corte, halo, sobreposição ou regression visual encontrado. Todos os textos in-game permanecem 100% em inglês.

## Pontos `[CONFIRMAR]` / `[A DEFINIR]` para o usuário

- `[CONFIRMAR]` **Semântica da linha de morte:** a implementação intensifica o glow/pulso **somente quando a bola está caindo (`vy > 0`) abaixo de 70% da tela**; em repouso (bola parada/subindo) a linha fica sutil. Confirmar se essa é a leitura de perigo desejada ou se o pulso deve também acompanhar a aproximação sem exigir queda.
- `[CONFIRMAR]` **Troca de silhuetas no meio do blend de capítulo:** `theme.chapterId` (e, portanto, as silhuetas/props) troca em `t ≥ 0.5` da transição, como o anel do planeta, evitando "meio cenário". Confirmar se a troca abrupta no meio dos 60 m de blend agrada ou se deve ser suavizada.
- `[CONFIRMAR]` **`crate.png`:** manter o breakable procedural (decisão atual, ver seção própria) ou rever com uma arte em proporção compatível com `106×21`.
- `[A DEFINIR]` **Calibração de alphas/posições das silhuetas e props** após o teste humano no celular — os valores atuais priorizam o centro limpo; ajustes finos de densidade ficam em `src/core/parallax-decor.ts` e `TUNING.deathLine`.
- `[TESTE]` Recarga forçada no celular/GitHub Pages para evitar cache da versão anterior; conferir o build label no topo da tela (`W5 · 0.14.0-mvp1 · <sha>`).

## Checklist de pré-publicação (próximos passos, após teste humano)

Ordem recomendada em `docs/spec-tecnica-publicacao.md` §1.2 — **sem tag/Release antes de aprovação humana explícita**:

- [ ] **itch.io** — publicar ZIP HTML5; save via `localStorage`/mock; ZIP abre em iframe; fatia/preço definidos pelo usuário.
- [ ] **GameFlare** — mesmo ZIP/hash; sem ads internos; conta verificada (pode travar).
- [ ] **Playgama** — sandbox com Bridge (SDK real, `game_ready`, storage da conta, ads); fora da Playgama o build atual **ainda não** integra o Bridge — ver B5.4.
- [ ] **CrazyGames Basic** — QA de qualidade, 3 capas de `store/`, descrição ≥ 100 palavras, controles, orientação `PORTRAIT` e mute via SDK; Basic sem receita.
- [ ] Revalidar `unzip -l`, `unzip -t` e SHA-256 do **mesmo** ZIP em cada portal; não reenviar build idêntico sem mudança concreta.

## Próximo passo — B5.4 (pós-Onda 5)

Após o teste humano no navegador/celular e a confirmação explícita do usuário:

1. Atualizar `docs/gdd-keepie-uppie.md` consolidando o que foi testado e aprovado nas Ondas 1–5 — **o GDD segue congelado até lá** (regra do `AGENTS.md`).
2. Planejar a integração dos SDKs reais de portais (Bridge Playgama / CrazyGames Data Module) em fase fora da v2, respeitando o build único e zero request externo fora do portal.

## Observações e riscos

- Nenhuma correção de código foi feita após `npm run build` / `npm run package`; os números e o SHA-256 acima correspondem exatamente ao ZIP gerado e verificado nesta sessão.
- Label local do build: `W5 · 0.14.0-mvp1 · dev` (Vite/define usa `GITHUB_SHA` quando presente; no CI/Pages o sha curto do commit entra no label e no build).
- `docs/gdd-keepie-uppie.md` inalterado; branch `experiment/controle-linha` (`4cbe7bc`) não tocado; sem tag nem GitHub Release.
- Esta nota foi criada na etapa de verificação; **commit e push em `main` pendentes** e devem incluir `public/assets/props/*.png`, `store/cover-*.jpg`, `docs/plano-evolucao-v2.md`, `docs/prompts/onda-5-openchamber.md` e este arquivo.
