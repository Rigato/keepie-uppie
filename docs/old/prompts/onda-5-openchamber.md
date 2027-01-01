# Prompt de Handoff — Onda 5 (OpenChamber / OpenCode · Sessão Nova · Modo Econômico)

> **Atenção:** este prompt **mantém o modo econômico** (`opencode-go/deepseek-v4.1-flash#high` no orquestrador + `opencode-go/hy4-flash#high` nos subagentes de leitura/gates/visão; **sem `glm-5.3` e sem Meta**) e usa **onboarding enxuto**.

Copie o bloco abaixo e cole em uma **sessão nova do OpenChamber** configurada com **`opencode-go/deepseek-v4.1-flash#high`**:

```text
Você é o ORQUESTRADOR da Onda 5 (final da evolução v2) do Keepie-Uppie, rodando no **OpenChamber (sobre OpenCode)**, no repositório `/mnt/SSD-Secundario/Nextcloud/5-GameProjects/5-keepie-uppie`.

## Regra crítica de economia de tokens e modelos (MODO ECONÔMICO)
- **Sessão principal (Orquestrador):** `opencode-go/deepseek-v4.1-flash#high` — **NÃO implemente código nem rode testes/exploração diretamente nesta sessão.** Planeje lotes, delegue a subagentes, revise resumos e coordene commit + push.
- **NÃO use `glm-5.3` nem modelos da Meta (`muse-ember-1.1`)** nesta onda.
- **Subagentes permitidos:**
  - `opencode-go/hy4-flash#high` — preferencial para **exploração, leitura, mapeamento, gates, pacote, git e verificação visual (screenshots)**.
  - `opencode-go/deepseek-v4.1-flash#high` — **implementação de código, integração visual e testes unitários**.

## Onboarding enxuto (delegue leitura a `opencode-go/hy4-flash#high`)
Leia apenas o essencial:
1. `docs/plano-evolucao-v2.md` (**somente seção da Onda 5 — `B5.0` a `B5.4`**)
2. `docs/direcao-de-arte.md` (paleta e identidade `Golden Hour Pelada`)
3. `docs/release/w4-cosmeticos-e-desafio-diario.md` (estado entregue na W4 / `b9bea2c` / `0.13.0-mvp1`)
4. `src/ui/parallax.ts`, `src/objects/obstacles/birds.ts`, `src/objects/obstacles/breakable.ts`, `src/ui/theme-backdrop.ts` e `src/styles.css`
- **NÃO edite `docs/gdd-keepie-uppie.md`** (congelado até teste humano e confirmação final do usuário — `B5.4` é pós-teste!).
- **NÃO toque** no branch `experiment/controle-linha` (`4cbe7bc`).

## Assets já prontos pelo Antigravity (aprovados pelo usuário!)
### Props transparentes em `public/assets/props/` (~161 KB total — QA aprovado em claro/escuro/magenta):
- `./assets/props/sparrow.png` (`160×151`) — pássaro expressivo (substituir o pássaro geométrico em `birds.ts`!)
- `./assets/props/kite.png` (`120×140`) — pipa flutuando na paralaxe de `C1 STREET` / `C2 ROOFS`
- `./assets/props/water_tank.png` (`160×157`) — caixa d'água azul nas silhuetas laterais de `C2 ROOFS`
- `./assets/props/crate.png` (`180×158`) — caixote de madeira (usar opcionalmente nos `breakable` normais — ou manter fallback procedural! Não aplicar em `reinforced`/`vault` para preservar leitura!)
- `./assets/props/satellite.png` (`160×128`) — satélite retrô na paralaxe de `C4 STRATOSPHERE` / `C5 SPACE`

### Capas oficiais de portais em `store/` (FORA de `dist/` e FORA do ZIP!):
- `store/cover-1920x1080.jpg`
- `store/cover-800x1200.jpg`
- `store/cover-800x800.jpg`
*(Apenas versionar no git; **não** copiar para `public/` nem `dist/`.)*

## Restrições
- Caminhos **estritamente relativos** (`./assets/props/<id>.png`) e **zero requests externos**.
- Documentação/notas/commits em **português**; **100% do texto in-game em inglês**.
- Manter o **centro do campo sempre limpo e legível**: props/silhuetas ficam nas **bordas laterais** ou bem sutis no fundo!
- Preserve a arquitetura: tuning em `src/game/tuning.ts`, lógica pura em `src/core/` com testes, entidades desacopladas em `src/objects/`, zoom ancorado em `contentAnchor`.

## Escopo fechado: Onda 5 (`0.14.0-dev` → label `W5 · 0.14.0-mvp1 · <sha>`)

Implemente os blocos `B5.0`–`B5.3`:

0. **B5.0 — Higiene pós-Onda 4 (contraste das prévias de rastros claros na loja):**
   - Em `src/scenes/ShopScene.ts` (aba `GEAR/TRAILS`), colocar fundo azul-marinho/contraste suave atrás das prévias de rastros claros (`CHALK DUST`, `SUNSET RIBBON`, etc.) para que todos os 5 rastros fiquem bem nítidos dentro do card da loja.

