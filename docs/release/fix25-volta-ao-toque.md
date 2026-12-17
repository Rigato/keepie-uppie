# fix25 — Volta ao toque (rollback do experimento F9; build 0.12.0-mvp1)

| | |
|---|---|
| **Build** | `0.12.0-mvp1` · F8 (toque restaurado) |
| **Data** | 17/12/2026 |
| **Código restaurado** | `23993e1` (F8) · árvore de docs `4deca9b` (0.12.0) |
| **Reverts na `main`** | `61ad6e0`, `164f717`, `318e47a`, `21f60e2` (4 commits da F9 revertidos em ordem reversa) |
| **Label** | `F8 · 0.12.0-mvp1 · <sha>` (sem `LINHA`/`TOQUE`) |
| **Status** | Toque vigente; experimento de linha **rejeitado no teste e arquivado**. **Aguardando teste/ajustes da 0.12.0 no celular.** |
| **Experimento arquivado** | Branch `experiment/controle-linha` em `4cbe7bc` (remoto); docs em `docs/old/`; notas `docs/release/f9-controle-linha.md` e `docs/release/fix24-linha-espessura-e-comprimento.md` |
| **Docs** | `docs/handoff-v3.2.md` · GDD v1.14 · `docs/old/plano-controle-linha.md` |

## Veredito do usuário (17/12/2026)

> "acho melhor voltarmos atrás no toque mesmo. A linha até tem suas vantagens mas é mais contra intuitiva. Depois podemos pensar em outras mecânicas que complementem o toque."

- O **toque** volta a ser o único controle da `main` e do Pages. O experimento de linha não é o controle vigente; fica arquivado e recuperável no branch `experiment/controle-linha`.
- Achados registrados do teste: a linha tem **vantagens** (ex.: preparar uma superfície para bolas rápidas/laterais), mas é **mais contra-intuitiva** que o toque. Próximas ideias devem **complementar o toque**, não substituí-lo. `[A DEFINIR]` quais mecânicas serão exploradas.
- Nenhuma decisão de design do toque aprovado foi alterada; o GDD v1.14 mantém o design da 0.12.0 e registra a F9 apenas no histórico.

## O que foi revertido

Os 4 commits da F9 na `main` foram revertidos em ordem reversa; a árvore de código, testes, scripts, `package.json`, `package-lock.json` e docs correntes voltou a ser **idêntica à 0.12.0 (`4deca9b`)**:

| Commit revertido | Conteúdo |
|---|---|
| `4cbe7bc` | docs do fix24 (nota, GDD v1.13, plano, handoff v3.1, readme) |
| `8685b72` | tuning fix24 da linha (3,5 u / 121 u) |
| `c669c59` | docs da F9 (nota, GDD v1.12, handoff v3.1, readme) |
| `1195779` | feat do controle por linha (código, testes, tuning, smoke, save/URL/toggle, pacote `-exp`) |

Saíram da build atual: `controlScheme`, `?control=line|tap`, toggle no título/pausa, sufixo `LINHA`/`TOQUE` no label, `TUNING.line`, `LineInput`/`LineKick`/`ControlScheme`, os 3 arquivos de teste novos e o fluxo linha do smoke. Voltaram: `F8 · 0.12.0-mvp1`, capítulos/temas/elementos/Aimed 3300/Chutão 3025 da 0.12.0, **237 testes em 17 arquivos**, smoke de **14 passos** (só toque), `package.json` `0.12.0-dev` → ZIP `0.12.0-mvp1`, save sem `controlScheme` (campos extras de saves antigos são ignorados pelo sanitize; progresso preservado).

## Onde o experimento está arquivado

- **Branch remoto:** `experiment/controle-linha` em `4cbe7bc` (`0.13.1-exp`, F9 + fix24), intacto; **não** é publicado no Pages.
- **Documentos na árvore atual (`main`):**
  - `docs/release/f9-controle-linha.md` — nota histórica da 0.13.0-exp;
  - `docs/release/fix24-linha-espessura-e-comprimento.md` — nota histórica da 0.13.1-exp;
  - `docs/old/plano-controle-linha.md` — plano/fonte do experimento;
  - `docs/old/handoff-v3.1.md` — handoff do estado 0.13.1-exp;
  - `docs/old/gdd-keepie-uppie-v1.13-linha.md` — GDD v1.13 da F9;
  - `docs/old/readme-keepie-uppie-v0.13.1-exp.md` — readme executivo da versão F9;
  - `docs/old/handoff-v3.0.md` — handoff histórico da 0.12.0.
