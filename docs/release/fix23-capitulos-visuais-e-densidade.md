# fix23 — Capítulos, identidade visual e densidade (F8 · 0.12.0-mvp1)

| | |
|---|---|
| **Build** | `0.12.0-mvp1` · F8 |
| **Data** | 29/11/2026 |
| **Base** | `0.11.1-mvp1` |
| **Status** | Implementado; **aguardando teste no celular** |
| **Docs** | `docs/conteudo-capitulos.md` · GDD §7 |

## O que mudou

### Capítulos B — dentro do endless

- Cinco capítulos + Lenda: **RUA** 0–250 m, **TELHADOS** 250–500, **CÉU** 500–1000, **ESTRATOSFERA** 1000–1500, **ESPAÇO** 1500–2000, **LENDA** 2000+.
- A run **não para** na meta: ao cruzar o goal, `CHAPTER COMPLETE` + medalha + banner do próximo; o endless continua.
- HUD de capítulo no topo (nome + barra até a meta), banner curto de entrada/conclusão, sem pausar input.
- Medalhas por capítulo (bronze = chegar; prata = meta + moedas; ouro = meta + moedas + perfects) e melhor altitude por capítulo no save.
- Título mostra o capítulo mais alto alcançado e a medalha; a tela de morte mostra o capítulo e as medalhas da run.

### Identidade visual e transição

- Cada capítulo tem céu, arquibancada, paredes, grid, nuvens/estrelas, sol/lua/planeta e cor de destaque próprios.
- A transição é **contínua**: a paleta mistura numa faixa de 60 m em torno da fronteira (ex.: 190–310 m entre RUA e TELHADOS), enquanto o conteúdo novo também entra suavemente no mix. Não há corte seco.
- C1 sol quente; C2 pôr do sol; C3 céu claro clássico; C4 crepúsculo com estrelas; C5 espaço com planeta; Lenda escuro.
- O HUD mantém o scrim claro e texto escuro em todos os capítulos; os chips de powerup ganharam fundo mais opaco para ler no escuro.

### Densidade

- Passo de obstáculos **80 m no C1 → 35 m no C5/Lenda**, com gradiente dentro de cada capítulo (antes 200→110 m).
- Passo de interativos **70 → 34 m**.
- **Piso de densidade**: se a faixa visível não tem obstáculo, interativo nem gol, uma trilha de 5 moedas é injetada na tela. Corrige o "pior momento" do playtest (tela vazia).

### Elementos novos (primeira passada, todos aprovados)

- **Obstáculos:** barreira de 2/3/5 jogadores; breakable reforçado; cofre/piñata; bando maior; pássaro mergulhador; bumper móvel; ramp dupla; rajada de vento; nuvem macia; shutter rítmico; poço gravitacional.
- **Interativos/powerups:** pena (queda lenta, 5 s); mola diagonal (45°); goal estreito (vão 120, +25 moedas).
- **Sistemas:** capítulos/metas/medalhas (acima). O desafio diário e as skins ficam para a próxima leva (não entraram nesta build).

### Ajustes do playtest

- **Aimed Shot em dois estágios:** 1º toque arma/congela; soltar não dispara; arrastar inicia a janela de 3 s; 2º toque no FIRE dispara; timeout auto-dispara com a força média se necessário. Teto do Aimed 3000→3300.
- **Chutão:** 2750→3025 (Perfect soma +60; passa da mola, `[TESTE]`).
- **Ímã confiável:** lead do alvo + captura garantida dentro de 52 u; a bola rápida não deixa a moeda para trás.
- **Assist de direção:** raio do ângulo 60→75, zona morta de 6 u, curva 0,8 e seta curta no sentido do chute (feedback pós-ação, sem preview).
- **Visual do streak:** barra de 10 pips com marcos em 3/6/10, além do texto `STREAK N · TIER · +x%`.
- **Argolas removidas** do spawn; o peso foi redistribuído entre mola/ímã/mira/escudo/sweet/pena.

## Números

- **237 testes** em 17 arquivos (`npm test`), typecheck limpo.
- **Smoke E2E 14/14** em 390×844, local, zero erro de console.
- Build de produção ok (aviso de chunk > 500 kB pré-existente).
- Pacote: rodar `npm run package` antes de enviar a portal.

## Como testar

- https://rigato.github.io/keepie-uppie/ — confira o rodapé `F8 · 0.12.0-mvp1 · <sha>`.
- `?resetSave=1` zera o save; `?debug=1` mostra os números; `?ring=1` liga o anel de chute.
- O que observar:
  - a transição de RUA → TELHADOS (190–310 m) e as seguintes: a cor muda suave, sem corte?
  - a tela fica vazia em algum trecho? O piso entrou?
  - os elementos novos: quais funcionam, quais confundem, quais remover?
  - a mira em dois estágios: o FIRE é claro? O timer no arrasto é justo?
  - a barra de streak: dá para entender o próximo marco?
  - o ímã pega todas as moedas com a bola rápida?

## Limites conhecidos

- Nomes/paletas dos capítulos são de trabalho (o tema final continua `[A DEFINIR]`).
- Desafio diário e skins não entraram nesta build.
- Os elementos novos são a primeira passada; a densidade e a mistura ainda precisam do teste no celular.
- A transição visual usa a mesma janela de 60 m da introdução do mix; o `F8` inicial é o rótulo desta fase.
