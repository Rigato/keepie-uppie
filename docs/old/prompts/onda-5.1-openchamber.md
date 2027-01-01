# Prompt de Handoff — Hotfix W5.1 (Cenário Coeso Golden Hour · OpenChamber · Modo Econômico)

Copie o bloco abaixo e cole em uma **sessão nova do OpenChamber** configurada com **`opencode-go/deepseek-v4.1-flash#high`** (ou continue a sessão da W5 se ela ainda estiver com contexto `< 60%`):

```text
Você é o ORQUESTRADOR do hotfix **W5.1** (correção visual do cenário de `C1 STREET` / `C2 ROOFS` + nuvens) no repositório `/mnt/SSD-Secundario/Nextcloud/5-GameProjects/5-keepie-uppie`.

## Regra de modelos (MODO ECONÔMICO — zero Meta)
- **Orquestrador:** `opencode-go/deepseek-v4.1-flash#high` (não edite código nem rode baterias diretamente).
- **Subagentes:**
  - `opencode-go/hy4-flash#high` — leitura, gates, pacote, git e **verificação visual (screenshots)**.
  - `opencode-go/deepseek-v4.1-flash#high` — implementação e testes unitários.
- **NÃO use `glm-5.3` nem modelos da Meta (`muse-ember-1.1`).**

## Onboarding mínimo (`opencode-go/hy4-flash#high`)
Leia apenas:
1. `src/core/parallax-decor.ts`, `src/ui/parallax.ts`, `src/core/props.ts`, `src/ui/props.ts`
2. `src/scenes/PlayScene.ts` (apenas onde `this.parallax.update(...)` é chamado)
- **NÃO edite `docs/gdd-keepie-uppie.md`** (congelado até confirmação final).
- **NÃO toque** no branch `experiment/controle-linha` (`4cbe7bc`).

## Novos assets PNG já prontos e aprovados (em `public/assets/props/`)
QA visual aprovado em claro (`C1`), pôr do sol (`C2`) e magenta — zero halo, zero furo interno:
- `./assets/props/skyline_left.png` (`180×844` RGBA, `271,7 KB`) — faixa esquerda integrada de lajes, telhados terracota, caixas d'água assentadas, postes, antenas e varais.
- `./assets/props/skyline_right.png` (`180×801` RGBA, `242,3 KB`) — faixa direita integrada (não idêntica à esquerda!).

## Problema a resolver (encontrado no teste visual da W5)
1. Em `C1/C2`, `water_tank.png` estava flutuando solto entre prédios (`y: 230/560` sem laje abaixo), com `bobY`/`swayRotation` e **scroll 3,3× mais rápido** (`timeMs * 0.004` vs `0.0012`) que as silhuetas.
2. Os prédios procedurais (`alpha 0.055–0.075`) sumiam atrás dos props opacos (`alpha 0.85–0.92`), parecendo adesivos flutuando.
3. As nuvens em lobos desenhavam `fillCircle` com `alpha < 1` por círculo, criando efeito de bolhas "diagrama de Venn".
4. As pipas (`kite.png`) não tinham linha conectando para baixo ao cenário.

## Escopo fechado: Hotfix `W5.1` (`0.14.1-dev` → label `W5.1 · 0.14.1-mvp1 · <sha>`)

