# GDD — KEEPIE-UPIE (título de trabalho; BR: "Embaixadinha")

| | |
|---|---|
| **Versão** | 1.13 — consolidado em 18/11/2026 · atualizado em 09/12/2026 (experimento F9 de controle por linha na 0.13.1-exp; fix24 na espessura/comprimento; aguardando teste no celular) |
| **Fontes** | `ideia-semente.md` (rounds 1–6) · `referencias-comparativas.md` · `propostas-gameplay.md` (curadas) |
| **Status** | GDD do MVP1 com os ciclos 0.3–0.11.1. O zoom de conteúdo da 0.11.1 foi aprovado no teste no celular em 28/11/2026. O playtest formal foi respondido em 29/11/2026: o core foi aprovado; a progressão foi decidida (B — capítulos dentro da run) e a 0.12.0 implementou capítulos, identidades visuais, densidade e os elementos aprovados. A 0.13.1-exp (F9 + fix24) adiciona um **experimento de controle por linha**, default do build experimental e reversível; o modo toque continua a regra consolidada até decisão do usuário. **Aguardando teste no celular.** Seções não validadas na conversa estão marcadas `[A Definir]` — sem invenção. |
| **Regra central** | Todo número citado como "valor de TESTE" é ponto de partida de calibração, não decisão. |

---

## 1. Visão Geral

**Elevator pitch:** Embaixadinha infinita e vertical — a bola cai, você toca pra lançá-la pro alto, e a altitude em metros é o placar. Obstáculos desviam a bola, nunca a matam: o show é a recuperação.

**Gênero:** arcade de skill/timing · endless vertical scroller · one-input.

**Plataformas-alvo:** mobile-first (touch) e PC (mouse), paridade total de ponteiro único. **Sem preview de mira em nenhuma plataforma** (commit cego — round 2).

**Público:** jogadores casais de skill em sessões curtas; score-chasing leve; a promessa é "3 segundos pra aprender, pra sempre pra dominar" (padrão do gênero keepy-uppy).

**Engine/Stack-alvo:** `[A Definir — decisão do usuário/orquestrador]`. Critérios: 2D com física simples (círculo + parábola + quiques refletidos), deploy fácil web/mobile/desktop, input de ponteiro único nativo.

**Pilares de design** (testáveis contra qualquer decisão futura):
1. **O dedo é o pé.** Todo chute nasce do toque direto na bola; a posição do toque no corpo da bola define o ângulo (oposto, como chutar uma bola de verdade). *Teste:* qualquer mecânica que peça mira/aim-UI no jogo base é rejeitada — mira existe só como powerup raro. *Em teste na 0.13.1-exp: o modo linha (§3.13) troca o toque direto por uma superfície desenhada; é experimento e não substitui este pilar até decisão do usuário.*
2. **Ritmo de embaixadinha.** Só se chuta bola em queda; o toque no ápice rende uma embaixadinha curta (~0.8s de arco) e a queda cheia chega a ~4.0s — a altura é a recompensa por esperar a bola descer, e o fundo da tela é o grande golpe da run. De 80% da tela para baixo o ganho por trecho cresce: cada unidade caída vale mais que a anterior. *Teste:* qualquer pausa no tempo real precisa ser item-powerup consciente e raro (Aimed Shot é a única).
3. **Perturbar, nunca matar.** Obstáculos desviam, quicam ou estilhaçam — nenhum mata no contato. A única morte é a queda. *Teste:* cada obstáculo novo responde "isso cria recuperação ou encerra o show?". Encerrar = rejeitado.
4. **Legibilidade radical.** Todo evento tem tempo de leitura — animação/feedback antes de o jogo exigir ação de volta (round 4, do usuário). *Teste:* o jogador nunca pergunta "o que acabou de acontecer?".

---

## 2. Core Loop

**Segundo-a-segundo:** a bola sobe, desce; você espera a queda e toca nela → chute (ângulo pelo ponto de toque, força pela distância caída desde o ápice). Atravessa argolas, cata moedas, desvia ou rompe obstáculos, quica nas paredes. Errou o toque (whiff)? Nada acontece — só o tempo passa.

**Minuto-a-minuto:** densidade e mix de obstáculos crescem com a altitude; rotas ousadas (argolas altas, molas, moedas perto do perigo) pagam mais; o streak de toques limpos sobe com rótulos até a febre; pickups mudam o momento (mira carregada, íma ativo).

**Sessão-a-sessão:** best altitude local é a meta; a skill afina (janela do perfect, timing da queda); moedas acumulam (sem loja no MVP1 — coleta pura). Morte = queda; morte justa = retry imediato.

---

## 3. Mecânicas e Sistemas

### 3.1 Controle base (A — default definitivo)
- Toque/click **na bola em queda** = chute (rounds 2 e 5).
- **Ângulo:** distância do ponto de toque ao centro da bola define o ângulo lateral, sempre **oposto** (toca na esquerda → sobe pra direita), como uma bola de verdade. Centro = chute reto.
- Sem avatar; sem UI de mira; sem preview (PC incluído).
- **Força:** a bola acelera ao cair e o chute devolve essa queda em altura. Quanto mais a bola desce desde o ápice, mais forte o chute; tocar no ápice é uma embaixadinha curta. A distância caída continua contando mesmo depois do teto de velocidade de queda do estágio (`maxFallSpeed`, que sobe com a altitude — ver 3.3), então esperar mais baixo continua pagando. Da metade da tela para baixo o chute entra na faixa forte; de 80% da tela para baixo há um segundo estágio em que o ganho por trecho **cresce** (o fundo não "normaliza"), e o fundo útil vira o grande golpe da run. `[curva: teste]`
- **Faixa (banda):** arcos de ~0.8s no toque de ápice a ~4.0s na queda cheia (round 4; número = teste). O piso curto é intencional: é o custo de tocar cedo, não uma espiral de morte — o jogador recebe outro toque durante a queda.

### 3.2 Whiff
Toque que erra a bola **não faz nada**: sem chute, sem penalidade, a bola segue caindo. Custo = tempo perdido + pânico (round 3).

