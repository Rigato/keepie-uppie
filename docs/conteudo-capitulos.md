# Conteúdo e capítulos — Keepie-Uppie

| | |
|---|---|
| **Status** | Proposta de conteúdo; os itens novos aguardam aprovação do usuário |
| **Data** | 29/11/2026 |
| **Decisão de progressão** | **B — capítulos dentro da run**, endless preservado (29/11/2026) |
| **Base** | GDD v1.10 · playtest 0.11.1 (`docs/old/playtest-mvp01.md`) |

## 1. Decisões que este documento assume

- **B:** o modo endless continua; os capítulos são faixas de altitude com nome, meta e celebração. A run **não para** no fim de um capítulo.
- **Argolas:** removidas do jogo (29/11/2026).
- **Aimed Shot:** dois estágios; o 1º toque arma/congela, soltar não dispara; arrastar inicia a janela de 3 s; o 2º toque no FIRE dispara; o timeout auto-dispara.
- **Teto +10%:** Aimed 3000→3300 e Chutão 2750→3025.
- **Conteúdo novo:** a lista da §4; só entra o que o usuário aprovar. A distribuição por capítulo da §5 é a proposta inicial.

## 2. Mapa dos capítulos

| Cap | Nome (trabalho) | Faixa | Meta | Degrau de queda | Sensação |
|---|---|---:|---:|---:|---|
| 1 | Rua | 0–250 m | 250 m | — | aprender o chute; tela nunca vazia |
| 2 | Telhados | 250–500 m | 500 m | +75 u/s em 500 | direção e força |
| 3 | Céu | 500–1000 m | 1000 m | +75 u/s em 1000 | recuperação e rotas |
| 4 | Estratosfera | 1000–1500 m | 1500 m | +75 u/s em 1500 | precisão e leitura |
| 5 | Espaço | 1500–2000 m | 2000 m | +75 u/s em 2000 (teto 1200) | maestria e resistência |
| — | Lenda | 2000+ m | — | 1200 | endless puro; o recorde é o placar |

- As metas caem nos mesmos degraus da queda progressiva (500/1000/1500/2000 m); o C1 é a introdução curta.
- Ao cruzar a meta: banner `CAPÍTULO COMPLETO`, badge e o banner do próximo capítulo; **sem pausa de input**.
- Nomes, paletas e tema são de trabalho; a direção de arte continua `[A DEFINIR]`.
- **Medalhas por capítulo** (persistentes): bronze = chegar à meta; prata = meta + X moedas no capítulo; ouro = meta + X moedas e Y perfects. Números `[TESTE]`; o melhor por capítulo é salvo.
- O HUD ganha o nome do capítulo e uma barra fina até a próxima meta.

## 3. Inventário atual

### 3.1 Obstáculos

| Item | O que faz | Hoje | Capítulos propostos |
|---|---|---|---|
| Barreira de 4 jogadores | quica para cima e para o lado; 152×32; restituição 0,72; subida mín. 620; lateral 300+12% até 520 | 0+ (peso 67) | C1–C5 |
| Breakable | rompe com chute ≥1800; senão desvia; 106×21 | 0+ (peso 33) | C1–C5 |
| Birds / bando | travessia horizontal; desvio 260; bando de 4 em V por 3,6 s | 300+ (peso 25) | C2–C5 |
| Bumper | almofada circular; reflexão radial; r34; 0,9; cd 350 ms | 600+ (peso 14) | C3–C5 |
| Ramp | barra diagonal 120×14 a 35°; 0,95 | 600+ (peso 9) | C3–C5 |

### 3.2 Interativos

| Item | O que faz | Hoje | Capítulos propostos |
|---|---|---|---|
| Moeda | vale 1; padrões trilha/linha/quadrado/zigue-zague/losango/estrela | 0+ | C1–C5 |
| Moeda especial | vale 5 (10 na febre); 1 por conjunto; r18 | 400+ | C2–C5 |
| Argola | burst de 8 moedas ao atravessar | 0+ | **removida** |
| Mola | lança a 2850 u/s sem gastar chute; 70×18; cd 350 ms | 0+ | C1–C5 |
| Pickup Magnet | ímã por 15 s; raio 144; puxão 620 | 0+ | C1–C5 |
| Pickup Aimed | arma o próximo toque; janela 2 s → **3 s** | 0+ | C2–C5 |
| Pickup Shield | 12 s; 1 carga; contato com obstáculo vira quique amigável (−750) | 200+ | C3–C5 |
| Pickup Sweet Spot | 10 s; janela do Perfect ×1,8; bônus ×1,5 | 300+ | C3–C5 |

