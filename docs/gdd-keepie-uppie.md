# GDD — Keepie-Uppie

| | |
|---|---|
| **Versão** | **2.0** — consolidado em 01/01/2027 (reflete integralmente v1 + v2 `W1–W5.1` + v3 `W6–W8.2`, base `0.18.0-mvp1` · `809a007`) |
| **Status** | **Ativo e descongelado** (aprovado pelo usuário após validação da `W8.2`). Próxima etapa: revisão de powerups/consumíveis, combos de 2 powerups e polimentos pré-publicação (`W9+`). |
| **Documentos complementares** | `docs/direcao-de-arte.md` (`Golden Hour Pelada` e inventário PNG) · `docs/plano-evolucao-v3.md` (roadmap v3) · `docs/spec-tecnica-publicacao.md` (requisitos de portais HTML5) |
| **Idioma** | Documentação em **português** · Todo texto in-game **100% em inglês** |
| **Regra central** | Números marcados `[TESTE]` são parâmetros de calibração centralizados em `src/game/tuning.ts`. Decisões pendentes usam `[CONFIRMAR]` ou `[A DEFINIR]`. |

---

## 1. Visão Geral

**Elevator pitch:** Embaixadinha infinita e vertical — a bola cai, você toca diretamente nela para lançá-la para o alto, e a altitude em metros é o placar. Obstáculos perturbam e desviam a bola, nunca a matam: o show é a recuperação.

**Gênero:** arcade de skill/timing · endless vertical scroller · one-input.

**Plataformas-alvo:** mobile-first (touch) e PC (mouse), com paridade total de ponteiro único, suporte a desktop `16:9` com enquadramento limpo (`Phaser.Scale.FIT` sobre mundo lógico `540×1080`) e **zero preview de mira** no jogo base.

**Stack implementada:** TypeScript + Phaser 3 + Vite (build HTML5 puro, caminhos relativos, zero requests externos em runtime, pacote validado em `~1,65 MiB`). Lógica pura isolada em `src/core/` com suíte Vitest (537 testes) e smoke E2E em Playwright.

**Pilares de design:**
1. **O dedo é o pé.** Todo chute nasce do toque direto na bola em queda; o ponto de toque no corpo da bola define o ângulo oposto, como chutar uma bola de verdade. Mira existe apenas no powerup raro `Aimed Shot`. *(O experimento F9 de controle por linha foi rejeitado em 17/12/2026 e arquivado em `experiment/controle-linha` — toda nova mecânica deve complementar o toque, nunca substituí-lo.)*
2. **Ritmo de embaixadinha.** Só se chuta bola em queda (com pequena tolerância/buffer no ápice). Tocar no ápice gera um pulinho curto (`~0,8 s`); deixar cair até o fundo da tela entrega o grande golpe da run (`deepBonus` a partir de 80% da tela + `CLUTCH!`).
3. **Perturbar, nunca matar.** Obstáculos desviam, quicam, empurram ou estilhaçam — nenhum mata no contato. A única derrota é cruzar a linha de morte na borda inferior.
4. **Legibilidade radical.** Toda ação e evento tem feedback visual e sonoro imediato, contraste adaptativo entre capítulos claros (`C1–C3`) e escuros (`C4–C6`), e tempo de leitura antes de exigir reação.

---

## 2. Core Loop

- **Segundo-a-segundo:** a bola sobe e cai → você espera a queda e toca na bola → chute com ângulo pelo ponto de toque e força pela distância caída → atravessa gols, coleta moedas/pickups, rompe ou quica em obstáculos e paredes, acumula `Streak` e `ON FIRE!`, aciona bônus de risco (`CLUTCH!`, `VOLLEY!`, `BANK!`). Errou o toque (*whiff*)? Nenhuma punição direta além do tempo perdido (e quebra de streak, salvo `Streak Saver`).
- **Minuto-a-minuto:** a run sempre começa em `C1 STREET` (`0 m`) e atravessa 6 capítulos contínuos (`STREET → ROOFS → SKY → STRATOSPHERE → SPACE → LEGEND`) com transição visual suave, aumento de densidade e ritmo (`FASTER FALLS`). A cada **`1000 m`** em runs normais abre o **Pit-Stop Shop** com inflação progressiva para reabastecer consumíveis e retomar com saque seguro.
- **Sessão-a-sessão:** bater o recorde (`BEST` físico desenhado no mundo), completar **3 missões rotativas** para subir o **`RANK`**, gastar moedas na loja (`BOOSTS` de consumíveis + `GEAR` com 7 bolas e 5 rastros) e disputar o **Desafio Diário (`DAILY`)** determinístico com modificador diário.