### 3.3 Run, câmera, espaço (round 6)
- **Início:** a bola cai do topo-centro; o primeiro toque inicia o placar.
- **Câmera:** catraca — sobe com a bola, **nunca desce**. O pico do chute chega perto do topo da tela (a câmera acompanha a subida); a altura visível é parte da recompensa da queda, não só o contador. `[posição do ápice: teste]`
- **Linha de morte:** o fundo da tela; sobe com o progresso. Bola cruza o fundo = fim da run (rounds 1–2).
- **Ritmo progressivo:** a cada 500 m de altitude de pico, o teto de queda sobe 75 u/s, de 900 até 1200 u/s; no limite a janela de toque fica em ~0,125 s. O aviso `FASTER FALLS` marca cada degrau e o ritmo reseta a cada run. A regra de chute não muda — o mesmo toque rende a mesma força; o que encolhe é o tempo de decisão. `[degraus: teste]`
- **Paredes laterais:** a bola **quica** nas bordas da tela; sem wrap-around. O quique devolve 80% da velocidade lateral (`wallRestitution`): quiques encadeados perdem energia em vez de virar pinball, e a bola continua recuperável com um toque. `[damping: teste]`
- **Leitura de força (0.11.1):** chutes acima de **50%** da força encolhem só o **conteúdo de gameplay** — bola, obstáculos, moedas/interativos, gols, rastro e auras — de forma contínua e proporcional, até **12%** (escala 0,88), **ancorado no centro da tela**: os objetos se aproximam do centro de forma radial e simétrica, como um zoom real, sem deslizar de lado junto com a bola. A bola também se desloca alguns pixels na direção do centro durante a abertura (até 12% da distância ao centro, como qualquer objeto do quadro) e volta no fechamento. O campo, as paredes, o grid, o fundo, a linha de morte e o HUD **nunca mudam** — a câmera fica em zoom 1, sem barras laterais. A abertura é rápida (~0,4 s) e o recuo fica aberto durante toda a subida; o fechamento começa **no ápice**, quando `vy` cruza para `>= 0` e a bola começa a cair, e volta a 1 em ~0,6–0,9 s. Não existe pulso nem reset a cada chute — um chute novo reabre a partir do estado atual, e `closing` não reabre sem chute. Vale para chute normal, Chutão e Aimed; é só leitura de impacto e não altera física, mira, colisão nem a catraca. `[APROVADO 28/11/2026 — usuário: "resolvido"]`
- **Perfect Touch (C1):** janela central da bola — acertar = "PERFECT", **bônus pequeno de velocidade somado ao chute** + celebração curta. O perfect não substitui o timing: no ápice, o chute continua curto. `[janela e bônus: teste]`

### 3.4 Placar
Altitude em **metros** (contador de altura) + moedas coletadas. Best pessoal **local** no dispositivo (rounds 3–4). Runs salvas pela Safety Net contam como normais (regra decidida nos rounds 3–4; a rede entrou na 0.3.0).

### 3.5 Obstáculos do MVP1 (perturbam, não matam)
| Tipo | Efeito | Feedback exigido |
|---|---|---|
| **Birds / Flock** | atravessam horizontalmente; tocam a bola = desvio leve; bando ocasional = set-piece de ~3–4s | visual de "passa e desvia", nunca de dano |
| **Barreira de jogadores** | a bola bate nos jogadores e **quica para cima e para um dos lados** (o lado do impacto); não drena | 4 jogadores estilizados ombro a ombro, braços à frente, flinch no contato (0.8.0) |
| **Breakable** | bola veloz **estilhaça** e passa; bola lenta é desviada | estilhaço catártico (assinatura de feedback — lição Smash Hit) |
| **Bumper** | almofada circular que reflete a bola na direção radial; tocar no topo devolve para cima, tocar na lateral desvia | anel radial + squash, som grave curto; nunca estilhaça nem drena |
| **Ramp** | barra diagonal (~35°) que reflete a bola para o lado, como uma barra rígida girada | flash de impacto rígido + risco claro ao longo da rampa; som pelo lado do impacto |

**Spawn/composição do mundo:** procedural, densidade crescente com altitude (lição Doodle Jump: dificuldade por MISTURA). **Ciclo 0.5:** o **Hard** (barra horizontal rígida) foi removido — perdeu função com Bumper, Ramp e Goal. Os pesos restantes foram renormalizados e o mix virou **curvas contínuas** com âncoras em 0/300/600/1200 m, ordem `[barrier, breakable, bird, bumper, ramp]`: 0 m `[67,33,0,0,0]` · 300 m `[42,33,25,0,0]` · 600 m `[25,28,24,14,9]` · 1200 m `[17,23,25,19,16]`. O passo entre obstáculos cai de **200 m para 110 m** com smoothstep até 1500 m (200 / 176,7 / 133,3 / 110 m em 0/500/1000/2000 m), sem degrau de faixa. `[TESTE]`

**Sobreposição de spawn (0.5.0):** obstáculos, interativos e gols não nascem mais em cima uns dos outros. O resolvedor puro (`src/core/spawn-layout.ts`) permite o mesmo nível (mesmo y) quando há espaço lateral; se houver sobreposição, move lateralmente; sem espaço, recua para cima (mais longe da câmera); em último caso, pula o spawn. A trilha/padrão de moedas se move como grupo rígido, sem deformar o desenho. Folga padrão de 12 u. `[TESTE]`

### 3.6 Interativos (0.4.0; padrões na 0.5.0)
- **Rings (argolas):** **removidas em 29/11/2026** — com o Goal, perderam a função de "atravessar para ganhar"; o gol cobre o papel com mais leitura. O código pode ficar até a limpeza da 0.12.0, mas não spawna.
- **Springs (molas):** lançam a bola alto **sem consumir chute** — rota planejada, atalho ousado (não elevador: posicionamento ganha o valor).
- **Coins (moedas):** coleta por contato; posicionadas em rota ousada. **Sink desde a 0.3.0:** a loja de consumíveis (ver 3.11).
  - **Padrões (0.5.0):** o conjunto de moedas pode nascer em **trilha vertical, linha horizontal, quadrado (contorno 3×3), losango, estrela (5 pontas, 10 moedas) ou zigue-zague**. O conjunto é posicionado como grupo rígido, então o desenho nunca se deforma; os pesos são `[TESTE]` (trilha 34, horizontal 18, quadrado 16, zigue-zague 16, losango 9, estrela 7).
  - **Moeda especial (0.5.0):** maior, com estrela e halo próprios, vale **5** (10 na febre) e aparece **exatamente uma por conjunto** a partir de **400 m**. `[CONFIRMAR]` altitude mínima; o ímã também a atrai.
