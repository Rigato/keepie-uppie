# Proposta — progressão de longo prazo (Keepie-Uppie)

| | |
|---|---|
| **Documento** | Proposta de design (não é decisão) |
| **Data** | 29/11/2026 |
| **Base** | Playtest 0.11.1 (`docs/playtest-mvp01.md`) · GDD v1.10 |
| **Status** | Proposta do agente; **decisão do usuário em 29/11/2026: B — capítulos dentro da run, endless preservado.** A campanha A fica como alternativa futura. |

## 1. A pergunta

O playtest confirmou o core, mas o usuário resumiu o problema: o jogo é "um protótipo pronto, bem jogável e razoavelmente polido", mas falta a "pegada de quero jogar mais partidas". O recorde de altitude e a loja não puxam a próxima sessão. A hipótese do usuário é **fases com meta de altura** e **combinações diferentes de elementos**.

Esta proposta responde: **qual estrutura dá um gancho de longo prazo sem trair o core?**

## 2. O que o teste mostrou

| Sinal | Nota | Leitura |
|---|---:|---|
| Kick | 4/5 | O core está aprovado; não mexer na regra. |
| Perturbar > matar | 3/5 | Funciona, mas falta densidade e variedade. |
| Rota com propósito | 2/5 | O direcionamento lateral é difícil de executar; é o maior problema de feel. |
| Streak | 4/5 | O sistema funciona, mas a apresentação não o ensina. |
| Aimed Shot | 4/5 | O primeiro contato é uma armadilha (soltar dispara). |
| Magnet | 4/5 | Perde moedas com bola rápida; a promessa é "suco" confiável. |

O "pior momento" do teste foi a **tela visível vazia**. Isso é sintoma de duas coisas: densidade (spawn) e ausência de um **próximo marco** que dê tensão ao trecho.

## 3. O que não podemos perder

- A embaixadinha vertical e o chute pela queda — o core 4/5.
- Um input só, sem preview de mira.
- Obstáculos perturbam, não matam.
- Legibilidade radical: cada evento tem tempo de leitura.
- Run curta e retry imediato.
- O modo endless e o recorde de altitude **continuam existindo**.

## 4. Três caminhos

| Modelo | O que é | Prós | Contras | Esforço |
|---|---|---|---|---|
| **A. Campanha de fases + Endless** | Fases curtas com meta de altura e mix curado; o endless continua como modo de recorde | Progressão clara, tutorial natural, novidade por fase, "mais um nível" | Mais conteúdo/UI; a fase pode truncar o "grande golpe" | Médio |
| **B. Capítulos dentro da run** | Uma run endless dividida em fases nomeadas; a meta é um marco; medalhas persistentes | Mantém a tensão do endless; menos UI | A "fase" é só um rótulo; o gancho é mais fraco | Baixo/médio |
| **C. Meta-progressão sem fases** | Medalhas, desafios, skins e daily no endless atual | Menor esforço; não mexe no core | Não resolve a novidade nem o "próximo passo" | Baixo |

## 5. Recomendação: A — campanha curta + endless

> **Atualização (29/11/2026):** o usuário escolheu **B — capítulos dentro da run**, para validar o endless antes de separar fases. A recomendação abaixo fica registrada como alternativa futura; o plano ativo está em `docs/conteudo-capitulos.md`.

A campanha dá ao jogador um **próximo passo concreto** ("faltam 80 m para a fase 3"), **novidade** ("o que tem na fase 4?") e **progresso persistente** ("eu desbloqueei a fase 3"). O endless continua sendo o modo de score-chasing, com o mix completo e o recorde de altitude.

Ela também resolve o onboarding: hoje o jogo joga todos os obstáculos no jogador de uma vez; a campanha introduz **um elemento por fase**. É o mesmo conteúdo atual, apresentado na ordem certa.

### 5.1 Como a campanha funcionaria

- **Cinco fases curtas**, cada uma iniciada do zero, com uma meta de altura. Vitória ao atingir a meta; morte = retry imediato da fase.
- **Mix curado por fase.** Cada fase introduz um elemento novo e mantém os anteriores.
- **Medalhas por fase.** A meta é a altura; a medalha pode ser bronze (passar), prata (passar com X moedas/perfects) e ouro (passar sem whiff / com Y perfects). Números a definir no tuning.
- **Persistência.** Melhor altitude por fase, medalhas, moedas, inventário/loadout e skins. A loja funciona nos dois modos.
- **HUD.** Nome da fase, barra de progresso até a meta, `FASE 1 — RUA` no início, `FASE COMPLETA` no goal e medalha na tela de resultado.
- **Endless.** Desbloqueado desde o início (ou após a F1). É o modo livre, com o mix completo e o recorde de altitude.

