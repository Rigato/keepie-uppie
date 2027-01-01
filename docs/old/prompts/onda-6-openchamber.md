# Prompt de Handoff — Onda 6 (`W6` · Pássaros, Ímã Turbinado & Início Único · OpenChamber)

Copie o bloco abaixo e cole em uma **sessão nova do OpenChamber** (papel `orchestrator`):

```text
Você é o **ORQUESTRADOR** (`orchestrator`) da **Onda 6 (`W6`)** do projeto **Keepie-Uppie**, no repositório `/mnt/SSD-Secundario/Nextcloud/5-GameProjects/5-keepie-uppie` (base: `main` em `9e52b3d`, `W5.1 · 0.14.1-mvp1`).

## Divisão de papéis (agentes pré-definidos na plataforma)
- **`orchestrator` (você):** planeja lotes, delega, revisa diffs/resumos e garante entrega final. Não implemente código nem rode baterias de testes diretamente.
- **`explorer` / `verifier`:** leitura/mapeamento, execução de gates, empacotamento, git e **verificação visual (screenshots)**.
- **`coder`:** implementação de código, testes unitários e atualização do smoke E2E.
- **`debugger`:** reserva apenas para falhas difíceis ou regressões complexas.

## Onboarding mínimo (`explorer`)
Leia antes de planejar os lotes:
1. `AGENTS.md` e `docs/plano-evolucao-v3.md` (seção da `W6`)
2. `src/game/tuning.ts` (seções `obstacle.bird*`, `powerup.magnet*`)
3. `src/objects/obstacles/birds.ts`, `src/fx/audio.ts`
4. `src/objects/interactives/coin.ts`, `src/objects/interactives/types.ts`
5. `src/scenes/PlayScene.ts` (contato com `bird`, loop de atração do `Magnet`, início da run / `startChapter`)
6. `src/scenes/TitleScene.ts` (seletor `START: C1 · C2 · C3`)

## Regras obrigatórias
- Todo texto in-game é **100% em inglês**; docs e release notes em **português**.
- **NÃO edite `docs/gdd-keepie-uppie.md`** (permanece congelado até aprovação final).
- **NÃO toque** no branch remoto `experiment/controle-linha` (`4cbe7bc`).
- Entidades em `src/objects/` **não** conhecem áudio/score/HUD (retornam contatos; a cena dispara SFX/score).
- Números de gameplay centralizados em `src/game/tuning.ts`; lógica pura em `src/core/` com testes em `tests/`.
- **Sem tag nem GitHub Release** — apenas commit e `git push origin main` ao final com todos os gates verdes.

## Escopo fechado: Onda 6 (`W6` · `0.15.0-dev` → label `W6 · 0.15.0-mvp1 · <sha>`)

### B6.1 — Feedback completo ao atingir pássaros (áudio + animação + penas)
- **`src/fx/audio.ts`:**
  - Adicionar novo `SfxId`: `'birdHit'`.
  - Sintetizar em WebAudio um som curto (`< 220 ms`), simpático/cômico (sem parecer dano/morte — pilar "perturbar, nunca matar"): **pio/gorjeio assustado** (oscilador rápido com pitch descendente→ascendente ou dois chirps curtos) + leve burst de ruído filtrado simulando batida de penas.
- **`src/scenes/PlayScene.ts`:**
  - Ao resolver contato com obstáculo `kind === 'bird'`, tocar `this.audio.play('birdHit', ...)` (em vez de um som genérico/silencioso), mantendo o desvio leve da bola (`birdDeflect`) intacto.
- **`src/objects/obstacles/birds.ts`:**
  - Quando um pássaro específico do bando é atingido (`react()`):
    - Ele entra em estado `hit` (não colide de novo) e faz uma **reação visual clara**: squash rápido + **cambalhota/giro assustado** (`~360°` ou inclinação acentuada) + **desvio de trajetória** (sobe/afasta-se em arco curto para fora da formação com batida acelerada das asas) até sair da tela ou encerrar o efeito.
    - **Burst de penas `Golden Hour Pelada`:** soltar **4–6 penas estilizadas** (formas ovais/folha curtas em tons quentes `#C4654A` / `#FF9A4D` / `#FFF4E0` com contorno sutil `#13233A`) no ponto de impacto que giram, flutuam com queda suave e dão fade-out em `~450–550 ms` (limpas corretamente em `destroy()`).
  - Funcionar tanto com o sprite `sparrow.png` quanto no fallback procedural.