- **Pickups de powerup:** spawnam como itens de rota (pegar = decisão de desvio): Magnet, Aimed Shot, Shield e Sweet Spot.

### 3.7 Powerups (pickups na fase)
**Aimed Shot** (rounds 3–5):
- Pickup **arma o próximo toque na bola** — sem prazo (padrão aplicado no round 6; alternativa "expira em X s" fica como variante de tuning).
- **Fluxo em dois estágios (aprovado em 29/11/2026):** no próximo toque (bola em queda), o jogo **congela** e abre o modo de mira; **soltar o dedo não dispara**. O jogador arrasta para puxar o estilingue (o dedo puxa para trás; a bola sai no sentido **oposto** ao puxão; o comprimento vira força, com limites próprios) e solta para fixar a mira — soltar também não dispara. Um segundo toque no controle **FIRE** dispara. A janela de **3 s** começa quando o jogador **começa a arrastar**; antes disso o tempo fica parado. Se a janela expirar, dispara com a mira/força atuais; **se a força estiver muito baixa, aplica força média default** (a bola não pode só cair do timeout).
- UI da mira: banda do puxão até o dedo + flecha indicando o lançamento oposto; o tempo visível (legibilidade) e o botão FIRE.
- **Teto de força +10% (aprovado em 29/11/2026):** a faixa do Aimed passa de 1200–3000 para **1200–3300 u/s**. `[TESTE]`

**Magnet** (round 5; durações separadas na 0.5.0):
- O **pickup do mundo** puxa moedas próximas por **15 s** (valor de TESTE); re-pegar **reinicia** pra 15 s (não soma).
- O **consumível da barra** dura **45 s** (valor de TESTE, pedido do usuário em 25/11/2026); raio e puxão são os mesmos do pickup.
- Puxa **apenas moedas** (incluindo a especial); as argolas foram removidas. `[raio de puxão: teste]`
- **Coleta confiável (29/11/2026):** com a bola rápida, a moeda não pode ficar para trás. O alvo é a moeda entrar no raio e ser coletada (lead/captura), mantendo o visual de sucção. `[TESTE]`

**Shield** (0.4.0):
- Uma carga, janela de **12 s**: o próximo contato com obstáculo vira um quique amigável para cima, ignorando dreno/estilhaço/desvio. Bolha na bola; **não** salva de queda (isso é da Safety Net).
- `[CONFIRMAR]` uma carga em 12 s ou todos os contatos por 6 s; Shield + Safety Net podem coexistir na mesma run? A implementação atual permite (a rede é da morte, o escudo é de obstáculo).

**Sweet Spot** (0.4.0):
- **10 s**: janela do Perfect ×1,8 (0,22 → 0,396) e bônus de velocidade do Perfect ×1,5 (60 → 90). Um ponto central discreto aparece na bola; é alvo, nunca linha de trajetória.
- `[CONFIRMAR]` o ponto central é aceitável ou o powerup deve ser invisível (só o feedback do Perfect muda)? A implementação mostra o ponto só durante o buff.

#### 3.7.1 Goal — trave/gol (0.4.0)
Set piece a cada **400–600 m**, nunca antes de 100 m (primeiro em 200 m): moldura de gol com **vão 180×120** e postes de 14. Passar pelo vão = `GOAL!` + **15 moedas**.
- **Postes** são rígidos (refletem a bola); o **travessão é sensor visual** (não colide) para o jogador conseguir atravessar o vão. **Decidido pelo usuário (25/11/2026): sensor mantido**; a proposta original pedia os dois duros, mas um travessão rígido fecha a passagem num jogo vertical.
- `[CONFIRMAR]` recompensa: 15 moedas (recomendado na proposta: 15–25, ou febre curta). O goal nasce acima da câmera e é descartado ao sair por baixo.

### 3.8 Camadas de skill do MVP1
- **Perfect Touch:** ver 3.3.
- **Streak (combo de toques limpos):** chutes limpos consecutivos sobem multiplicador com **rótulos escalonados em EN** (padrão GOOD → SWEET → EXTREME do Icy Tower, nomes finais `[A Definir — tuning]`). No topo: **febre** — moedas valem dobrado por um tempo (padrão fever do Tiny Wings). Quebra em **whiff** (proposta base); se colisão com obstáculo também quebra = `[variante de tuning a testar]`.
- **Força do streak (0.6.0):** além do bônus de moedas/febre, cada chute limpo soma **+0,5% de velocidade de chute**, com teto de **+5%** (alcançado no ON FIRE, 10 chutes) `[TESTE]`. O bônus entra na curva normal, depois da queda e antes do +60 do Perfect; não se aplica ao Chutão nem ao Aimed Shot, que mantêm a calibração própria. É sutil de propósito: no NICE são +1,5%, no GREAT +3% e no ON FIRE +5% — o jogador sente o chute render um pouco mais, sem virar outro jogo. O multiplicador usa o streak **antes** do chute atual.

### 3.9 Feedback e legibilidade (pilar 4)
Nenhuma interação silenciosa: chute (som + squash proporcionais à força — fraco é leve, forte é pesado; acima de 50% da força a câmera abre o enquadramento até 12% e fecha no ápice, com o HUD fixo), desvio (traço + som), quique de corpo (flinch da barreira), estilhaço (partículas), powerup (anúncio + ícone de estado ativo), febre (mudança perceptível do estado). A bola rola com o movimento e recebe o giro do chute — só o padrão gira; brilho e sombra ficam fixos (0.4.1). O degrau de ritmo também se anuncia (`FASTER FALLS`), para a dificuldade não parecer bug. Consumíveis têm anúncio e efeito próprios (`SAVED!`, `CHUTÃO!`, `STREAK SAFE`, chips de Magnet/Shield/Sweet). O Goal anuncia `GOAL!` com flash e burst, e o objetivo é lido antes de o jogador chegar. Tempo de leitura em toda ativação. A estamina (0.6.0) avisa antes de punir: barra que drena, `EXHAUSTED` e tela cinza durante o bloqueio; nunca um toque que “não funciona” sem explicação.