---

## 3. Mecânicas e Sistemas

### 3.1 Controle base (Toque direto)
- **Entrada:** toque/click na bola em queda (`touchRadius: 75 u`, `apexTolerance: 120 u/s`, `apexBufferMs: 160 ms`).
- **Ângulo:** distância horizontal do toque ao centro (`angleRadius: 75 u`, `angleDeadZone: 6 u`, `angleCurve: 0.8`, `maxLateral: 0.75`). Tocar à esquerda lança para a direita; centro lança reto. Seta discreta pós-chute (`~170 ms`) e marca de toque (`180 ms`) confirmam onde o jogador bateu sem criar preview.
- **Força:** escala pela distância caída desde o ápice (`minSpeed: 500`, `maxSpeed: 2200` em `fullPowerDrop: 850 u`, `powerCurve: 0.7`). De 80% da tela para baixo (`deepStartDrop: 626` → `deepFullDrop: 872 u`), soma `deepBonus: +400 u/s` (`deepPowerCurve: 1.3`), chegando a `2600 u/s` (`2660` no Perfect).
- **Perfect Touch:** janela central (`perfectWindow: 0.22`) soma `+60 u/s` (`+90` com `Sweet Spot`) e feedback dedicado.
- **Whiff:** toque fora da bola não chuta nem drena estamina; quebra o streak se não houver `Streak Saver` armado.

### 3.2 Câmera, espaço, ritmo e linha de morte
- **Câmera catraca:** sobe com a bola (`ratchetAt: 0.22`, `maxTop: 0.14`, `followSpeed: 6`) e nunca desce.
- **Zoom de força no conteúdo:** câmera permanece sempre em `1`; chutes acima de `50%` de força encolhem apenas o conteúdo de gameplay até `12%` (`escala 0.88`), ancorado no centro da tela (`contentAnchor(cameraY, scale)`), abrindo na subida (`zoomOpenSpeed: 8`) e fechando a partir do ápice (`zoomCloseSpeed: 4.5`).
- **Paredes laterais:** quique com `wallRestitution: 0.8` (amortece pinball infinito); não quebra streak.
- **Ritmo progressivo (`FASTER FALLS`):** gravidade `1300 u/s²`; teto de queda começa em `900 u/s` e sobe `+75 u/s` a cada `800 m` até `1200 u/s`.
- **Linha de morte:** linha + glow coral/âmbar pulsante na borda inferior que intensifica abaixo de `70%` da tela. Prioridade ao cruzar a borda inferior: **`BOUNCE FLOOR` > `SAFETY NET` > morte**.

### 3.3 Estamina e Safeguard de Emergência
Evita farm infinito de toques curtos no topo da tela sem punir recuperações no fundo:
- Capacidade `100`, custo `30` por chute válido, recarga `24/s`, recuperação pós-exaustão `1200 ms` (tela dessaturada + `EXHAUSTED`).
- **Safeguard de emergência:** quando a bola está abaixo de **`70%` da tela** (`emergencySaveRatio: 0.7`), chutes **nunca** são bloqueados por exaustão.
- `Aimed Shot`, whiffs e toques bloqueados não gastam estamina.

### 3.4 Streak, Fever (`ON FIRE!`) e Bônus de Estilo
- **Streak:** chutes limpos consecutivos ativam rótulos escalonados (`NICE` em 3, `GREAT` em 6, `ON FIRE!` em 10) e somam `+0,5%` de velocidade por chute até `+5%` (não altera `Power Kick` nem `Aimed Shot`).
- **Fever (`ON FIRE!`):** dura `8 s`, aplica `×2` nas moedas (acumula multiplicativamente com `Coin Doubler`), quebra breakables comuns em qualquer velocidade, exibe rastro quente em 3 tons, aura dupla e vinheta âmbar.
- **`CLUTCH!`:** chute válido nos últimos 20% da tela (`y >= 80%`) em queda → `+1` moeda (`×2` no Fever, `×3` no `MEGA CLUTCH`), `+25 ms` de hit-stop, pulso coral/âmbar e burst de faíscas.
- **`VOLLEY!` e `BANK!`:** chute válido em até `900 ms` após rebote em obstáculo (`VOLLEY!`, `+2` moedas) ou parede (`BANK!`, `+1` moeda). Prioridade: `VOLLEY > BANK`.