### B6.2 — Ímã (`MAGNET`) realmente forte e confiável (com latch/fisgada)
- **Problema atual:** em chutes rápidos (`1800–3000+ u/s`), a bola cruza `magnetRadius = 144` antes de a moeda (`magnetPullSpeed = 620`) alcançá-la, e a moeda é abandonada para trás.
- **`src/game/tuning.ts` (`TUNING.powerup`):**
  - Aumentar `magnetRadius: 210` `[TESTE]` (antes `144`).
  - Aumentar `magnetPullSpeed: 1400` `[TESTE]` (antes `620`).
  - Aumentar `magnetCaptureRadius: 72` `[TESTE]` (antes `52`).
  - Adicionar `magnetSpeedMultiplier: 1.2` `[TESTE]` (piso dinâmico acima da velocidade atual da bola).
- **Lógica pura + implementação (`src/core/` + `src/objects/interactives/coin.ts` + `src/scenes/PlayScene.ts`):**
  - Criar helper puro (ex. em `src/core/magnet.ts` ou similar, com testes unitários) que calcula a velocidade efetiva de atração: `Math.max(magnetPullSpeed, ballSpeed * magnetSpeedMultiplier)`.
  - Implementar **latch (fisgada)** na moeda: quando o `Magnet` está ativo e uma moeda entra em `magnetRadius`, ela fica marcada como **fisgada/latched**; enquanto o `Magnet` continuar ativo, moedas fisgadas continuam perseguindo a bola na velocidade efetiva (mesmo que a bola dispare além de `magnetRadius`) até entrar em `magnetCaptureRadius` e ser coletada! Se o `Magnet` expirar antes da coleta, o latch limpa normalmente.
  - Atualizar a aura visual do `Magnet` na bola para comunicar claramente o novo raio de atração (sutil, sem poluir o centro).

### B6.3 — Remover seleção de cenário inicial (sempre iniciar do início)
- **`src/scenes/TitleScene.ts`:**
  - Remover a UI do seletor `START: C1 · C2 · C3` (não exibir nem permitir escolher capítulo inicial).
  - Garantir layout limpo e equilibrado no título (`RANK`, `DAILY`, `TAP TO PLAY`, `SHOP`, build label) tanto em `390×844` quanto em `1280×720`.
- **`src/scenes/PlayScene.ts`:**
  - Toda run (normal ou diária) inicia sempre em **`C1 STREET` (`0 m`)**, ignorando `save.startChapter`.
- **`src/platform/storage.ts`:**
  - Preservar compatibilidade total com saves antigos que contenham `startChapter` (não quebrar `sanitizeSave` nem perder moedas/bolas/missões/recordes).

### B6.4 — Fora do escopo da W6 (NÃO mexer nesta onda)
- NÃO alterar ainda o espaçamento dos capítulos (`C1–C6`), NÃO implementar Pit-Stop Shop, NÃO adicionar novos consumíveis (isso é `W7`).
- NÃO adicionar novos PNGs nem mexer no pickup `Shield` ainda.
- NÃO editar `docs/gdd-keepie-uppie.md`.

### B6.5 — Versão, testes, verificação visual, release note e push
- Atualizar `package.json` e `package-lock.json` para `0.15.0-dev` e `src/game/build-info.ts` para `BUILD_PHASE = 'W6'`, `BUILD_VERSION = '0.15.0-mvp1'`.
- Adicionar/atualizar testes unitários em `tests/`:
  - Velocidade dinâmica e regra de latch do `Magnet`.
  - Novo `SfxId` `'birdHit'` no `audio.ts`.
  - Início sempre em `C1` (`0 m`) mesmo quando save antigo traz `startChapter: 2` ou `3`.
- Atualizar `scripts/smoke.mjs` se algum seletor do `TitleScene` (ex.: `START:`) tiver sido removido.
- Rodar todos os gates (via `verifier`):
  - `npm run typecheck`
  - `npm test`
  - `npm run build`
  - `npm run package` (conferir ZIP leve, caminhos relativos, zero `store/`)
  - `npm run test:e2e`
- **Verificação visual (via `verifier`, `DebugOverlay` parado)** em **`390×844`** e **`1280×720`**:
  - `TitleScene` limpo (sem seletor `START: C1 · C2 · C3`, `RANK` + `DAILY` + `TAP TO PLAY` + `SHOP` alinhados).
  - Momento de impacto no pássaro (`sparrow` em cambalhota/susto + penas `Golden Hour` visíveis).
  - `Magnet` ativo com aura ampliada puxando moedas.
- Criar nota de release em `docs/release/w6-passaros-ima-e-inicio-unico.md`.
- Fazer `git add` (incluindo `docs/plano-evolucao-v3.md`, `docs/prompts/onda-6-openchamber.md` e `docs/release/w6-passaros-ima-e-inicio-unico.md`), `git commit` (`feat(w6): feedback de passaros, ima com latch e inicio unico`) e **`git push origin main`**.

## Relatório final
Entregue um resumo curto em português com:
- Resultado de todos os gates + tamanho/SHA-256 do ZIP
- Confirmação visual (mobile + desktop) do Title sem Start Checkpoint, reação/penas dos pássaros e aura do Magnet
- SHA do commit publicado em `main`
```