### 3.3 Set piece

| Item | O que faz | Hoje | Capítulos propostos |
|---|---|---|---|
| Goal | moldura 180×120; postes 14; travessão sensor; +15 moedas | 200+, a cada 400–600 m | C2–C5 |

### 3.4 Powerups

Os quatro powerups são os pickups da §3.2: **Magnet** (15 s), **Aimed Shot** (3 s), **Shield** (12 s) e **Sweet Spot** (10 s). O Magnet também existe como consumível de 45 s (§3.5).

### 3.5 Consumíveis da loja

| Item | O que faz | Preço | Capítulos |
|---|---|---:|---|
| Safety Net | salva uma queda; 1500 u/s para cima, 180 u acima da linha | 125 | todos |
| Magnet | 45 s; mesmo raio/puxão do pickup | 75 | todos |
| Power Kick / Chutão | próximo chute válido a **3025** u/s; Perfect +60 | 100 | todos |
| Streak Saver | protege o próximo whiff | 60 | todos |

### 3.6 Sistemas

| Sistema | O que faz | Capítulos |
|---|---|---|
| Perfect Touch | janela central de 22%; +60 u/s | todos |
| Streak | NICE 3 / GREAT 6 / ON FIRE 10; febre 8 s ×2; +0,5%/chute até +5% | todos |
| Estamina | 100; 30/chute; 24/s; exaustão 1,2 s | todos |
| Queda progressiva | +75 u/s a cada 500 m, de 900 a 1200 | todos |
| Loja/loadout | 3 slots, 4 consumíveis, 1 carga/tipo/run | todos |
| Capítulos (B) | metas, banners, medalhas, melhor por capítulo | C1–C5 |

### 3.7 Removidos / histórico

- **Hard** (removido no Ciclo 0.5).
- **Soft / folhagem** (substituído pela barreira no Ciclo 0.8).
- **Zoom de câmera** (substituído pelo conteúdo que encolhe na 0.11.0).
- **Argolas** (removidas em 29/11/2026; o código sai na 0.12.0).
- Ao remover a argola, os **18 pontos de peso** dela em `interactive.weights` precisam ser redistribuídos (proposta: mola 12, ímã 13, mira 9, escudo 8, sweet 8 = 50).

## 4. Propostas novas

Legenda de recomendação: **A** = aprovar para a próxima leva; **A?** = aprovar com teste; **D** = deixar para depois; **R** = rejeitar se não houver espaço. A decisão é do usuário.

### 4.1 Obstáculos

| ID | Nome | O que faz | Papel | Capítulos | Esforço | Risco | Rec. |
|---|---|---|---|---|---|---|---|
| N1 | Barreira variável | 2, 3 ou 5 jogadores; largura 76/114/190; o quique lateral acompanha | variação de leitura sem regra nova | C2–C5 | Baixo | Baixo | A |
| N2 | Breakable reforçado | só rompe acima de ~2400 u/s (chute de fundo, Chutão, Aimed); solta 3 moedas | recompensa o chute forte; porte de força | C2–C5 | Baixo/médio | Médio: pode virar parede se não telegrafar | A? |
| N3 | Bando maior / pássaro mergulhador | bando de 6–8 em V ou pássaro em diagonal fixa; mesmo desvio | timing e rota | C3–C5 | Baixo | Baixo | A |
| N4 | Bumper móvel | oscila ±60 u em x a ~40 u/s; rastro visível | rota dinâmica | C4–C5 | Médio | Médio: leitura do reflexo | A |
| N5 | Ramp dupla / X | duas rampas em V ou X; o lado do contato define a saída | escolha de rota | C4–C5 | Baixo/médio | Baixo | A |
| N6 | Rajada de vento | zona vertical 120×300 com aceleração lateral ~300 u/s²; setas; não machuca | nova perturbação; rota planejada | C3–C5 | Médio | Médio: legibilidade | A |
| N7 | Nuvem macia | a bola atravessa e perde 50% do lateral, com um empurrãozinho para cima; puff | obstáculo "soft" do céu; recuperação | C3–C5 | Médio | Médio: pode parecer que não faz nada | A? |
| N8 | Shutter / portão rítmico | barra horizontal que abre/fecha em ciclo de ~2 s; fechada = quique | timing; set piece | C4–C5 | Médio/alto | Alto: fechar sem telegrafar é injusto | A? |
| N9 | Poço gravitacional | círculo que puxa a bola por ~1,5 s (raio 200, ~400 u/s²); não machuca | set piece do C5 | C5 | Alto | Alto: pode prender/embaralhar o arco | D |
| N10 | Goal variante | vão menor (120) com +25 moedas, ou goal móvel | skill de rota; replay | C3–C5 | Baixo/médio | Baixo | A |

