# F9 — Controle por linha (experimento 0.13.0-exp)

| | |
|---|---|
| **Build** | `0.13.0-exp` · F9 |
| **Data** | 09/12/2026 |
| **Base** | `0.12.0-mvp1` (código `23993e1`; docs `4deca9b`) |
| **Código** | `1195779` — `feat(0.13.0-exp): controle por linha (experimento F9)` |
| **Status** | Implementado e publicado; **aguardando teste no celular** |
| **Modo toque** | Intacto e disponível como fallback (`?control=tap` ou toggle) |
| **Docs** | `docs/plano-controle-linha.md` · GDD §3.13/§7.5 · `docs/handoff-v3.1.md` |

## O que é

O experimento troca o gesto de chute por uma **superfície desenhada**: o jogador arrasta o dedo (ou o mouse) e cria uma linha; a bola, ao cair contra ela, é chutada. A linha é uma só, vive em coordenadas de tela, e some no primeiro acerto. O build experimental abre nesse modo; o modo toque continua no jogo e pode ser escolhido no título ou na pausa.

Isto **não é uma decisão final de design**. É um protótipo jogável para responder se a linha reduz a frustração de acertar a bola em queda sem tirar o risco, a leitura e o ritmo de embaixadinha. A decisão continua com o usuário depois do teste no celular.

## Decisões do usuário (09/12/2026)

| # | Decisão |
|---|---|
| 1 | **Espelho + força pela altura.** A direção de saída é a reflexão da velocidade de entrada em torno da linha; a força principal vem da altura da tela no impacto. |
| 2 | **A linha some no primeiro acerto.** Um gesto por chute; evita loop de quique automático. |
| 3 | **Linha fixa na tela.** A linha acompanha a câmera como uma superfície de input, não o mundo. |
| 4 | **Força = altura + velocidade de entrada.** A altura é a curva principal; a magnitude da entrada dá um bônus pequeno. |
| 5 | **Sem Perfect no modo linha.** Sem bônus de +60, sem rótulo `PERFECT`, sem hit-stop. |
| 6 | **Todo acerto é limpo.** O streak sobe a cada acerto válido; não existe whiff de toque. |
| 7 | **Aimed Shot mantém o toque na bola** em dois estágios, como exceção de powerup. |
| 8 | **Linha default + protótipo primeiro.** O build experimental abre em linha; toggle para toque; F9 entrega o protótipo e F10 calibra depois do teste. |

## O que entrou

### Linha e input

- Arrasto com um ponteiro: `pointerdown` apaga a linha anterior e ancora a nova; `pointermove` atualiza o endpoint; `pointerup` mantém a linha armada.
- Comprimento mínimo **20 u**, máximo **220 u**, espessura **10 u** (`TUNING.line`, todos `[TESTE]`).
- Ativa a partir do comprimento mínimo, inclusive durante o arrasto; nova linha substitui a anterior; toques no pause, consumíveis e HUD não desenham.
- Consome no acerto; limpa na morte, retry, troca de modo, pausa e ao abrir o Aimed.
- Colisão **swept** (círculo × cápsula) entre a posição visual anterior e a atual, usando a bola visual e o raio com o zoom de conteúdo; sem tunneling a 1200 u/s.
- A linha só interage com a **bola em queda** (`vy >= -apexTolerance`); bola subindo atravessa.
- Profundidade: atrás da bola e do `contentFront`, acima do conteúdo de fundo; abaixo do HUD e do overlay de pausa.
- Visual sem assets: contorno escuro, núcleo que esquenta conforme o centro desce, diamante central, anel quando o comprimento satura, pulso ao ficar ativa e burst no acerto.

### Chute