### 3.10 Casos de borda
- Whiff com Aimed Shot armado → powerup **permanece armado**.
- Aimed Shot ativo + bola quica em parede/mola antes do chute → mira abre no próximo toque na bola mesmo assim.
- Timeout do Aimed Shot com força baixa → força média default (round 5).
- Bola paralela à parede → quique lateral simples; parede **não** quebra streak `[proposta — tuning]`.
- Magnet não interage com argolas/pickups (só moedas) `[proposta — tuning]`.
- Bola lenta no Breakable → desvia; `[velocidade mínima de rompimento: teste]`.
- Safety Net só dispara depois de a run começar; se o jogador nunca tocou na bola, o consumível não é gasto.
- Chutão com Aimed Shot armado → o Aimed tem prioridade; o Chutão armado espera o próximo chute normal.
- Chutão ativado não dispara em whiff nem em toque antes do ápice; o próximo chute válido usa 3025 u/s. A unidade é gasta na ativação, não no chute.
- Magnet agora é ativável: o ícone gasta a unidade no toque e liga 45 s na hora (o pickup do mundo continua 15 s); não existe mais o "Magnet Start" automático no primeiro toque. Um pickup de 15 s **não encurta** um Magnet de 45 s já ativo; o consumível pode estender o pickup.
- Moeda especial: a partir de 400 m, todo conjunto tem exatamente uma; o ímã a atrai e a febre multiplica o valor de 5 para 10.
- Streak Saver ativado protege o próximo whiff; se o streak estiver em 0, o whiff não gasta a proteção (não há o que salvar).
- Shield e Safety Net podem coexistir: o Shield cobre contato com obstáculo, a rede cobre a morte.
- Goal: o travessão é sensor, não rígido; os postes refletem. Passar pelo vão conta mesmo tocando a rede visual.

### 3.11 Consumíveis da loja (0.4.0)
Modelo: **3 slots, sem duplicatas, com devolução ao pool**. Comprar adiciona ao inventário; equipar não gasta; usar gasta uma unidade. Quando a última unidade sai, o item também sai do loadout. A loja é o sink das moedas e abre pelo título e pela tela de morte.

**Ativação na run:** os consumíveis ativáveis equipados ganham **um ícone na barra inferior esquerda** (até 3). Tocar no ícone gasta **uma unidade** e aplica o efeito na hora; a barra mostra anel pulsante enquanto Chutão/Streak Saver esperam o gatilho. Cada tipo equipado dá **uma carga por run** (comprar mais unidades serve para runs futuras). A Safety Net é passiva: não tem ícone e gasta a unidade só quando salva.

| Consumível (EN/PT) | Efeito | Preço `[TESTE]` |
|---|---|---:|
| **Safety Net** / Rede de Proteção | Passiva. Na morte, depois de a run ter começado, a bola reaparece 180 u acima da linha de morte com 1500 u/s para cima. Uma carga; a run continua e conta como normal. | 125 |
| **Magnet** / Ímã | Ativável. Toque no ícone = Magnet por **45 s** (0.5.0; o pickup do mundo continua 15 s), com o mesmo raio/puxão do pickup. | 75 |
| **Power Kick** / Chutão | Ativável. Toque no ícone arma; o próximo chute válido sai a **3025 u/s** (2750 +10%, aprovado em 29/11/2026), mantendo o ângulo do ponto de toque; o Perfect soma +60 (3085, **acima** da mola em 2850 — `[TESTE]` de balanceamento). Whiff não dispara. | 100 |
| **Streak Saver** / Salva-Streak | Ativável. Toque no ícone arma; o próximo whiff não quebra o streak. Não protege contra morte nem contra obstáculo. | 60 |

**Decidido pelo usuário (25/11/2026):** a barra fica no canto inferior esquerdo e funciona no celular; a carga é gasta **na ativação** (não quando o efeito dispara); o Chutão é ativado e depois chutado. `[CONFIRMAR]` preços 125/75/100/60 (2,5× a tabela anterior, pedido do usuário em 25/11/2026), a regra de **uma carga por tipo por run** e a força da rede (1500 u/s / 180 u). A Safety Net foi decidida nos rounds 3–4; Magnet, Power Kick e Streak Saver entraram no Ciclo 0.4. O detalhamento de design e as alternativas estão em `docs/proposta-conteudo-0.3.md`.

### 3.12 Estamina do jogador (0.6.0)
**Problema:** tocar a bola assim que ela começa a cair, no topo da tela, dá um chute mínimo (500 u/s) que volta em ~0,77 s. Cada toque conta streak, então o jogador consegue encadear ~1,3 toques/s no topo, subindo o combo sem ganhar altitude. É um farm de streak/moedas, não uma rota.

**Solução:** uma estamina que taxa o ritmo curto de toques, sem punir quem deixa a bola cair para buscar força.

| Regra | Valor `[TESTE]` |
|---|---|
| Capacidade | 100 |
| Custo por **chute válido** | 30 (4 chutes cheios esgotam) |
| Recarga fora da exaustão | 24/s (1 chute a cada ~1,25 s é sustentável) |
| Exaustão ao chegar a 0 | bloqueia chutes por 1,2 s; a barra recarrega rápido de 0 a 100 nesse intervalo |
| Whiff, toque antes do ápice e toque bloqueado | não gastam estamina (o Chutão armado permanece) |
| Aimed Shot | não gasta estamina (é powerup, não toque normal) |

- O chute que zera a barra **acontece**; a exaustão começa depois dele. Ao fim da recarga, o jogador tem a barra cheia para recuperar a bola que estiver caindo.
- **Feedback:** barra fixa no canto superior direito, abaixo do botão de pausa, com rótulo `STAMINA`; fica discreta quando cheia, acende ao drenar e fica **vermelha com `EXHAUSTED`** quando esgota. A tela inteira ganha uma camada cinza (mundo dessaturado, HUD legível) durante a exaustão. Toques bloqueados não quebram o streak.
- A estamina **não** altera física, hitbox, câmera ou a curva de força; ela só decide se um chute normal pode acontecer.
- `[CONFIRMAR]` os quatro números (capacidade, custo, recarga, bloqueio) e a leitura visual; o teste no celular decide se a barra pesa demais no início.

### 3.13 Experimento F9 — controle por linha (0.13.1-exp, em teste)

> **Status:** implementado como experimento jogável, default do build `0.13.1-exp`, **aguardando teste no celular**. Não é decisão final e não reescreve o controle base (3.1) nem o pilar 1. Fonte detalhada: `docs/plano-controle-linha.md`.

