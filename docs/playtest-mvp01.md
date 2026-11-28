# Playtest — Keepie-Uppie MVP01

**Build:** `0.11.1-mvp1` · F7 · https://rigato.github.io/keepie-uppie/
**Objetivo:** responder as 6 perguntas do plano de design. O playtest decide o que vem depois; o documento não.

## Antes de começar

- **10–15 minutos**, som ligado, celular na mão (é o alvo principal). Se possível, repita no desktop.
- **Três runs livres** antes de analisar: a primeira é para aprender, não para julgar.
- **Toque perto da bola** (o alvo é generoso, ~2,5× o raio visual: 75 u de toque; o ângulo usa 60 u). O anel de pontos **não aparece** na build normal; `?ring=1` mostra a área de chute para tuning.
- **A força vem da queda.** Toque no ápice = embaixadinha curta; da metade da tela para baixo o chute é bem mais forte e, de 80% para baixo, cada trecho vale mais que o anterior (~2600 u/s e ~130 m no fundo útil). O risco de esperar é pago pela altura.
- **A queda acelera com a altitude.** A cada 500 m de altitude de pico, o teto de queda sobe 75 u/s, de 900 até 1200, e o aviso `FASTER FALLS` marca o degrau. No limite a janela de toque ainda é ~0,125 s; o ritmo reseta a cada run.
- **A bola sobe mais na tela.** O pico do chute chega a ~14% do topo (antes ficava em ~26%); confira se o ápice continua legível e não briga com o HUD.
- **Barra de ativáveis (canto inferior esquerdo).** Leva para a run até três consumíveis equipados na loja, uma carga de cada. Toque no ícone para ativar: **Magnet** (45 s), **Power Kick/Chutão** (próximo chute a 2750 u/s), **Streak Saver** (protege o próximo whiff). **Safety Net** é passiva (salva uma queda na linha de morte), sem botão.
- **Loja e economia.** Moedas acumulam entre runs. Preços: Safety Net 125, Magnet 75, Power Kick 100, Streak Saver 60. A loja abre pelo botão no título e na tela de morte; o loadout tem 3 slots.
- **Estamina.** A barra fica no topo direito, abaixo do pause: 100, cada chute limpo custa 30, regenera 24/s. Ao esgotar, a tela fica cinza por 1,2 s e os toques não chutam — é a defesa contra ficar tocando a bola no ápice sem risco. Chutão e Aimed não gastam.
- **Obstáculos e gol.** A **barreira** de 4 jogadores quica a bola para cima e para o lado; o **breakable** rompe com chute acima de 1800 u/s; os **birds** desviam; **bumper** e **ramp** refletem. O **gol** aparece a cada 400–600 m: atravessar o vão rende 15 moedas.
- **Zoom de leitura de força.** Chutes acima de 50% encolhem só o conteúdo (bola, obstáculos, moedas, gols) até 12%, em torno do centro da tela; o campo, o fundo e o HUD ficam parados. É intencional e já foi aprovado no celular — não é bug.
- Não há tutorial de texto: a run é o tutorial. "TAP THE BALL" é a única instrução.
- `?resetSave=1` zera melhor score e moedas.
- `?debug=1` mostra chute (arco/força), posição da bola, streak, powerup e um botão de reset do save. Use só se precisar de número; o painel cobre parte da tela.
- `?ring=1` liga o anel de pontos da área de chute (tuning; oculto por padrão).
- **Não são bugs conhecidos:** desktop estreito (portrait-first), arte geométrica de placeholder, ausência de música, reiniciar pela pausa descartar a run atual, o conteúdo encolher até 12% nos chutes fortes (zoom de leitura) e a bola andar alguns pixels em direção ao centro nesse encolhimento.

## Roteiro rápido

1. **Aquecimento (2 runs):** jogue sem pensar em nada. Só sinta o chute e a queda.
2. **Ângulo e força:** toque no centro, na esquerda e na direita da bola. Compare um toque no ápice (curto), um a 80% da tela e um depois de deixar a bola cair até o fundo (alto). De 80% para baixo, cada trecho deve render mais que o anterior.
3. **Whiff:** erre o toque de propósito; note o custo (tempo, pânico, streak).
4. **Obstáculos:** identifique cada um pela silhueta/som. Tente morrer batendo em um: não deve ser possível.
5. **Rota:** busque uma trilha de moedas, atravesse uma argola, pise numa mola. Vale o desvio?
6. **Powerups:** pegue o ímã e passe perto de moedas; pegue a mira, puxe para trás e solte (estilingue: a bola sai no lado oposto). Deixe a mira expirar uma vez.
7. **Ativáveis e loja:** abra a loja no título, compre algo e equipe; na run, toque no ícone para ativar o Magnet, o Chutão e o Streak Saver. Veja a Safety Net salvar uma queda.
8. **Estamina:** faça chutes em sequência rápida até esgotar e sinta o bloqueio de 1,2 s; depois jogue no ritmo normal e veja a barra recuperar.
9. **Streak:** encadeie chutes limpos até a febre; erre um whiff e veja a quebra.