- **Direção:** espelho da velocidade de entrada em torno da linha, com normal escolhida para o lado da bola; saída presa a um cone mínimo de **20° acima da horizontal**. Linha quase vertical vira chute reto para cima.
- **Força:** curva `500 → 2200 u/s` até 80% da tela (`powerCurve 0.7`), mais **+400 u/s** no fundo (`deepPowerCurve 1.3`); bônus de entrada até **+12%** com referência de 1200 u/s; teto de **3000 u/s**.
- **Chutão:** substitui a curva e usa **3025 u/s**, mantendo o ângulo da linha; consome só no acerto aplicado.
- **Estamina:** todo acerto aplicado gasta como um chute normal. Em exaustão, o chute é bloqueado, a linha **não é consumida** e o jogador vê `EXHAUSTED`.
- **Streak:** todo acerto aplicado é limpo; o multiplicador entra na base (o Chutão ignora o multiplicador, como no toque).

### Sem Perfect e centro/medalha

- `perfect` é sempre `false`: sem bônus, sem `PERFECT`, sem hit-stop.
- O **centro da linha** (impacto a até 22% da metade do comprimento) incrementa `chapterStats.perfects` **apenas para o cálculo da medalha** — é uma métrica de precisão, não o Perfect Touch. Sem feedback de Perfect.
- Default do protótipo `[CONFIRMAR]`: se o ouro deve ficar só no modo toque, remover esse incremento é trivial.

### Sistemas filtrados no modo linha

- **Sweet Spot:** não spawna no modo linha (o peso vira zero e os demais são renormalizados). Se estava ativo ao trocar para linha no meio da run, é limpo. O modo toque continua com ele.
- **Streak Saver:** filtrado do loadout da run no modo linha e não é consumido; o save/loja continuam com ele. Se o jogador troca para linha no meio da run, o item sai da barra sem devolver carga.
- **Aimed Shot:** continua por **toque na bola** (em queda), com o fluxo de dois estágios/3 s/FIRE da 0.12.0; ao abrir, a linha ativa é limpa. Não passa pela curva nem pelo Perfect da linha; mantém 1200–3300.
- **Magnet, Shield, Pena, febre, moedas, capítulos e gols:** inalterados.

### Modo, save e rótulo

- `SaveV1.controlScheme` aditivo (`'tap' | 'line'`); saves antigos ganham o default do build sem perder progresso.
- Prioridade: **URL > save > default**. `?control=line|tap` vale só na sessão e não altera o save lido; `?control=lixo` é ignorado.
- Toggle no **título** (botão `CONTROLE: LINHA · EXPERIMENTO` / `CONTROLE: TOQUE`) e na **pausa**; a escolha é persistida e a próxima run lê o save.
- Rótulo de build: `F9 · 0.13.0-exp · <sha> · LINHA` (ou `TOQUE`), no rodapé do título/Play e no topo do título.
- Debug (`?debug=1`): `controlScheme`, `lineActive`, `lineLength`, `lineAngle` e `linePower`.
- O modo toque não foi refatorado: o caminho `tap` continua o da 0.12.0; a linha é aditiva.

## Números e gates

- **293 testes em 20 arquivos** (`npm test`), typecheck limpo.
- **Build de produção ok** (aviso de chunk > 500 kB é pré-existente e aceito).
- **Smoke E2E 18/18** em 390×844: 14 passos do fluxo toque + 4 do fluxo linha, zero erro de console. O fluxo linha desenha ~200 u abaixo da bola, verifica `started`, `vy < 0`, linha consumida e console limpo.
- **Verificação visual** em 390×844 com a linha desenhada: a linha fica atrás da bola, o contraste lê no claro e a bola/obstáculos continuam legíveis.
- **Pacote local:** `release/keepie-uppie-v0.13.0-exp.zip` — 3 arquivos, 1.357,5 KiB descompactado, 377,4 KiB zipado (386.410 bytes), maior path 25, SHA-256 `efd3444892833fdb8fdcae284f7c3f5ecd7b6568e5b2dc57f194c060a566408e`. `release/` é gitignored; o SHA muda se o pacote for regerado (timestamps do build).
- **CI/Pages:** `deploy.yml` roda typecheck + test + build + smoke e publica `dist/` no Pages. **Verde no commit de código `1195779`**; um commit de docs posterior reexecuta o workflow e muda o SHA do rótulo sem mudar o jogo.