**Tensão com o pilar 1.** A linha troca o toque direto na bola por uma superfície desenhada no dedo. Ela preserva a ausência de preview de mira (o jogador não vê a trajetória antes do chute) e mantém o fundo da tela como grande golpe, mas o chute deixa de nascer do ponto tocado no corpo da bola. Se o experimento for aprovado, o pilar 1 precisa de uma decisão explícita do usuário; até lá, o modo toque continua sendo o jogo aprovado e o fallback.

**Como funciona (protótipo):**

- O jogador **arrasta** o dedo/mouse para desenhar uma linha reta; a linha vive em coordenadas de **tela** (acompanha a câmera), não no mundo.
- **Uma linha por vez**, comprimento 20–121 u e espessura 3,5 u `[TESTE]`; o fix24 (0.13.1-exp) reduziu o máximo de 220 para 121 u (−45%) e a espessura de 10 para 3,5 u (−65%). O contorno escuro de 3 u por lado permanece para legibilidade. Ela fica ativa a partir do mínimo, inclusive durante o arrasto, e persiste ao soltar.
- **Some no primeiro acerto**; um novo `pointerdown` de jogo apaga a anterior e começa outra. Limpa na morte, retry, pausa, troca de modo e ao abrir o Aimed.
- A **direção** é o espelho da velocidade de entrada em torno da linha, com a normal escolhida para o lado da bola; a saída é presa a um cone mínimo de **20° acima da horizontal** `[TESTE]`.
- A **força** vem da altura da tela no impacto: curva 500→2200 u/s até 80% da tela, mais +400 u/s no fundo (ganho crescente), com bônus de até +12% pela velocidade de entrada e teto de 3000 u/s `[TESTE]`. O segundo estágio do fundo da tela continua valendo.
- Só a **bola em queda** interage; colisão contínua (swept) com a bola visual, inclusive no zoom de conteúdo.
- **Sem Perfect:** `perfect=false` sempre, sem +60, sem `PERFECT`, sem hit-stop. **Todo acerto aplicado é limpo** para o streak (não existe whiff de toque).
- **Centro/medalha:** impacto perto do centro da linha (22% da metade; com 121 u, o alvo é ~13,3 u) incrementa `chapterStats.perfects` **apenas para o cálculo da medalha**, sem bônus nem feedback de Perfect. Default `[CONFIRMAR]`: ouro no modo linha é decisão em aberto.
- **Chutão:** próximo acerto aplicado usa 3025 u/s mantendo o ângulo da linha; **estamina** gasta por acerto aplicado; em exaustão o chute é bloqueado e a linha **não é consumida**.
- **Sweet Spot** não spawna no modo linha (peso zero, renormalizado); se estiver ativo ao trocar de modo, é limpo. `[CONFIRMAR]`
- **Streak Saver** é filtrado do loadout da run no modo linha e não é consumido; o item continua no save/loja para o modo toque. `[CONFIRMAR]`
- **Aimed Shot** mantém o toque na bola em dois estágios (3 s, FIRE, teto 3300) e limpa a linha ao abrir. `[CONFIRMAR]` manter a linha durante a mira em vez de limpá-la.
- **Modo e rollback:** o build experimental abre em linha; toggle no título/pausa; `SaveV1.controlScheme` aditivo; `?control=line|tap` força a sessão sem alterar o save. O rótulo mostra `LINHA`/`TOQUE`. Voltar para toque é um toque; o código da linha pode ser revertido ou ficar dormente sem perder save/progresso. `[A DEFINIR]` se, aprovada, a linha substitui o toque ou vira opção permanente.

**O que observar no teste:** a linha reduz a frustração sem tirar o risco? O dedo cobre a bola? A espessura de 3,5 u + o contorno de 3 u por lado é legível no claro e no escuro? Os 121 u de comprimento são suficientes para o gesto? O centro de ~13,3 u é alcançável? O cone/força são previsíveis? Desenhar a cada chute é ritmo ou trabalho? O centro como medalha confunde? O toggle é descoberto? O modo toque continua intacto?

---

## 4. Progressão e Economia

**Dificuldade:** cresce com altitude por MISTURA (proporção de obstáculos/riscos muda) e, desde a 0.2.0, também por RITMO (o teto de queda sobe 75 u/s a cada 500 m, de 900 até 1200). As regras de input e chute são as mesmas do primeiro ao último metro; mudam a densidade e o tempo de decisão. Curva com vales — respira entre picos. `[números: A Definir — tuning]`

**Dentro da run:** altitude (placar), streak (multiplicador), moedas (coleta), rotas ousadas vs. seguras.

**Economia (0.7.0):** a **loja de consumíveis** é o sink. Preços `[TESTE]` 125 (Safety Net), 75 (Magnet), 100 (Power Kick) e 60 (Streak Saver) — 2,5× a tabela da 0.4.0, porque a coleta estava fácil demais. A moeda compra segurança, ritmo ou proteção para uma run — nunca poder permanente. O MVP1 nasceu sem sink para validar a coleta e o Magnet; a 0.3.0 adicionou a saída e a 0.4.0 tornou três dos quatro itens ativáveis na barra da run.

**Pós-MVP (já decidido em rounds 3–4):** save por AD 1x/run opt-in na tela de morte; placar online só se o jogo merecer. A loja, o loadout de 3 slots e a rede de proteção saíram do pós-MVP e entraram na 0.3.0.

**Progressão de skill:** perfect/streak/rotas — o jogador é o próprio placar.

---

## 5. Direção Temática e Estética

**Tema/mundo:** `[A Definir — Próximos Passos]`. Direção não-comprometida registrada: biomas por altitude (rua → telhados → céu → estratosfera), mudando MISTURA de obstáculos, nunca regras. Pergunta-chave: **qual é o cenário emocional?** (rua urbana brasileira nostálgica? céu onírico/abstrato? sátira esportiva?)

**MVP1 visual:** backdrop único, **minimalismo geométrico** — formas simples de leitura instantânea, com a bola como exceção deliberada: uma **bola de futebol estilizada** (textura gerada a partir de um icosaedro truncado, contorno escuro e sombreado) para dar identidade ao jogo. A bola **gira livremente**: só o padrão dos gomos rola com o movimento horizontal e recebe o giro do chute; brilho, sombra e contorno ficam estáticos (0.4.1). Os obstáculos continuam silhuetas planas. Justificativa: restrição de arte zero + pilar de legibilidade; cores/símbolos redundantes (daltonismo de graça).