## As 6 perguntas

Dê uma nota de **1 a 5** e escreva uma frase. "1" = falhou, "5" = promessa cumprida.

### 1. O kick é gostoso?

*O que observar:* ângulo e força legíveis no primeiro minuto; o chute parece resposta ao dedo ou sorte? A diferença entre o toque no ápice (curto) e o toque no fundo (alto) é clara e recompensadora? De 80% da tela para baixo o ganho cresce a cada trecho, ou ainda parece normalizar? A metade de baixo da tela dá a sensação de "grande golpe"? Aos 500 m a queda ganha um degrau (`FASTER FALLS`): ele é perceptível sem parecer injusto? O whiff parece custo justo, não bug? O arco dá tempo de ler a queda?

Nota: ___ / 5
Comentário:

### 2. Perturbar > matar?

*O que observar:* os obstáculos geram improviso e recuperação, ou punição? Você morreu e culpou o obstáculo (não a própria queda)? Algum contato pareceu injusto/ilegível?

Nota: ___ / 5
Comentário:

### 3. Rota com propósito?

*O que observar:* argolas, molas e moedas criam decisões reais de desvio, ou são decoração? Você mudou de trajetória por causa de uma recompensa? A recompensa valeu o risco?

Nota: ___ / 5
Comentário:

### 4. Streak puxa "mais uma run"?

*O que observar:* perfect e rótulos dão vontade de encadear? Você tentou de novo por causa do streak/best? A febre parece conquistada?

Nota: ___ / 5
Comentário:

### 5. Aimed Shot é poder, não freio?

*O que observar:* a pausa de 2 s é um momento de "carta na manga" ou quebra o flow? O puxão para trás é preciso no dedo? A direção oposta (estilingue) é clara? O timeout com força média é justo? Voltar ao ritmo depois do tiro é natural?

Nota: ___ / 5
Comentário:

### 6. Magnet dá suco?

*O que observar:* puxar moedas é satisfatório? O raio/duração incentivam uma rota por moedas? Re-pegar e reiniciar o timer é claro? O ímã tem duas formas — pickup do mundo (15 s) e consumível da barra (45 s) — e as duas devem dar suco.

Nota: ___ / 5
Comentário:

## Como reportar

Classifique cada item:

| Tipo | Exemplo |
|---|---|
| **Bloqueio** | não abre, trava, perde save, input morto |
| **Bug** | "toca na bola e nada acontece", "a bola atravessa a barra", texto cortado |
| **Feel** | "o chute parece fraco", "a câmera assusta", "a mira é escorregadia" |
| **Tuning** | "muitos obstáculos", "o ímã puxa longe demais", "a febre dura pouco" |
| **Design** | "queria que a mola…", "esse obstáculo não deveria…" |

Inclua: **build no rodapé** (`F7 · …`), aparelho/navegador, passos, o que esperava e o que aconteceu. Se der, um print ou vídeo de 5 s. Para problemas de número, abra `?debug=1` e mande o valor de `KICK arc/power` e `BALL`.

## Formulário (copiar e preencher)

```text
Build:
Aparelho / navegador:
Runs jogadas:

1. Kick:            __/5  ______________________________________
2. Perturbar>matar: __/5  ______________________________________
3. Rota:            __/5  ______________________________________
4. Streak:          __/5  ______________________________________
5. Aimed Shot:      __/5  ______________________________________
6. Magnet:          __/5  ______________________________________

Melhor momento:
Pior momento:
O que você tiraria:
O que você adicionaria:
Bug bloqueante? ( ) não ( ) sim — descrição:
```

## O que este teste NÃO cobre

- Retenção de longo prazo, monetização e performance em hardware fraco.
- Publicação nos portais (Bridge/Playgama/CrazyGames), que entra depois do playtest.
- Tema/arte/áudio finais — a direção visual e sonora ainda está em aberto no GDD.