### 5.2 Fases sugeridas (primeira versão)

| Fase | Meta | Mix | Ensina |
|---|---:|---|---|
| 1 — Rua | 150–250 m | barreira, moedas | chute, ângulo, queda |
| 2 — Telhados | 300–400 m | + breakable | chute forte / romper |
| 3 — Céu | 500–600 m | + birds | recuperação e desvio |
| 4 — Estratosfera | 800–900 m | + bumper/ramp | reflexão e rota |
| 5 — Espaço | 1000–1200 m | + goal, mix completo, queda máxima | maestria |

As metas são `[TESTE]`: a F1 precisa ser curta o bastante para o primeiro "completa", mas longa o bastante para o jogador sentir uma queda cheia. O "grande golpe" do fundo aparece já na F1/F2.

### 5.3 Conteúdo: variações antes de novos objetos

A campanha é a oportunidade de explorar variações dos elementos atuais antes de inventar outros:

| Elemento | Variações candidatas |
|---|---|
| Barreira | 2/3/5 jogadores, barreira baixa/alta, movimento lateral lento |
| Breakable | reforçado (exige > 2200), cadeia de dois, versão vertical |
| Birds | bando maior/menor, bando em V, pássaro que mergulha |
| Bumper | móvel, menor/maior, dois em sequência |
| Ramp | ângulo 25°/45°, ramp dupla em X |
| Goal | vão menor (mais moedas), goal móvel, goal com poste extra |
| Moedas | trilha em curva, moeda especial em rota de risco |

Isso não fecha quais entram: é o cardápio para a decisão de conteúdo.

## 6. O que muda no jogo atual

- **Novo:** tela de campanha (lista de fases + medalhas), HUD de meta, tela de fase completa, config de mix por fase.
- **Mantido:** endless, loja, consumíveis, streak, perfect, estamina, câmera/zoom, save.
- **Ajustes independentes da campanha:** direção lateral (assist/feedback), ímã confiável, Aimed em dois estágios, densidade mínima, visual do streak.
- **Argolas:** recomendo tirar do mix do endless e, se a campanha for aprovada, usá-las só na F1 como "atravesse a argola" (tutorial de mira) ou aposentá-las de vez. A decisão é sua.

## 7. Riscos e mitigação

| Risco | Mitigação |
|---|---|
| A campanha canibaliza o endless | Endless desbloqueado desde o início; recorde e medalhas separados. |
| A meta trunca o "grande golpe" | Metas calibradas para exigir pelo menos uma queda cheia; a F1 é curta, a F2 já pede força. |
| Mais conteúdo/UI do que o tempo permite | Protótipo com 3 fases e 1 elemento novo por fase; expandir só depois do teste. |
| Consumíveis tornam a campanha trivial | Permitir, mas balancear as metas sem eles; a loja é parte do jogo, não muleta. |
| Perder a identidade "endless vertical" | O endless continua sendo o modo principal de score; a campanha é a porta de entrada. |
| Fases repetitivas no retry | Metas curtas, morte rápida, variação de mix; medallhas dão replay. |

## 8. Escopo de protótipo sugerido

**0.13.0 — Campanha (protótipo):**
- 3 fases (Rua/Telhados/Céu) com metas 150/300/500 m (`[TESTE]`).
- Mix curado por fase; HUD de fase/meta; tela de fase completa; save de fase/medalha.
- Endless inalterado (com a densidade corrigida).
- 1 elemento novo na F2 ou F3 (ex.: breakable reforçado ou bando).
- Sem arte nova: variação de palette/backdrop por fase.
- Teste no celular; se aprovar, expandir para 5 fases.

**Antes disso (0.12.0 — resposta ao playtest):**
- Aimed Shot em dois estágios + 3 s + teto (a confirmar).
- Ímã confiável com bola rápida.
- Assist de direção + feedback pós-chute.
- Densidade mínima na tela.
- Visual do streak (medidor/rótulo).
- Argolas: remover/repurpar conforme a decisão.

## 9. O que esta proposta não resolve

- Tema/mundo e direção de arte final.
- Música/áudio final.
- Online, leaderboard, monetização.
- A dificuldade de direção lateral por si só: ela precisa do ajuste de feel da 0.12.0, independente da campanha.

## 10. Decisão necessária

1. **Modelo de progressão:** A (campanha + endless), B (capítulos na run) ou C (meta-progressão).
2. **Argolas:** remover do mix, manter só na campanha ou manter no endless.
3. **Aimed Shot:** confirmar o fluxo de dois estágios e quando o contador de 3 s começa.
4. **Teto +10%:** Aimed (3000→3300), Chutão (2750→3025) ou os dois.

Com a resposta 1, a próxima fase de implementação fica definida. As respostas 2–4 entram na 0.12.0.