**Áudio:** `[A Definir — Próximos Passos]`. Pergunta-chave: primeiro o vocabulário de feedback (chute/quique/estilhaço/moeda) ou tudo de uma vez? Música dinâmica é pós-MVP.

**Textos in-game:** **inglês** (diretriz de audiência internacional). Nomenclatura oficial: Keepie-Uppie (título de trabalho), Perfect Touch, Streak, Aimed Shot, Magnet, Shield, Sweet Spot, Power Kick (consumível; PT: Chutão), Safety Net, Streak Saver, Bumper, Ramp, Goal.

---

## 6. Escopo e Roadmap (MVP vs. Pós-MVP)

**Ritmo de referência:** ~7h/semana em sessões curtas. O MVP1 foi o foco único até o playtest; o **Ciclo 0.3** abriu identidade (bola/damping) e economia (loja); o **Ciclo 0.4** adicionou os seis itens do tier "Próximo" da proposta (Bumper, Ramp, Shield, Sweet Spot, Streak Saver e Goal) e transformou Magnet/Chutão em ativáveis. O playtest formal foi respondido em 29/11/2026; a progressão B e o conteúdo novo estão em aberto.

### MVP1 (base entregue na F7 — validado em rounds 5–6)
| Bloco | Conteúdo |
|---|---|
| Core | controle A, força pela queda desde o ápice + piso curto, whiff neutro, início de run, câmera-catraca, paredes, morte por queda |
| Placar | altitude em metros + moedas; best local |
| Obstáculos | Birds (+bando), Hard, Soft, Breakable |
| Interativos | Springs, Coins, pickups (rings removidas em 29/11/2026) |
| Powerups | Aimed Shot (3s, dois estágios, piso no timeout, armado sem prazo) · Magnet (15s, reset) |
| Skill | Perfect Touch · Streak com rótulos + febre |

*O **Hard** e o **Soft** listados acima são históricos da F7: o Hard foi removido no Ciclo 0.5 e o Soft virou a barreira de jogadores no Ciclo 0.8 (ver abaixo).*

### FORA do MVP1 (explícito — não construir)
Time-Warp · multiball · zero-G · câmera-creep (vira knob de tuning só no playtest) · saves/AD · biomas/tema final · placar online · tutorial extenso (a run É o tutorial). **Nota:** Power Kick/Chutão e loja/loadout/pool saíram desta lista e foram implementados no Ciclo 0.3.

### Ciclo 0.3 — identidade e economia (implementado)
| Bloco | Conteúdo |
|---|---|
| Identidade | bola de futebol gerada em runtime (icosaedro truncado), halo dourado, rastro escuro |
| Feel | damping lateral: `wallRestitution` 0.8 (quiques encadeados perdem 20% por parede) |
| Economia | loja de consumíveis, inventário e loadout de 3 slots no save; compra no título e na tela de morte |
| Consumíveis | Safety Net (rede), Magnet Start (ímã no primeiro toque), Power Kick/Chutão (primeiro chute a 2750) |
| Docs | `docs/release/fix11-bola-damping-e-loja.md` · `docs/proposta-conteudo-0.3.md` |

### Pós-MVP (decidido, aguardando o playtest)
Save-AD · Time-Warp · biomas · multiball (se provar valor) · online (se merecer) · os itens do tier "Depois" da proposta 0.3 (Crosswind, Shutter, Midas, Volley, Biome, Daily Modifier), aprovados pelo usuário antes de entrar.

### Ciclo 0.4 — ativáveis e conteúdo "Próximo" (implementado)
| Bloco | Conteúdo |
|---|---|
| Ativação | barra de consumíveis na run (canto inferior esquerdo) com Magnet, Power Kick e Streak Saver; toque gasta a unidade e aplica/arma. Safety Net continua passiva. |
| Objetos | Bumper (almofada radial), Ramp (barra diagonal 35°), Goal (trave a cada 400–600 m, +15 moedas) |
| Powerups | Shield (12 s, 1 carga contra obstáculo) · Sweet Spot (10 s, Perfect ×1,8 e +90) |
| Consumíveis | Magnet (15 s), Power Kick (próximo chute 2750), Streak Saver (próximo whiff), Safety Net (passiva) |
| Loja | 4 cards compactos; BACK corrigido (sem reabrir a loja no release) |
| Docs | `docs/release/fix12-ativaveis-e-conteudo.md` · `docs/proposta-conteudo-0.3.md` |

### Ciclo 0.4.1 — rotação livre da bola (implementado)
| Bloco | Conteúdo |
|---|---|
| Visual | textura em 3 camadas (corpo, padrão, acabamento); só o padrão gira. Rolagem por `vx`, giro residual do chute (central = backspin), Aimed Shot e giro lento no título. Física e colisão inalteradas. |
| Docs | `docs/release/fix14-rotacao-da-bola.md` |

### Ciclo 0.5 — spawn, moedas e ímã (implementado)
| Bloco | Conteúdo |
|---|---|
| Spawn | resolvedor de sobreposição (lateral → vertical → skip) para obstáculos, interativos e gols; grupos de moedas se movem inteiros; folga de 12 u. |
| Obstáculos | **Hard removido**; mix e densidade viram curvas contínuas (âncoras 0/300/600/1200 m; passo 200→110 m até 1500 m). |
| Moedas | padrões trilha/horizontal/quadrado/losango/estrela/zigue-zague; **moeda especial de 5** acima de 400 m, 1 por conjunto, visual próprio. |
| Ímã | consumível da barra passa a **45 s**; pickup do mundo continua 15 s. |
| Docs | `docs/release/fix15-spawn-moedas-e-ima.md` |

### Ciclo 0.6 — estamina e força do streak (implementado)
| Bloco | Conteúdo |
|---|---|
| Estamina | barra no topo direito; 100 de capacidade, 30 por chute válido, recarga 24/s, exaustão de 1,2 s com tela cinza e `EXHAUSTED`; impede o farm de toques curtos no topo. |
| Streak | +0,5% de força por chute limpo até +5% no ON FIRE; bônus de moedas/febre inalterado; Chutão e Aimed mantêm a força própria. |
| Docs | `docs/release/fix16-estamina-e-forca-do-streak.md` |