### 3.5 Capítulos (Progressão B — Endless Contínuo)
Toda run começa em `C1 STREET` (`0 m`). As transições visuais e de mix fazem interpolação suave em `±60 m` da fronteira, com medalhas (`BRONZE / SILVER / GOLD`) por capítulo:

| Cap. | Nome | Faixa (m) | Passo Obst. | Passo Inter. | Meta Moedas | Meta Perfect | Identidade Visual |
|---:|---|---:|---:|---:|---:|---:|---|
| 1 | `STREET` | `0 – 800` | `80 m` | `70 m` | 35 | 5 | Fim de tarde dourado/pêssego, skyline lateral, postes, fios e pipas |
| 2 | `ROOFS` | `800 – 1600` | `72 m` | `62 m` | 70 | 10 | Pôr do sol terracota/coral, telhados/caixas d'água (skyline sai em `~1600 m`) |
| 3 | `SKY` | `1600 – 2400` | `62 m` | `54 m` | 100 | 15 | Céu turquesa aberto, nuvens quentes iluminadas |
| 4 | `STRATOSPHERE` | `2400 – 3500` | `48 m` | `44 m` | 140 | 22 | Índigo crepuscular, nuvens finas, estrelas e lua |
| 5 | `SPACE` | `3500 – 5000` | `35 m` | `36 m` | 200 | 30 | Azul-noite profundo, planeta anelado, satélite, brilho violeta/âmbar |
| 6 | `LEGEND` | `5000+` | `35 m` | `34 m` | — | — | Cosmos abissal dourado/laranja com poeira estelar (infinito) |

### 3.6 Obstáculos (Perturbam, nunca matam)
Resolvedor puro `src/core/spawn-layout.ts` impede sobreposição entre obstáculos, interativos e gols (folga `12 u`).

| Obstáculo | Comportamento | Variantes |
|---|---|---|
| **Barrier** | Barreira de jogadores de falta (`2/3/4/5` corpos PNG alternados A/B). Quica a bola para cima (`minLift: 620`, `restitution: 0.72`) e para o lado (`300–520 u/s`) com flinch. | 2, 3, 4 ou 5 jogadores |
| **Breakable** | Plataforma horizontal `~5:1` em PNG: bola rápida estilhaça e atravessa; lenta desvia. | `wood` (`1800 u/s`), `metal` reforçado (`2400 u/s`, `+3` moedas), `vault` cofre dourado (`1500 u/s`, `+4` moedas) |
| **Birds / Flock** | Pássaros PNG cruzam horizontalmente em voo individual ou bando em V (4 ou 6). Contato desvia levemente (`260 u/s`), dispara SFX `birdHit`, cambalhota e burst de 4–6 penas. | Bando grande (6), mergulhador (`dive`) |
| **Bumper** | Almofada circular PNG (`r: 34 u`, `restitution: 0.9`) com reflexão radial. | Fixo ou móvel horizontal |
| **Ramp** | Barra diagonal (`35°`, `restitution: 0.95`) que reflete lateralmente. | Simples ou dupla (`rampDouble`) |
| **Wind** | Zona vertical (`120×320 u`) que aplica empuxo lateral (`520 u/s²`) a partir de `C3`. | Direita / Esquerda |
| **Cloud** | Nuvem macia (`150×64 u`) com dreno lateral (`0.55×`) e leve sustentação (`-120`) a partir de `C3`. | — |
| **Shutter** | Barra móvel cíclica (`period: 2400 ms`) a partir de `C4`. | — |
| **Well** | Poço gravitacional (`r: 56 u`, `pull: 900`) a partir de `C5`. | — |

### 3.7 Interativos e Goal
- **Coins:** padrões rígidos (`trail`, `row`, `square`, `zigzag`, `diamond`, `star`) com sprites PNG (`coin`, `coin_special`). A partir de `400 m`, cada conjunto contém 1 **moeda especial** (`+5` moedas, `+10` no Fever).
- **Springs:** trampolim PNG (`spring`) que lança a bola a `2850 u/s` sem gastar chute; variante diagonal (`30%`) lança a `(±1200, -2400)`.
- **Goal (Trave):** set piece a cada `400–600 m` (primeiro em `300 m`). Postes rígidos + travessão sensor. Atravessar o vão dá `GOAL!` + `15` moedas (variante estreita `120 u` dá `25`). Após o gol, perde colisão e esmaece para não atrapalhar a queda.