### 4.2 Interativos / powerups

| ID | Nome | O que faz | Papel | Capítulos | Esforço | Risco | Rec. |
|---|---|---|---|---|---|---|---|
| N11 | Pena / queda lenta | pickup de 5 s; queda ~30% mais lenta; chip no HUD | recuperação; mais tempo de leitura | C3–C5 | Médio | Médio: pode facilitar demais | A? |
| N12 | Mola diagonal | mola a 45° que lança a 2400 u/s no sentido da seta | ferramenta de rota | C2–C5 | Baixo/médio | Baixo | A |
| N13 | Cofre / piñata | pequeno breakable que solta 3–5 moedas ao ser rompido | alvo de recompensa | C3–C5 | Baixo | Baixo: redundante com breakable | A? |

### 4.3 Sistemas / meta

| ID | Nome | O que faz | Papel | Capítulos | Esforço | Risco | Rec. |
|---|---|---|---|---|---|---|---|
| N14 | Capítulos com metas e medalhas | banners, barra até a meta, bronze/prata/ouro, melhor por capítulo | **o gancho do B** | C1–C5 | Médio | Baixo | A |
| N15 | Desafio diário | run com seed do dia e um modificador (ex.: só birds, moedas ×2) | retenção de longo prazo | todos | Alto | Médio: precisa de UI/seed | D |
| N16 | Skins de bola / rastro | cosméticos desbloqueados por capítulo/moedas; sem poder | coleção e sink | todos | Médio | Baixo | A? |

### 4.4 Sistema técnico (não é conteúdo para aprovar)

| ID | Nome | O que faz | Por que |
|---|---|---|---|
| S1 | Piso de densidade | se a faixa visível não tem obstáculo/interativo, o spawner injeta uma trilha de moedas ou um bird no topo | corrige o "pior momento" do playtest: tela vazia |
| S2 | Redistribuição da argola | remove os 18 pontos de peso e realoca nos interativos atuais | a argola sai sem esvaziar o mix |

## 5. Plano por capítulo

Os passos de spawn são `[TESTE]`. "Passo" é a distância de altitude entre um evento e o próximo; a tela tem 54 m (1080 u / 20 u por metro). O passo atual de obstáculos é 200→110 m (3,7→2 telas), esparso demais; o alvo aprovado é 80→35 m, com gradiente por capítulo.

### C1 — Rua (0–250 m)

- **Paleta:** rua quente, fim de tarde (placeholder).
- **Obstáculos:** barreira, breakable. Passo ~80 m.
- **Interativos:** moedas (trilha/linha/zigue-zague), mola, ímã. Passo ~70 m.
- **Não entram ainda:** birds, bumper, ramp, goal, mira, escudo, sweet, moeda especial.
- **Novo:** nenhum; é o capítulo de aprender o chute.
- **Medalhas:** bronze 250 m; prata 250 m + 15 moedas; ouro 250 m + 15 moedas + 3 perfects.
- **Ensina:** chute, ângulo, força, whiff, moedas, mola, ímã.
- **Piso de densidade:** pelo menos 1 elemento na faixa visível.

### C2 — Telhados (250–500 m)

- **Paleta:** telhados, laranja/roxo (placeholder).
- **Obstáculos:** barreira, breakable, **birds** (280 m), **N1 barreira variável** (300 m), **N2 breakable reforçado** (350 m). Passo ~72 m.
- **Interativos:** moedas, mola, ímã, **mira** (300 m), **goal** (primeiro em 300 m), **moeda especial** (400 m), **N12 mola diagonal** (350 m). Passo ~62 m.
- **Novo:** N1, N2, N12; e a entrada de birds/goal/especial/mira.
- **Medalhas:** bronze 500 m; prata 500 m + 40 moedas; ouro 500 m + 40 moedas + 6 perfects.
- **Ensina:** direção, chute forte, romper, gol, mira.
- **Nota:** o degrau `FASTER FALLS` em 500 m coincide com a meta do capítulo.