## Como testar no celular

1. Abra https://rigato.github.io/keepie-uppie/ e confira o rodapé: `F9 · 0.13.0-exp · <sha> · LINHA`.
   - Se aparecer versão antiga, recarregue forçado (o Pages tem cache de CDN).
   - Para forçar o modo toque sem mexer no save: `?control=tap`. Para voltar: `?control=line`.
2. No **título**, o botão `CONTROLE: LINHA · EXPERIMENTO` troca para `CONTROLE: TOQUE` (e vice-versa). A escolha fica salva.
3. Toque em **DRAW A LINE TO PLAY** para começar. No jogo, arraste o dedo para desenhar a linha **embaixo da bola**; solte e espere a bola cair contra ela.
4. Observe:
   - o desenho da linha é legível no claro e no escuro? O dedo cobre a bola?
   - a linha de ~200 u é confortável? O limite de 220 u é curto/longo demais?
   - a bola chuta para o lado oposto ao esperado? O cone mínimo de 20° atrapalha?
   - a força por altura é previsível? O fundo da tela continua sendo o grande golpe?
   - desenhar de novo a cada chute é ritmo ou trabalho? O consumo no primeiro acerto resolve o quique automático?
   - **Aimed Shot:** o toque na bola ainda abre a mira? A linha some ao abrir? O FIRE/timer continuam justos?
   - **Capítulos/medalha:** o `PERFECT` do HUD mudou de sentido? O ouro por centro parece justo?
   - **Sweet Spot e Streak Saver:** sumiram do modo linha? A loja/save continuam claros?
   - a **pausa** troca de modo no meio da run? A linha limpa como esperado?
   - **modo toque:** continua exatamente como na 0.12.0? (14 passos do smoke + teste manual)
5. Para comparar rapidamente, use `?control=tap` e `?control=line` na mesma sessão; o save não é alterado pelo parâmetro.

## Rollback

- **Rápido, por sessão:** `?control=tap` força o modo toque; o toggle no título/pausa também volta.
- **Preferência salva:** o toggle grava `controlScheme` no save; voltar para `TOQUE` uma vez mantém a escolha nas próximas runs.
- **Rollback completo (se o experimento for rejeitado):** trocar `DEFAULT_CONTROL_SCHEME` para `'tap'` em `src/core/control-scheme.ts` e fazer a resolução ignorar `line` salvo (ou reverter o commit). O código da linha pode ficar dormente atrás da flag; o modo toque e o save/progresso não são perdidos.
- **Sem tag e sem GitHub Release** nesta fase. Nenhum portal foi publicado.

## Limites e aberto

- O protótipo não tem onboarding além do hint `DRAW A LINE UNDER THE BALL`; a cópia e a arte final da linha ficam `[A DEFINIR]`.
- Números da linha (comprimento 220, espessura 10, cone 20°, bônus de entrada 12%, centro 22%, curva 500→2200 +400) são `[TESTE]`.
- O ouro por centro é default do protótipo, não decisão final `[CONFIRMAR]`.
- Sweet Spot fora e Streak Saver filtrado são defaults `[CONFIRMAR]`; o desenho alternativo (ex.: linha extra) é F10+.
- Limpar a linha ao abrir o Aimed é default `[CONFIRMAR]`.
- Se a linha for aprovada, decidir se substitui o toque ou vira opção permanente — e atualizar o pilar 1 do GDD (“o dedo é o pé”) só com decisão do usuário `[A DEFINIR]`.
- O modo toque segue como jogo aprovado/fallback; a rodada de ajustes da 0.12.0 está pausada por este experimento.