### 3.8 Powerups do Mundo (Pickups)
Spawnam em medalhões hexagonais PNG `128×128` (`public/assets/sprites/pickup_*.png`):

| Powerup | Duração / Carga | Efeito |
|---|---|---|
| **Aimed Shot** | Armado sem prazo (1 uso) | Próximo toque congela o tempo e abre estilingue em 2 estágios (`3 s` ao arrastar + botão `FIRE`), disparando sempre com força cheia (`100%`, `3300 u/s`). Não gasta estamina. |
| **Magnet** | `15 s` | Atrai e fisga (*latch*) todas as moedas no raio (`210 u`) a `max(1400, ballSpeed × 1.2)`, com captura garantida em `72 u`. Não encurta um Magnet de `45 s` do consumível. |
| **Bounce Floor** | `8 s` | Ativa piso elástico pulsante na borda inferior; cruzar a linha de morte quica a bola para cima (`1850 u/s`) sem gastar `SAFETY NET`. *(Substituiu o antigo `Shield` na `W8.2`.)* |
| **Sweet Spot** | `10 s` | Amplia a janela do Perfect (`×1.8`) e o bônus de velocidade (`×1.5`, `60 → 90 u/s`), mostrando ponto alvo discreto na bola. |
| **Feather** | `5 s` | Reduz o teto de queda para `0.7×` (mais tempo de leitura e controle). |

### 3.9 Loja (`BOOSTS` / `GEAR`), Consumíveis e Pit-Stop (`1000 m`)
- **Arquitetura de slots:** **passivos** (`SAFETY NET`, `COIN DOUBLER`) ficam fora da barra de toque e disparam automaticamente (1 carga por run); os **3 slots da barra inferior esquerda** são exclusivos para **ativáveis** (sem duplicatas, 1 carga por tipo por run, gasto no toque).
- **7 Consumíveis (`public/assets/icons/`):**

| Consumível | Tipo | Preço Base | Efeito |
|---|---|---:|---|
| `SAFETY NET` | Passivo | `125` | Salva a bola 1× na linha de morte (`+180 u`, impulso `1500 u/s`). Prioridade abaixo de `BOUNCE FLOOR`. |
| `COIN DOUBLER` | Passivo | `110` | Dobra todas as moedas coletadas até o próximo checkpoint de `1000 m` (acumula com Fever). |
| `MAGNET` | Ativável | `75` | Ativa Magnet forte por **`45 s`**. |
| `POWER KICK` | Ativável | `100` | Arma o próximo chute válido para `3025 u/s` (`BANGER!`, `+60` no Perfect). |
| `STREAK SAVER` | Ativável | `60` | Protege o streak contra o próximo whiff. |
| `FEVER SHOT` | Ativável | `140` | Dispara `ON FIRE!` imediatamente por `8 s` (`×2` moedas + quebra breakables comuns). |
| `SLOW FALL` | Ativável | `70` | Reduz o teto de queda para `0.7×` por `15 s`. |

- **Pit-Stop Shop (`1000 m`):** em runs normais (desabilitado no `DAILY`), ao cruzar cada marco de `1000 m` a run pausa, credita imediatamente as moedas coletadas na carteira e abre o `PIT STOP SHOP` com inflação progressiva por visita: **`×1.25 / ×1.5 / ×1.8 / ×2.1 / ×2.5`** (`+0.4` a cada `+1000 m` seguintes, arredondado para múltiplos de 5; volta a `×1.0` fora da run). Ao clicar `CONTINUE`, a bola retoma em queda suave (`serveGravityScale`) até o primeiro toque (`TAP TO RESUME`).
- **Resumo financeiro no `GAME OVER`:** exibe `+EARNED · -SPENT` e `NET · BANK` sempre que houve compras no Pit-Stop.
- **Cosméticos (`GEAR` — compra permanente):**
  - **7 Bolas:** `CLASSIC` (grátis, procedural), `STREET BEAT` (200), `GOLDEN SUNSET` (350), `FIREBALL` (500), `RETRO 70S` (650), `COSMIC ORB` (900), `LEGEND GOLD` (1500).
  - **5 Rastros procedurais:** `CLASSIC` (grátis), `CHALK DUST` (150), `SPARKS` (300), `SUNSET RIBBON` (450), `STARDUST` (700).