### Ciclo 0.7 — soft de folhagem e economia (implementado)
| Bloco | Conteúdo |
|---|---|
| Soft | o toldo retangular vira **folhagem**: folhas pontudas sobrepostas, sem aresta reta, em duas camadas de verde; a bola atravessa e perde força. Hitbox e dreno não mudaram. *(substituído pela barreira na 0.8.0)* |
| Economia | preços da loja **2,5×**: Safety Net 125, Magnet 75, Power Kick 100 e Streak Saver 60. |
| Docs | `docs/release/fix17-soft-folhagem-e-economia.md` |

### Ciclo 0.8 — barreira de jogadores e zoom por força (implementado)
| Bloco | Conteúdo |
|---|---|
| Barreira | a folhagem da 0.7 sai e entra uma **barreira de 4 jogadores de falta**, estilizada, ombro a ombro e com braços cruzados; a bola **quica para cima e para o lado do impacto** em vez de drenar. Hitbox 152×32; subida mínima de 620 u/s e lateral de 300 u/s (até 520). |
| Zoom | acima de **50%** da força, um zoom out sutil (até **4%**) acompanha o chute e volta em ~0,3 s; vale para chute normal, Chutão e Aimed. O fundo ganhou margem para o zoom não expor a borda do canvas. *(substituído pela câmera de transmissão na 0.9.0)* |
| Docs | `docs/release/fix18-barreira-e-zoom.md` |

### Ciclo 0.9 — câmera de transmissão (implementado)
| Bloco | Conteúdo |
|---|---|
| Câmera | o pulso de ~0,3 s da 0.8 sai; entra um afastamento contínuo (até **4%**) que abre enquanto a bola sobe, segura no topo e fecha conforme ela desce para a zona de toque (envelope de 40% a 72% da tela). O alvo parte do zoom atual, então chutes encadeados não reiniciam a câmera. Vale para chute normal, Chutão e Aimed. *(recuo e gatilho substituídos pela 0.10.0)* |
| HUD | textos, pausa, estamina e barra de consumíveis ficam num contêiner de tela com contra-escala: não encolhem nem se deslocam com o zoom; os botões continuam clicáveis no afastamento. |
| Moldura | o entorno do campo (laterais e faixa abaixo da linha de morte) é desenhado além da tela para o zoom revelar arquibancada/entorno em vez de vazio; o topo do scrim e o overlay de exaustão transbordam, e o grid não passa da linha de morte. |
| Docs | `docs/release/fix19-camera-de-transmissao.md` |

### Ciclo 0.10 — câmera: recuo forte e volta no ápice (implementado)
| Bloco | Conteúdo |
|---|---|
| Câmera | o recuo de 4% da 0.9.0 era imperceptível no miolo (só as paredes se moviam) e o fechamento esperava a bola descer até 40% da tela. A 0.10.0 sobe o recuo para **12%** no chute cheio, abre em ~0,4 s e fecha **no ápice** (`vy >= 0`), em ~0,6–0,9 s, com a máquina de fases `idle`/`open`/`closing`. O zoom escala uniformemente o mundo em torno do centro da tela; o HUD continua fixo. `closing` não reabre sem chute novo. *(substituído pela 0.11.0: a câmera não dá mais zoom)* |
| Fundo | `BACKDROP_BLEED` 56→80 cobre o recuo de 12% nas laterais e no topo/fundo; em zoom 1 nada muda. *(o bleed continua no código, mas a câmera em 1 nunca o revela)* |
| Docs | `docs/release/fix20-camera-dolly.md` |

### Ciclo 0.11 — campo fixo, só o conteúdo encolhe e pause consertado (implementado)
| Bloco | Conteúdo |
|---|---|
| Leitura de força | o zoom da câmera sai por completo (sempre 1). Só o conteúdo de gameplay (bola, obstáculos, moedas/interativos, gols, rastro e auras) encolhe até **12%** e se comprime **em torno do centro da tela**, sem deslizar de lado junto com a bola (corrigido na 0.11.1). O campo, as paredes, o grid, o fundo, a linha de morte e o HUD ficam parados — nenhuma barra lateral aparece. A colisão visual continua batendo com as hitboxes porque bola e obstáculos recebem o mesmo fator. Fases, gatilho (50%) e tempos (8/s, 4,5/s) não mudaram. |
| Pause | o `uiRoot` da 0.9.0 (contêiner com contra-escala) quebrava o hit-test do botão quando a câmera rolava. Ele sai; o HUD volta a ser um conjunto normal preso à tela e o toque no `pauseRect` abre o menu direto no `pointerdown`, com a câmera em qualquer posição. Regressão coberta no smoke com `cameraY -500`. |
| Docs | `docs/release/fix21-conteudo-encolhe-e-pause.md` |

### Ciclo 0.11.1 — zoom centrado na tela (implementado e aprovado no celular)
| Bloco | Conteúdo |
|---|---|
| Ajuste | na 0.11.0 a escala era ancorada na bola; com a bola fora do centro, todo o conteúdo deslizava na mesma direção junto com ela (dolly lateral, não zoom). A 0.11.1 ancora a escala no **centro da tela** (`270, cameraY + 540`): os objetos se aproximam/afastam do centro de forma radial e simétrica, e o campo continua fixo. O `contentAnchor` passou a receber `cameraY` e a escala. A bola se desloca até 12% da sua distância ao centro durante a abertura, como qualquer objeto do quadro. |
| Veredito | aprovado no teste no celular em 28/11/2026 — o usuário respondeu "resolvido"; o abrir/fechar lê como câmera recuando, sem deslize lateral. |
| Docs | `docs/release/fix22-zoom-no-centro-da-tela.md` |

**Gate de validação:** o playtest do MVP1 decide tudo que vem depois — diversão se valida no jogável, não no documento.

---

## 7. Playtest 0.11.1 — resultado e questões abertas (29/11/2026)

As respostas completas estão em `docs/playtest-mvp01.md`. Escala 1–5:

| Pergunta | Nota |
|---|---:|
| Kick | 4 |
| Perturbar > matar | 3 |
| Rota com propósito | 2 |
| Streak puxa "mais uma run" | 4 |
| Aimed Shot é poder | 4 |
| Magnet dá suco | 4 |

**O que o teste confirmou:** o core de chute/queda/chutão é divertido (4/5); streak, Aimed e ímã funcionam; barreira, breakable, bumper, ramp e gol foram compreendidos.

**O que o teste expôs:**