1. **Integrar `skyline_left.png` e `skyline_right.png` (substituindo silhuetas soltas + `water_tank` flutuante):**
   - Adicionar `skyline_left` e `skyline_right` em `src/core/props.ts` (`./assets/props/skyline_left.png` e `./assets/props/skyline_right.png`) e pré-carregar via `preloadPropAssets`.
   - **Remover** os props flutuantes `water_tank` de `PARALLAX_PROPS` (as caixas d'água agora fazem parte da arte integrada — impossível flutuar!) e remover os retângulos/triângulos soltos de `SIDE_SILHOUETTES[1]` e `SIDE_SILHOUETTES[2]`.
   - Em `src/ui/parallax.ts`: posicionar `skyline_left` rente à borda esquerda (`origin(0, 1)`) e `skyline_right` rente à borda direita (`origin(1, 1)`), com **largura renderizada `~112–120 u`** cada (mantendo o corredor central > `300 u` totalmente limpo!) e `alpha` equilibrado (`~0.68–0.78` `[TESTE]` — bem legível como ilustração, sem roubar contraste de bola/moedas/obstáculos).
   - **Scroll vertical natural (saindo do bairro para o céu):** em vez de `wrapSpan` infinito no céu, a base das duas faixas parte da borda inferior (`y = 1080`) em `0 m` e **desce naturalmente conforme `cameraY` sobe** (ex.: `offsetY = Math.max(0, -cameraY) * 0.085` `[TESTE]`, calibrado para que em `~0 m` mostre as casas/lajes de `C1 STREET`, em `~250–400 m` você esteja passando pelos telhados superiores/caixas d'água de `C2 ROOFS`, e por volta de `~550 m` (`C3 SKY`) as duas faixas saiam totalmente pela borda inferior rumo às nuvens!).
   - Garantir que `skyline_left`, `skyline_right`, pipas/linhas e nuvens fiquem **estritamente em `depth` de paralaxe (`~2.02–2.04`)**, **atrás** de `scrim` (8), obstáculos, moedas, bola e HUD (100)!

2. **Pipas (`kite.png`) com linha fina ancorada para baixo:**
   - Manter `kite.png` somente enquanto a faixa do skyline estiver visível (`C1–C2`, sumindo suavemente junto com a saída do skyline).
   - Desenhar uma **linha curva fina** (escura com `alpha` sutil) saindo da pipa para baixo em direção à laje/borda lateral correspondente (`left`/`right`) — sem nunca parecer um adesivo flutuando no vazio!

3. **Nuvens limpas (sem efeito diagrama de Venn):**
   - Em `src/ui/parallax.ts`, pré-renderizar a forma da nuvem **1 única vez** numa textura offscreen (ex.: `CanvasTexture` ou `Graphics.generateTexture` opaca com sombra quente sutil na base e lobos fundidos em 1 silhueta só!), e renderizar as nuvens como `Phaser.GameObjects.Image` com `tint`/`alpha` do tema — **zero intersecção visível entre círculos!**

4. **Versão, gates, pacote, verificação visual e push:**
   - Atualizar `package.json` / `package-lock.json` para `0.14.1-dev` e `src/game/build-info.ts` para `BUILD_PHASE = 'W5.1'`, `BUILD_VERSION = '0.14.1-mvp1'`.
   - Atualizar testes unitários afetados (`tests/props.test.ts`, `tests/parallax-decor.test.ts`) e `scripts/smoke.mjs` (conferir também carregamento dos 2 novos PNGs sem 404!).
   - Rodar gates (via `opencode-go/hy4-flash#high`): `npm run typecheck`, `npm test`, `npm run build`, `npm run package` (verificar ZIP leve sem `store/`) e `npm run test:e2e`.
   - Verificação visual (via `opencode-go/hy4-flash#high`, `DebugOverlay` parado) em **`390×844`** e **`1280×720`**:
     - `C1 STREET` em `0–60 m` (faixas laterais assentadas na base, pipas com linha, nuvens limpas)
     - `C2 ROOFS` em `300–350 m` (topo dos telhados/caixas d'água **100% grudadas nas lajes**, zero prop flutuando!)
     - `C3 SKY` em `600 m` (skyline saiu naturalmente por baixo, céu aberto com nuvens limpas!)
     - `C5 SPACE` em `1700 m` (planeta + satélite preservados, sem regressão!)
   - Criar nota curta em `docs/release/w5.1-skyline-integrado-e-nuvens.md`.
   - Fazer `git add` (incluindo `public/assets/props/skyline_left.png`, `public/assets/props/skyline_right.png`, `docs/prompts/onda-5.1-openchamber.md`), `git commit` (ex.: `fix(w5.1): skyline integrado Golden Hour, pipas com linha e nuvens limpas`) e **`git push origin main`**.

## Relatório final
Entregue resumo curto em português com:
- Modelos usados nos subagentes
- Resultado dos gates + tamanho/SHA-256 do ZIP
- Confirmação visual de zero caixas d'água flutuando e nuvens limpas em C1/C2/C3/C5 + desktop
- SHA do commit em `main`
```