### 3.10 Metajogo: Missões, Rank e Desafio Diário (`DAILY`)
- **Missões & Rank:** 3 missões rotativas ativas simultaneamente (altitude, moedas, streaks, perfects, gols, breakables, clutch, etc.). Cada missão concluída concede moedas + XP (`100 XP` por `RANK`) e gira imediatamente na próxima run.
- **Desafio Diário (`DAILY`):** seed determinística pela data local (`YYYY-MM-DD`, zero backend), rotação cíclica de 5 modificadores (`LOW GRAVITY`, `GLASS WORLD`, `DOUBLE GOALS`, `MEGA CLUTCH`, `TURBO FALLS`), Pit-Stop desabilitado e botão `COPY SCORE` para compartilhamento no `GAME OVER`.

---

## 4. Direção de Arte e Áudio

- **Estilo oficial (`Golden Hour Pelada`):** ilustração flat-shaded de fim de tarde brasileiro com contornos azul-marinho escuro (`#13233A`), centro de jogo sempre limpo e silhuetas laterais progressivas por capítulo. Detalhes de paleta e inventário completo de 32 PNGs in-game + 3 capas em `store/` vivem em `docs/direcao-de-arte.md`.
- **Pipeline híbrido:** PNGs RGBA curados para identidade (bolas, ícones, props, sprites de obstáculos/coletáveis/pickups) com fallback procedural automático + efeitos dinâmicos procedurais no Phaser (partículas, penas, estilhaços, rastros, auras, linha de morte, `CLUTCH!`, HUD adaptativo).
- **Áudio:** Web Audio procedural (zero arquivos WAV/MP3 pesados), com vocabulário completo de SFX (chute escalado por força/streak, `birdHit`, quiques, estilhaços, moedas em escala pentatônica crescente, `GOAL!`, `CLUTCH!`, `ON FIRE!`, UI) e controle de mute persistido.

---

## 5. Estado de Evolução e Próximas Frentes

| Fase / Versão | Escopo Entregue | Status |
|---|---|---|
| **v1 (`0.1–0.12.0`)** | Core de toque, física, obstáculos, capítulos, estamina, zoom no conteúdo, rotação da bola | Concluída |
| **v2 (`W1–W5.1`, `0.13–0.14.1`)** | HUD adaptativo, inglês 100%, `CLUTCH!`/`VOLLEY!`/`BANK!`, Fever, linha `BEST`, Missões/`RANK`, `GAME OVER`, `BOOSTS`/`GEAR` (6 bolas PNG + 5 rastros), `DAILY`, skyline `C1–C2`, pipas, linha de morte, desktop `16:9`, 3 capas `store/` | Concluída |
| **v3 (`W6–W8.2`, `0.15–0.18.0`)** | Pássaros (`birdHit` + penas), Magnet turbinado com fisgada, início único em `C1`, cenários espaçados (`800–5000 m`), Pit-Stop `1000 m` com inflação, 3 novos consumíveis + 7 ícones PNG, 14 sprites `Golden Hour Pelada`, `Aimed Shot` 100%, `Goal` pós-gol, `BOUNCE FLOOR` no lugar de `Shield` | Concluída (`809a007`) |
| **Próximo (`W9+`)** | Revisão geral de powerups/consumíveis + **combos de 2 powerups**, transição suave no checkpoint, anti-serrilhado nos sprites arredondados (moedas/PC), ajuste de espaçamento e anti-loop na barreira | **Em planejamento** |
| **Publicação** | `itch.io` → `GameFlare` → `Playgama` (`PlatformService` + Bridge local) → `CrazyGames Basic` (`docs/spec-tecnica-publicacao.md`) | Aguardando fechamento dos ajustes pré-publicação |

### Fronteiras abertas (`[A DEFINIR]`)
- **Combos de 2 powerups simultâneos:** design de sinergias quando o jogador acumula 2 powerups diferentes na fase.
- **Novo powerup de moedas:** powerup que spawna moedas extras no caminho da bola por `3–5 s`.
- **Save de emergência na morte:** ideia anotada para teste futuro (pagar moedas da run/banco na hora da morte), a comparar com o Pit-Stop.