1. **Direcionamento lateral (2/5):** acertar conscientemente o lado da bola é difícil; o jogador depende de sorte/treino. Precisa de melhoria de leitura e execução, sem criar preview de mira (pilar 1).
2. **Densidade (3/5 + "pior momento"):** há trechos com a área visível vazia; a densidade e a variedade de obstáculos ainda não sustentam o ritmo.
3. **Retenção (provocação):** o jogo é um protótipo jogável e polido, mas não tem um gancho de longo prazo. O recorde de altitude e a loja não bastam. O usuário propõe fases com meta de altura e mixes diferentes.
4. **Argolas:** o usuário as considera sem sentido depois do gol; propõe removê-las.
5. **Aimed Shot:** o primeiro contato dispara ao soltar o dedo; o usuário propõe dois estágios, 3 s de janela e +10% no teto de força.
6. **Magnet:** perde moedas com a bola rápida; o comportamento desejado é coleta confiável.

### 7.1 Decisões (29/11/2026)

- **Progressão — decidido: B.** O endless continua; capítulos são faixas de altitude com nome, meta e celebração; a run não para no fim de um capítulo. A campanha A fica como alternativa futura. Mapa completo em `docs/conteudo-capitulos.md`.
- **Argolas — decidido: remover do jogo.** Com o Goal, perderam a função de "atravessar para ganhar"; o gol cobre o papel com mais leitura.
- **Aimed Shot — decidido: dois estágios.** 1º toque arma/congela; soltar não dispara; arrastar inicia a janela de 3 s; 2º toque no FIRE dispara; timeout auto-dispara.
- **Teto +10% — decidido: os dois.** Aimed 3000→3300 e Chutão 2750→3025. O Chutão passa a superar a mola (2850); `[TESTE]` de balanceamento.
- **Ímã — implementado na 0.12.0:** lead do alvo + captura garantida a 52 u; a bola rápida não deixa a moeda para trás. `[TESTE]`.
- **Assist de direção — implementado na 0.12.0:** raio 60→75, zona morta de 6 u, curva 0,8 e seta de direção pós-chute por ~170 ms. É tuning/feedback, não preview. `[TESTE]`.
- **Densidade — implementado na 0.12.0:** passo **80 m no C1 → 35 m no C5/Lenda**, com gradiente dentro de cada capítulo, + piso de densidade (trilha de moedas se a faixa visível está vazia). `[TESTE]`.
- **Visual do streak — implementado na 0.12.0:** barra de 10 pips com marcos em 3/6/10, além do texto. `[TESTE]`.

### 7.2 Conteúdo novo — aprovado, em teste

A lista completa de elementos atuais, propostas novas e distribuição por capítulo está em `docs/conteudo-capitulos.md`. Todos os elementos N1–N13 foram aprovados em 29/11/2026 e entraram na 0.12.0 em primeira passada; o usuário vai ajustar ou eliminar no teste. N15 (desafio diário) e N16 (skins) ficaram para a próxima leva.

### 7.3 Leitura de produto

O jogo tem um core aprovado e um problema de **estrutura**, não de conteúdo bruto. A decisão B mantém o endless e adiciona capítulos como marcos, com metas e medalhas. O conteúdo novo popula a jornada; a densidade precisa subir para a tela nunca ficar vazia. Detalhes no doc de conteúdo.

### 7.4 Implementação 0.12.0 (F8) — em teste

- **Capítulos B:** RUA 0–250, TELHADOS 250–500, CÉU 500–1000, ESTRATOSFERA 1000–1500, ESPAÇO 1500–2000, LENDA 2000+. A run continua na meta; banner + medalha + barra no HUD.
- **Transição visual:** paleta, nuvens/estrelas e astro interpolados numa faixa de 60 m em torno da fronteira; o mix de conteúdo também entra suavemente nos primeiros 60 m do capítulo.
- **Densidade:** 80→35 m de obstáculos, 70→34 m de interativos + piso de densidade.
- **Elementos:** barreira 2/3/5, breakable reforçado, cofre, bando maior/mergulhador, bumper móvel, ramp dupla, vento, nuvem, shutter, poço, pena, mola diagonal, goal estreito. Todos `[TESTE]` de tuning e leitura.
- **Playtest:** Aimed em dois estágios (3 s, FIRE, timer no arrasto, teto 3300), Chutão 3025, ímã com captura, assist de direção, barra de streak, argolas removidas.
- **Save:** capítulos com melhor altitude e melhor medalha; a tela de morte e o título mostram o progresso.
- **Fora desta build:** desafio diário, skins, tema/arte final, música.
- **Gate:** teste no celular; o usuário ajusta/elimina elementos antes da publicação.

### 7.5 Experimento 0.13.1-exp (F9 + fix24) — controle por linha, em teste

- A 0.13.1-exp **pausa a rodada de ajustes da 0.12.0** para testar um controle alternativo: o jogador desenha uma linha na tela e a bola é chutada ao cair contra ela (detalhes em §3.13 e `docs/plano-controle-linha.md`).
- O build experimental abre em **linha**, com toggle para **toque** no título/pausa e `?control=line|tap` para forçar a sessão. O save guarda a escolha; o modo toque segue intacto como fallback.
- Decisões do usuário em 09/12/2026: espelho + força pela altura; linha some no primeiro acerto; linha fixa na tela; força = altura + velocidade de entrada; **sem Perfect**; todo acerto é limpo; Aimed continua por toque; linha default no protótipo.
- O **fix24 (0.13.1-exp)** atende ao teste: espessura 10 → **3,5 u** (−65%) e comprimento máximo 220 → **121 u** (−45%). O centro continua 0,22 da metade (~13,3 u). O contorno escuro permanece para legibilidade. `[TESTE]`
- Defaults do protótipo `[CONFIRMAR]`: centro conta só para a medalha (ouro do modo linha), Sweet Spot não spawna, Streak Saver filtrado, linha limpa ao abrir o Aimed; e se a espessura/contorno de 3,5 u é a leitura final.
- A linha é um **experimento**, não a decisão final: o pilar 1 (“o dedo é o pé”) não muda até o veredito do teste. Se aprovada, decidir se substitui o toque ou vira opção permanente `[A DEFINIR]`; a arte/UI final da linha e a cópia do HUD (“CENTER” vs “PERFECT”) também ficam `[A DEFINIR]`.
- **Gate:** teste no celular; F10 calibra comprimento, curva, cone, entrada, centro e sistemas filtrados antes de qualquer fechamento. Números da linha em `TUNING.line` são `[TESTE]`.