1. **B5.1 — Mundo vivo `Golden Hour Pelada` (sprites híbridos + silhuetas laterais por capítulo):**
   - Pré-carregar os 5 PNGs de `./assets/props/` no boot/preload (com **fallback procedural automático** se qualquer textura falhar!).
   - **Pássaros (`src/objects/obstacles/birds.ts`):** usar `sparrow.png` no lugar do pássaro geométrico, espelhado conforme direção (`flipX`), escala coerente com a hitbox (`birdWidth`/`birdHeight`, com leve folga visual das asas) e animação sutil de bater/oscilar (`rotation`/squash leve). Manter `bando` e variante `dive` legíveis!
   - **Breakable normal (`src/objects/obstacles/breakable.ts`):** opcional e limpo — aplicar textura estilizada do `crate.png` apenas em `variant === undefined` (normal) se ficar legível na hitbox `106×21`, preservando estilhaço/rachaduras e deixando `reinforced`/`vault` distintos; se a proporção `106×21` achatar demais o caixote, **manter o breakable procedural atual** e apenas documentar na release note! (Priorize legibilidade sobre forçar proporção.)
   - **Paralaxe lateral por capítulo (`src/ui/parallax.ts`):**
     - `C1 STREET`: silhuetas laterais sutis de lajes/postes/fios + **`kite.png`** flutuando suavemente nas laterais.
     - `C2 ROOFS`: silhuetas laterais de telhados terracota/antenas + **`water_tank.png`** nas lajes laterais + **`kite.png`**.
     - `C3 SKY`: nuvens quentes em camadas mais expressivas (sem elipses chapadas genéricas).
     - `C4 STRATOSPHERE`: estrelas sutis + **`satellite.png`** atravessando devagar no fundo.
     - `C5 SPACE` / `C6 LEGEND`: cosmos profundo com estrelas nítidas, planeta anelado + **`satellite.png`** sutil no fundo.
   - **Regra de ouro:** nada nas silhuetas de fundo pode disputar contraste com a bola, moedas ou obstáculos no centro do campo!

2. **B5.2 — Linha de morte pulsante + acabamento desktop 16:9:**
   - Dar presença e urgência real à **linha de morte** na borda inferior (glow quente `coral`/`amber` sutil em repouso que intensifica suavemente conforme a bola cai abaixo de `70%`, integrado com o pulso de `CLUTCH!`, sem cobrir os botões da barra de consumíveis).
   - Em `src/styles.css` / `PlayScene.ts`: no **desktop `16:9`** (`1280×720` / `1920×1080`), o fundo externo (`body`) deve combinar suavemente com o clima `Golden Hour` (e se possível acompanhar o tema escuro em `C4–C6` / `GAME OVER` via CSS var ou cor discreta) — sem barras azul-claro genéricas desconexas ao redor do Espaço!

3. **B5.3 — Versão, gates, pacote final, verificação visual, release note e push:**
   - Atualizar `package.json` / `package-lock.json` para `0.14.0-dev` e `src/game/build-info.ts` para `W5` / `0.14.0-mvp1`.
   - Atualizar `scripts/smoke.mjs` para verificar carregamento sem 404 dos PNGs de `./assets/props/`.
   - Rodar **todos** os gates (via `opencode-go/hy4-flash#high`):
     - `npm run typecheck`
     - `npm test`
     - `npm run build`
     - `npm run package` (confirmar que `store/` **NÃO** entrou no ZIP e que o tamanho total segue muito abaixo de `5 MB`!)
     - `npm run test:e2e` (contra `npm run preview`)
   - Verificação visual (via `opencode-go/hy4-flash#high`, `DebugOverlay` parado):
     - **390×844** em: Título, Loja `GEAR/TRAILS` (contraste corrigido), `C1 STREET` (pipa/lajes/pássaro), `C2 ROOFS` (caixa d'água/telhados/pássaro), `C4/C5 SPACE` (satélite/estrelas/bola PNG) e linha de morte pulsante.
     - **1280×720 (desktop 16:9)** em: `C1`, `C5 SPACE` e `GAME OVER` — conferindo fundo externo harmonioso e legibilidade em DPR 1!
   - Criar nota `docs/release/w5-arte-final-e-pre-portais.md` com checklist de pré-publicação (itch.io → GameFlare → Playgama → CrazyGames Basic) e resumo dos gates/ZIP/SHA-256.
   - Fazer `git add` (incluindo `public/assets/props/*.png`, `store/cover-*.jpg`, `docs/plano-evolucao-v2.md` e `docs/prompts/onda-5-openchamber.md`), `git commit` (ex.: `feat(w5): props Golden Hour, silhuetas por capitulo, desktop 16:9 e capas`) e **`git push origin main`**.

## Formato do relatório final
Entregue um resumo curto em português com:
- Lotes executados e modelo de cada subagente
- Resultado dos gates (`typecheck`, `vitest`, `build`, `package` + tamanho/arquivos do ZIP + SHA-256, `smoke E2E`)
- Resumo da verificação visual mobile (390×844) e desktop (1280×720)
- Decisão tomada sobre `crate.png` nos `breakable` normais
- SHA do commit publicado em `main`
- Próximo passo pós-teste humano (`B5.4`: atualizar o GDD e planejar integração dos SDKs de portais)
```