- **Histórico no git:** commits `1195779`, `c669c59`, `8685b72`, `4cbe7bc` continuam no branch do experimento e nos reverts da `main`.

## Gates

- `npm run typecheck`: limpo.
- `npm test`: **237 testes em 17 arquivos**, todos verdes.
- `npm run build`: ok (73 módulos; JS 1.371,79 kB / gzip 381,52 kB; aviso de chunk > 500 kB pré-existente).
- Smoke E2E: **14/14** em 390×844, fluxo único de toque, URL `?debug=1&resetSave=1` (sem `?control`), zero erro de console.
- Verificação visual 390×844: título com `TAP TO PLAY` e sem toggle de controle; Play com `TAP THE BALL`; label `F8 · 0.12.0-mvp1 · dev` no build local; sem `controlScheme`/`lineInput`/toggle na cena.
- **Pacote local:** `release/keepie-uppie-v0.12.0-mvp1.zip` — 3 arquivos (`index.html`, CSS, JS), 1.342,9 KiB descompactado (1.375.148 B), 372,6 KiB zipado (381.558 B), maior path 25, SHA-256 `051ddcfef8a748ae2496437b38cee160bed6e6e389232b097ba2089e2d365fb7`, manifest `version: 0.12.0-mvp1`, `build: mvp1`. `release/` é gitignored; o SHA muda se o pacote for regerado (timestamps do build).
- **CI/Pages:** `.github/workflows/deploy.yml` verde no commit de reverts `21f60e2`; o commit de docs reexecuta o mesmo workflow. Pages em GitHub Actions (`build_type: workflow`).
- `git diff 4deca9b -- src tests scripts package.json package-lock.json` vazio antes do commit de docs: a árvore de código é exatamente a 0.12.0.

## Como testar no celular

1. Abra https://rigato.github.io/keepie-uppie/ e confira o rodapé: `F8 · 0.12.0-mvp1 · <sha>` — **sem** `LINHA`/`TOQUE`. Se o celular mostrar a 0.13.1, recarregue forçado (cache de CDN do Pages).
2. O título deve dizer `TAP TO PLAY`, sem botão `CONTROLE: ...`/`TAP TO SWITCH`.
3. Ao entrar na run, o hint é `TAP THE BALL`; toque na bola em queda para chutar (ângulo pelo lado do toque, força pela queda).
4. Não existe `?control=` nem toggle no título/pausa/oficial: a build é **só toque**.
5. Confira o que estava em teste na 0.12.0: transição RUA → TELHADOS (190–310 m) e seguintes, densidade 80→35 m + piso, elementos N1–N13, Aimed em dois estágios (3 s/FIRE/teto 3300), ímã com captura, barra de streak, capítulos/metas/medalhas, Chutão 3025.
6. A rodada consolidada de ajustes da 0.12.0 (manter/ajustar/eliminar) volta a ser o foco; o experimento de linha ficou fora da build.

## Rollback / recuperação

- **Estado atual é o rollback.** Para reverter apenas os reverts e trazer a F9 de volta, o experimento está no branch `experiment/controle-linha` (`4cbe7bc`) e nos commits `1195779`/`c669c59`/`8685b72`/`4cbe7bc` — recuperável por merge/cherry-pick. **Não fazer isso na `main` sem nova decisão do usuário.**
- Para restaurar o build 0.12.0 exato, a árvore de código é `23993e1` / `4deca9b`.
- Sem tag e sem GitHub Release; o branch do experimento não é publicado no Pages.
- Saves de quem testou a 0.13.x continuam válidos: o sanitize da 0.12.0 ignora `controlScheme` e preserva best, moedas, inventário, loadout e capítulos.