### C3 — Céu (500–1000 m)

- **Paleta:** céu aberto, nuvens, azul claro (placeholder).
- **Obstáculos:** + **bumper** (600 m), **ramp** (600 m), **N6 rajada de vento** (650 m), **N7 nuvem macia** (750 m); birds/barreira/breakable continuam. Passo ~62 m.
- **Interativos:** + **escudo** (600 m), **sweet** (700 m), **N11 pena** (800 m); moedas, mola, ímã, mira, goal. Passo ~54 m.
- **Novo:** N6, N7, N11; e a entrada de bumper/ramp/escudo/sweet.
- **Medalhas:** bronze 1000 m; prata 1000 m + 80 moedas; ouro 1000 m + 80 moedas + 10 perfects.
- **Ensina:** recuperação, reflexão, vento, nuvem, queda lenta.

### C4 — Estratosfera (1000–1500 m)

- **Paleta:** azul profundo, estrelas, atmosfera rarefeita (placeholder).
- **Obstáculos:** + **N4 bumper móvel** (1050 m), **N5 ramp dupla** (1100 m), **N8 shutter** (1150 m); todos os anteriores. Passo ~48 m.
- **Interativos:** + **N10 goal variante** (1200 m); todos os anteriores. Passo ~44 m.
- **Novo:** N4, N5, N8, N10.
- **Medalhas:** bronze 1500 m; prata 1500 m + 120 moedas; ouro 1500 m + 120 moedas + 15 perfects.
- **Ensina:** precisão, rotas dinâmicas, timing.

### C5 — Espaço (1500–2000 m)

- **Paleta:** espaço, escuro, estrelas (placeholder).
- **Obstáculos:** + **N9 poço gravitacional** (1600 m); mix completo; passo ~35 m.
- **Interativos:** todos; passo ~36 m.
- **Novo:** N9.
- **Medalhas:** bronze 2000 m; prata 2000 m + 200 moedas; ouro 2000 m + 200 moedas + 20 perfects.
- **Ensina:** maestria, resistência, leitura no limite (queda 1200).

### Lenda (2000+ m)

- Sem meta de capítulo; o HUD mostra `LENDA` e o recorde. O mix fica no máximo e a queda no teto de 1200. É o endless puro para quem quer score.

## 6. Densidade e ritmo

- **Problema:** o passo de obstáculos atual (200 m no início, 110 m no fim) é 3,7→2 telas; o usuário viu telas vazias. O interativo é mais frequente (70→36 m), mas nem sempre está na mesma faixa.
- **Proposta:** passo de obstáculos 80→35 m por capítulo e **piso de densidade** (S1): se a faixa visível não tem obstáculo nem interativo, a cena injeta uma trilha de 5 moedas na faixa. O piso é a rede de segurança; o passo é o ritmo.
- **Cuidado:** não encher a tela a ponto de não dar tempo de ler; o spawn-layout já evita sobreposição. O teste no celular decide.

## 7. O que entra em cada versão

### 0.12.0 — resposta ao playtest + camada B

- Aimed Shot em dois estágios + 3 s + teto 3300.
- Chutão 3025.
- Ímã com coleta confiável.
- Assist de direção + seta pós-chute.
- Argolas removidas; pesos redistribuídos.
- Piso de densidade + passo de obstáculos inicial 80→35 m.
- Visual do streak (medidor/rótulo).
- Capítulos B: nomes, metas, banners, HUD, medalhas, melhor por capítulo.
- Elementos novos aprovados em primeira passada (N1–N13), com a distribuição por capítulo acima.

### 0.13.0 — refinamento do conteúdo

- Ajustar/eliminar elementos depois do teste no celular.
- Paletas por capítulo (variação simples, sem arte final).
- Desafio diário (N15) e skins (N16) se continuarem aprovados.

## 8. Aprovação

- **Progressão:** B, decidido.
- **Argolas:** removidas, decidido.
- **Aimed/teto:** decidido.
- **Novos itens:** marque os aprovados (N1–N16); o resto fica fora.
- **Densidade:** escolha o alvo (denso desde a Rua, a partir dos Telhados, ou só o piso).
- **Capítulos:** nomes/paletas/metas são proposta; o usuário pode renomear ou trocar as faixas.

O agente não fecha nenhum item novo sem esta aprovação.
