/**
 * TODOS os números de calibração vivem aqui. Nenhum outro arquivo pode hardcodar
 * valor de gameplay. Os valores marcados `[TESTE]` são pontos de partida do GDD.
 */
export const TUNING = {
  world: {
    width: 540,
    height: 1080,
    wallWidth: 14,
  },

  /**
   * Capítulos do modo endless (decisão B, 29/11/2026). A run não para no fim
   * de um capítulo: a meta é um marco, com medalha e banner. `step` é a
   * distância entre obstáculos; `interactiveStep`, entre interativos. Os passos
   * crescem/encolhem suavemente dentro do capítulo (ver core/chapters.ts).
   * Nomes e números são `[TESTE]`.
   */
  chapters: [
    // W7 / B7.1: novos marcos aprovados (800/1600/2400/3500/5000).
    // coinGoal/perfectGoal recalibrados proporcionalmente à nova escala. [TESTE]
    { id: 1, name: 'STREET', start: 0, goal: 800, obstacleStep: 80, interactiveStep: 70, coinGoal: 35, perfectGoal: 5 },
    { id: 2, name: 'ROOFS', start: 800, goal: 1600, obstacleStep: 72, interactiveStep: 62, coinGoal: 70, perfectGoal: 10 },
    { id: 3, name: 'SKY', start: 1600, goal: 2400, obstacleStep: 62, interactiveStep: 54, coinGoal: 100, perfectGoal: 15 },
    { id: 4, name: 'STRATOSPHERE', start: 2400, goal: 3500, obstacleStep: 48, interactiveStep: 44, coinGoal: 140, perfectGoal: 22 },
    { id: 5, name: 'SPACE', start: 3500, goal: 5000, obstacleStep: 35, interactiveStep: 36, coinGoal: 200, perfectGoal: 30 },
    { id: 6, name: 'LEGEND', start: 5000, goal: Number.POSITIVE_INFINITY, obstacleStep: 35, interactiveStep: 34, coinGoal: 0, perfectGoal: 0 },
  ],

  /** Transição visual entre capítulos: meia-largura da mistura, em metros. */
  chapter: {
    blendMeters: 60,
  },

  /**
   * Missões rotativas e Rank (Onda 3 / B3.1). O XP de cada missão é igual à
   * sua recompensa em moedas (`reward` em core/missions.ts). [TESTE]
   */
  missions: {
    xpPerRank: 100,
    slotCount: 3,
    /** Seed determinística do save novo (PRNG puro, sem Math.random). */
    defaultSeed: 1337,
    /** Duração do popup MISSION CLEAR! em jogo (ms). [TESTE] */
    clearPopupMs: 1600,
  },

  ball: {
    radius: 30,
    /**
     * Rotação visual (não muda a física): a rolagem é `vx / raio × fator`,
     * com teto em `spinMax`. 0.42 dá ~1,5 volta/s num chute lateral médio e
     * evita que o padrão vire um borrão nos chutes fortes. [TESTE]
     */
    spinRollFactor: 0.42,
    /** Teto da rolagem visual em rad/s (~2,9 voltas/s). [TESTE] */
    spinMax: 18,
    /**
     * Giro residual do chute a força cheia (rad/s). É somado à rolagem e
     * decai durante o voo; o toque central sai em backspin. [TESTE]
     */
    spinKick: 5.5,
    /** Peso do backspin no toque central, em fração do giro lateral máximo. [TESTE] */
    spinBackspin: 0.65,
    /** Decaimento exponencial do giro residual do chute (1/s). [TESTE] */
    spinDamping: 0.8,
    /** Giro decorativo da bola do título (rad/s): ~16 s por volta. [TESTE] */
    titleSpin: 0.4,
  },

  physics: {
    /** Queda mais flutuante: o arco normal cabe em 1.5–2.5 s sem virar projétil. */
    gravity: 1300, // u/s²
    /**
     * Quique nas paredes laterais. Abaixo de 1, cada quique devolve a bola
     * mais devagar: evita o efeito pinball de uma bola quase horizontal
     * quicando sem parar entre as bordas. [TESTE]
     */
    wallRestitution: 0.8,
    /** Quantos unidades de mundo equivalem a 1 metro de altitude. */
    pxPerMeter: 20,
    /**
     * Teto inicial de queda: a bola acelera só até aqui e depois cai em
     * velocidade constante. É o que mantém a janela de toque humana mesmo sem
     * mirar. A partir de `difficulty.stageMeters` este teto sobe em degraus.
     */
    maxFallSpeed: 900,
  },

  difficulty: {
    /**
     * Dificuldade por ritmo: a cada 800 m de altitude de pico (W7 / B7.1,
     * antes 500), o teto de queda sobe um degrau de 75 u/s. Começa nos 900
     * aprovados e chega a 1200 no topo da curva (a partir de 3200 m). [TESTE]
     */
    stageMeters: 800,
    fallSpeedStep: 75,
    /**
     * Limite do teto de queda. Com 1200 u/s a janela de toque ainda fica em
     * ~0,125 s (7 frames a 60 fps), contra 0,167 s na base — o mínimo que
     * mantém o chute de reflexo jogável no celular. [TESTE]
     */
    fallSpeedLimit: 1200,
  },

  kick: {
    /**
     * Piso: toque no ápice é um pulinho curto (~0.8 s de arco, ~5 m de
     * ganho). O risco de esperar a queda é o que paga a altura; tocar cedo
     * não pode render o mesmo que tocar no fundo. [TESTE]
     */
    minSpeed: 500,
    /**
     * Teto da curva-base: queda cheia, arco de ~3.4 s. A partir de 80% da tela
     * o boost profundo soma por cima deste teto (até `deepBonus`). [TESTE]
     */
    maxSpeed: 2200,
    /**
     * Queda (u) desde o ápice em que a curva-base satura. A velocidade de
     * queda tem teto em `physics.maxFallSpeed`, então é a distância caída que
     * continua recompensando quem espera. Com a catraca em 22%, a queda útil
     * até a linha de morte é ~872 u: 850 é quase o fundo. [TESTE]
     */
    fullPowerDrop: 850,
    /**
     * Expoente da curva-base (<1). Entrega boa parte da força cedo e ainda
     * cresce até 80%; é o trecho aprovado na 0.1.8 e não muda aqui. [TESTE]
     */
    powerCurve: 0.7,
    /**
     * Segundo estágio do fundo: de 80% da tela (626 u com o ápice em 22%) até
     * a linha de morte (872 u), a força ganha um boost com ganho marginal
     * crescente. Sem isso, cada trecho abaixo de 60–70% rendia menos que o
     * anterior e o fundo parecia "normalizado". A faixa até 80% não muda. [TESTE]
     */
    deepStartDrop: 626,
    deepFullDrop: 872,
    /**
     * Velocidade somada no fundo útil, acima do teto da curva-base. O chute no
     * fundo chega a 2600 u/s (2660 no perfect) e vira o grande golpe da run. [TESTE]
     */
    deepBonus: 400,
    /** Expoente do boost profundo (>1): o ganho cresce a cada trecho do fundo. [TESTE] */
    deepPowerCurve: 1.3,
    /** Componente lateral máxima no toque na borda. */
    maxLateral: 0.75,
    /** Janela central para o Perfect Touch, em fração do raio de ângulo. [TESTE] */
    perfectWindow: 0.22,
    /**
     * Área de toque generosa: acertar a bola é fácil mesmo com o dedo em
     * movimento. O ângulo usa `angleRadius`, não esta área.
     */
    touchRadius: 75,
    /**
     * Área que define o ângulo. Subiu de 60 para 75 em 29/11/2026 para o
     * direcionamento lateral ficar mais fácil de executar (playtest 2/5).
     */
    angleRadius: 75,
    /** Zona morta central: toques até 6 u do centro saem retos. */
    angleDeadZone: 6,
    /**
     * Curva do ângulo (<1): amplia os toques levemente laterais para o lado
     * responder antes, sem mudar o máximo de 60° na borda.
     */
    angleCurve: 0.8,
    /** Tolera toque perto do ápice (vy levemente negativa) em vez de exigir queda pura. */
    apexTolerance: 120,
    /** Guarda um toque que chega pouco antes do ápice e dispara quando a bola fica chutável. */
    apexBufferMs: 160,
    /** Anel (de pontos) que comunica a área de toque; ferramenta de tuning, oculta por padrão. */
    ringRadius: 75,
  },

  camera: {
    /**
     * Linha de espera da catraca: a bola pode subir visivelmente até esta
     * fração da tela antes de a câmera começar a segui-la. Subiu de 34% para
     * 22% junto com `maxTop`: o ápice inteiro fica ~130 u mais alto na tela.
     */
    ratchetAt: 0.22,
    /** Velocidade de acompanhamento (lerp por segundo); menor = mais atraso. */
    followSpeed: 6,
    /**
     * A bola nunca sai acima desta fração do topo. 14% deixa o ápice logo
     * abaixo do HUD (a bola ainda cabe inteira) e é bem mais alto que os 26%
     * da 0.1.7 — é o teto visual da recompensa da queda.
     */
    maxTop: 0.14,
    /**
     * Força mínima para o chute puxar a câmera para trás. Abaixo disso o toque
     * é uma embaixadinha comum e a câmera não pisca. [TESTE]
     */
    kickZoomThreshold: 0.5,
    /**
     * Recuo máximo no chute cheio (12%). A câmera fica em 1: só o conteúdo de
     * gameplay encolhe em torno da bola, então o campo inteiro continua no
     * lugar. A bola cai de 36 para ~31,7 px — visível no miolo da tela. [TESTE]
     */
    kickZoomMax: 0.12,
    /** [TESTE] Velocidade exponencial de abertura no chute (1/s): abre rápido. */
    zoomOpenSpeed: 8,
    /** [TESTE] Velocidade de fechamento no ápice (1/s): fecha em ~0,6–0,9 s. */
    zoomCloseSpeed: 4.5,
  },

  run: {
    /** Tempo entre a morte e a tela de fim. */
    deathDelayMs: 900,
    /** Altura de spawn inicial da bola (a partir do topo). */
    spawnY: 220,
    /** Gravidade reduzida antes do primeiro chute: janela justa de entrada. */
    serveGravityScale: 0.6,
  },

  perfect: {
    /**
     * Bônus de velocidade do Perfect Touch (u/s), somado depois da curva de
     * queda. É pequeno e pode passar um pouco do teto normal: o perfect
     * premia a mira sem substituir o timing. [TESTE]
     */
    speedBonus: 60,
  },

  obstacle: {
    /**
     * Barreira de jogadores de falta: hitbox honesta com os quatro corpos
     * lado a lado. W9.1 / B9.1.1: largura compactada para 4 × 31 (124), para
     * abrir corredores de passe sem diminuir os sprites dos jogadores
     * (`barrierSpriteWidth`). [TESTE]
     */
    barrierWidth: 124,
    barrierHeight: 32,
    /**
     * Quique da barreira: a bola sempre sai para cima e para um dos lados.
     * `restitution` escala a velocidade de entrada (com piso em `minLift`);
     * `sideKick` + `sideCarry` definem a saída lateral, limitada por `maxSide`.
     * [TESTE]
     */
    barrierRestitution: 0.72,
    barrierMinLift: 620,
    barrierSideKick: 300,
    barrierSideCarry: 0.12,
    barrierMaxSide: 520,
    /**
     * Variabilidade do quique da barreira (W9.1 / B9.1.1): `liftJitter` e
     * `sideJitter` são frações (±) sobre lift/saída lateral para evitar padrão
     * repetitivo. `antiLoopWindowMs` é a janela em que dois quiques na mesma
     * barreira disparam `antiLoopLiftBoost` (+12% no lift) para quebrar loop.
     * [TESTE]
     */
    barrierLiftJitter: 0.07,
    barrierSideJitter: 0.12,
    barrierAntiLoopWindowMs: 1800,
    barrierAntiLoopLiftBoost: 0.12,
    breakableWidth: 106,
    breakableHeight: 21,
    /** Velocidade mínima para romper o breakable (recalibrada com a nova faixa de chute). [TESTE] */
    breakSpeed: 1800,
    birdWidth: 37,
    birdHeight: 21,
    birdRadius: 11,
    birdSpeed: 240,
    flockSize: 4,
    flockDurationMs: 3600,
    birdDeflect: 260,
    /**
     * Visual do pássaro PNG (Onda 5 / B5.1): folga das asas em relação à
     * hitbox e batida sutil (inclinação/squash/deslocamento por período).
     */
    birdVisual: {
      widthFactor: 1.32,
      heightFactor: 2.2,
      flapAngleRad: 0.085,
      flapSquashX: 0.035,
      flapSquashY: 0.055,
      flapBobPx: 1.2,
      flapPeriodMs: 420,
    },
    /** Bumper: almofada circular que reflete a bola na direção radial. [TESTE] */
    bumperRadius: 34,
    bumperRestitution: 0.9,
    bumperCooldownMs: 350,
    /** Ramp: barra diagonal; ângulo em graus e espessura. [TESTE] */
    rampWidth: 120,
    rampHeight: 14,
    rampAngleDeg: 35,
    rampRestitution: 0.95,
    /** Ramp dupla (V/X): caixa e separação das duas barras. */
    rampDoubleWidth: 200,
    rampDoubleHeight: 150,
    rampDoubleGap: 26,
    /**
     * Barreira variável: passo de hitbox por jogador (2/3/4/5). W9.1: 31
     * (4 × 31 = 124) para corredores mais generosos. [TESTE]
     */
    barrierUnitWidth: 31,
    /**
     * Largura visual do sprite de cada jogador da barreira, desacoplada do
     * passo de hitbox (`barrierUnitWidth`) para manter os jogadores do mesmo
     * tamanho de antes. [TESTE]
     */
    barrierSpriteWidth: 38,
    /** Breakable reforçado: exige chute de fundo/Chutão/Aimed para romper. */
    reinforcedBreakSpeed: 2400,
    reinforcedCoins: 3,
    /** Cofre/piñata: rompe mais fácil e entrega moedas. */
    vaultBreakSpeed: 1500,
    vaultCoins: 4,
    /** Bando maior e pássaro mergulhador. */
    flockLargeSize: 6,
    diveSpeed: 120,
    /** Bumper móvel. */
    bumperMoveAmplitude: 60,
    bumperMoveSpeed: 1.15,
    /** Rajada de vento: zona vertical que empurra para o lado. */
    windWidth: 120,
    windHeight: 320,
    windForce: 520,
    /** Nuvem macia: dreno lateral + empurrãozinho para cima. */
    cloudWidth: 150,
    cloudHeight: 64,
    cloudDampFactor: 0.55,
    cloudLift: -120,
    /** Shutter: barra que sobe/desce em ciclo; fechada, quica. */
    shutterWidth: 170,
    shutterHeight: 22,
    shutterPeriodMs: 2400,
    shutterTravel: 150,
    /** Poço gravitacional do C5. */
    wellWidth: 112,
    wellHeight: 112,
    wellRadius: 56,
    wellPull: 900,
    /** Evita múltiplos contatos do mesmo obstáculo no mesmo toque. */
    contactCooldownMs: 120,
    /** Obstáculos abaixo desta margem da câmera são descartados. */
    despawnMargin: 260,
  },

  spawn: {
    /** Primeiro evento só depois de o jogador começar a subir. */
    firstAtMeters: 28,
    /** Obstáculo nasce acima do topo da câmera. */
    aboveTop: 150,
    jitterY: 120,
    /** Corredor livre em torno do x da bola ao escolher a posição. */
    safeXGap: 110,
    edgeMargin: 26,
    maxPerUpdate: 3,
    /** Faixa (dentro da tela) onde o bando entra. */
    birdBandTop: 140,
    birdBandHeight: 180,
    /**
     * Folga da caixa de layout do bando: a formação em V espalha companheiros
     * ~18 u em x (atrás do líder) e em y (asas/fileiras). [TESTE]
     */
    birdFlockSpread: 18,
    /**
     * Folga mínima entre retângulos de spawn (borda a borda) e limites de
     * tentativas do layout. 16 laterais + 4 recuos verticais dão espaço
     * suficiente sem custo perceptível por frame. [TESTE]
     */
    overlapGap: 12,
    placementAttempts: 16,
    placementLevels: 4,
    /**
     * Âncoras do mix de obstáculos, interpoladas com smoothstep entre as
     * vizinhas (sem faixas com degrau). Ordem dos pesos:
     * [barrier, breakable, bird, bumper, ramp]. Cada âncora soma 100.
     * Bumper/ramp entram com peso 0 em 0 e 300 m e crescem suavemente depois
     * disso; o hard foi removido e os demais pesos foram renormalizados. [TESTE]
     */
    mix: [
      { meters: 0, weights: [67, 33, 0, 0, 0] },
      { meters: 300, weights: [42, 33, 25, 0, 0] },
      { meters: 600, weights: [25, 28, 24, 14, 9] },
      { meters: 1200, weights: [17, 23, 25, 19, 16] },
    ],
    /**
     * Mix por capítulo (decisão B). Cada linha soma 100; os kinds novos
     * entram no capítulo em que são apresentados. [TESTE]
     */
    chapterMix: {
      1: { barrier: 67, breakable: 33, bird: 0, bumper: 0, ramp: 0, rampDouble: 0, wind: 0, cloud: 0, shutter: 0, well: 0 },
      2: { barrier: 46, breakable: 34, bird: 20, bumper: 0, ramp: 0, rampDouble: 0, wind: 0, cloud: 0, shutter: 0, well: 0 },
      3: { barrier: 22, breakable: 24, bird: 22, bumper: 12, ramp: 8, rampDouble: 0, wind: 7, cloud: 5, shutter: 0, well: 0 },
      4: { barrier: 18, breakable: 22, bird: 20, bumper: 14, ramp: 10, rampDouble: 0, wind: 6, cloud: 4, shutter: 6, well: 0 },
      5: { barrier: 15, breakable: 20, bird: 18, bumper: 14, ramp: 10, rampDouble: 0, wind: 6, cloud: 4, shutter: 6, well: 7 },
      6: { barrier: 15, breakable: 20, bird: 18, bumper: 14, ramp: 10, rampDouble: 0, wind: 6, cloud: 4, shutter: 6, well: 7 },
    },
    /** Chance de variantes depois que o capítulo libera o elemento base. [TESTE] */
    variantChance: {
      barrierSmall: 0.18,
      barrierLarge: 0.12,
      reinforced: 0.22,
      vault: 0.12,
      flockLarge: 0.3,
      dive: 0.2,
      bumperMove: 0.35,
      rampDouble: 0.3,
    },
  },

  collect: {
    coinRadius: 13,
    coinValue: 1,
    /**
     * Moeda especial: maior, vale 5 (10 na febre) e só nasce a partir de
     * `coinSpecialMinMeters`. [TESTE]
     */
    coinSpecialRadius: 18,
    coinSpecialValue: 5,
    /** [CONFIRMAR] com o usuário: default proposto 400 m. [TESTE] */
    coinSpecialMinMeters: 400,
    ringRadius: 50,
    ringThickness: 8,
    /** Fração do raio da argola que conta como "passou por dentro". */
    ringPassRatio: 0.55,
    ringCoinBurst: 8,
    springWidth: 70,
    springHeight: 18,
    /** Recalibrada para continuar acima do chute máximo com o boost profundo. */
    springLaunchSpeed: 2850,
    springCooldownMs: 350,
    /** Mola diagonal: lança para o lado com uma subida mais curta. */
    springDiagonalSpeedX: 1200,
    springDiagonalSpeedY: 2400,
    springDiagonalChance: 0.3,
    pickupRadius: 21,
  },

  interactive: {
    firstAtMeters: 18,
    /**
     * O passo dos interativos não vive mais aqui: vem de
   * `interactiveStepAt(meters)` em `src/core/chapters.ts`, derivado dos
   * `interactiveStep` dos capítulos (70 m em 0 → 62 em 800 → 54 em 1600 →
   * 44 em 2400 → 36 em 3500 → 34 no Lenda, sem degrau). [TESTE]
     *
     * Interativos nascem acima do topo da câmera.
     */
    aboveTop: 130,
    jitterY: 170,
    /** Passo base e arco usados por TODOS os padrões de `coin-patterns.ts`. [TESTE] */
    coinSpacing: 44,
    coinArc: 28,
    edgeMargin: 44,
    maxPerUpdate: 2,
    /**
     * Pesos dos padrões de spawn de moedas, na ordem do sorteio.
     * Âncoras fixas: sem gating por altitude; a estrela é a mais rara. [TESTE]
     */
    coinPatterns: [
      { id: 'trail', weight: 34 },
      { id: 'row', weight: 18 },
      { id: 'square', weight: 16 },
      { id: 'zigzag', weight: 16 },
      { id: 'diamond', weight: 9 },
      { id: 'star', weight: 7 },
    ],
    /**
     * Pesos FIXOS dos não-moedas, na ordem:
     * [spring, magnet, aimed, bounceFloor, sweet, feather, coinTrail,
     * wreckingBall, adrenaline, giantBall] (soma 50). W9.2 / B9.2.2:
     * os 4 novos pickups entraram e os pesos antigos foram redistribuídos.
     * A fatia da moeda vem de `coinWeightAnchors` e cresce com a altitude;
     * `pickKind` junta os dois vetores e normaliza no sorteio. [TESTE]
     */
    weights: [10, 8, 6, 5, 5, 4, 4, 3, 3, 2],
    /** Peso da moeda: 50 em 0 m → 55 em 600 → 60 em 1500, com smoothstep. [TESTE] */
    coinWeightAnchors: [
      { meters: 0, weight: 50 },
      { meters: 600, weight: 55 },
      { meters: 1500, weight: 60 },
    ],
  },

  powerup: {
    /** Janela do Aimed Shot (dois estágios, aprovada em 29/11/2026). [TESTE] */
    aimWindowMs: 3000,
    /** Força mínima aceitável no timeout; abaixo disso aplica média default. */
    aimMinForceRatio: 0.15,
    aimDefaultForceRatio: 0.5,
    /** Arrasto (em unidades de mundo) que satura a força. */
    aimMaxDrag: 220,
    /** Arrasto mínimo para a mira contar; abaixo disso é "tap" e usa a força default. */
    aimDeadZone: 24,
    /** Faixa de velocidade do tiro mirado (+10% no teto em 29/11/2026). */
    aimMinSpeed: 1200,
    aimMaxSpeed: 3300,
    /**
     * Duração do Magnet do MUNDO (pickup). O consumível ativável da barra usa
     * `TUNING.consumable.magnetDurationMs` — são durações distintas. [TESTE]
     */
    magnetDurationMs: 15000,
    /** Raio de puxão; dentro dele a moeda é fisgada (latch) e a aura acompanha. [TESTE] */
    magnetRadius: 210,
    /** Velocidade base de puxão; o piso dinâmico usa `magnetSpeedMultiplier`. [TESTE] */
    magnetPullSpeed: 1400,
    /** Coleta garantida: dentro deste raio a moeda é capturada, mesmo em bola rápida. [TESTE] */
    magnetCaptureRadius: 72,
    /** Piso dinâmico: a moeda persegue a bola a `max(pullSpeed, ballSpeed × isto)`. [TESTE] */
    magnetSpeedMultiplier: 1.2,
    /** Lead do alvo para a moeda interceptar a bola em movimento. */
    magnetLeadSeconds: 0.03,
    /**
     * Bounce Floor: janela com uma carga. O próximo contato com obstáculo vira
     * um quique amigável para cima, ignorando dreno/estilhaço/desvio. [TESTE]
     */
    bounceFloorDurationMs: 8000,
    bounceFloorLaunchSpeed: 1850,
    /**
     * Ponto Doce: janela do Perfect ×1.8 e bônus de velocidade ×1.5 (60→90).
     * É um buff de precisão, não uma linha de trajetória. [TESTE]
     */
    sweetDurationMs: 10000,
    sweetWindowScale: 1.8,
    sweetBonusScale: 1.5,
    /** Pena: queda mais lenta por alguns segundos (mais tempo de leitura). */
    featherDurationMs: 5000,
    featherFallScale: 0.7,
    /**
     * Coin Trail (W9.2 / B9.2.3): moedas extras spawnadas à frente da bola
     * a cada `coinTrailIntervalMs` enquanto ativo; `coinTrailAheadOffset` (u)
     * é o deslocamento à frente e `coinTrailSpecialChance` a chance de
     * moeda especial. [TESTE]
     */
    coinTrailDurationMs: 4000,
    coinTrailIntervalMs: 140,
    coinTrailAheadOffset: 110,
    coinTrailSpecialChance: 0.12,
    /**
     * Velocidade mínima da bola (u/s) para o trail spawnar: evita moedas
     * empilhadas com a bola parada/saque. [TESTE]
     */
    coinTrailMinSpeed: 20,
    /**
     * Wrecking Ball (W9.2 / B9.2.3): estilhaça breakables em qualquer
     * velocidade e atravessa barreiras/pássaros sem desviar. [TESTE]
     */
    wreckingBallDurationMs: 7000,
    /**
     * Adrenaline (W9.2 / B9.2.3): estamina não drena e cada chute soma
     * `adrenalineStreakStep` no streak. [TESTE]
     */
    adrenalineDurationMs: 9000,
    adrenalineStreakStep: 2,
    /**
     * Giant Ball (W9.2 / B9.2.3): raio efetivo e visual da bola ×
     * `giantBallScale` durante a janela. [TESTE]
     */
    giantBallDurationMs: 8000,
    giantBallScale: 1.35,
  },

  /**
   * Combos de 2 powerups (W9.3 / B9.3.1): catálogo, detecção, duração
   * unificada e helpers puros em `core/powerup-combos.ts`. Todos os números
   * desta seção são `[TESTE]` (ponto de partida).
   */
  combo: {
    /** Duração unificada do combo e dos buffs participantes. [TESTE] */
    durationMs: 8000,
    /** GUIDED MISSILE é mais curto: 5 s. [TESTE] */
    guidedMissileDurationMs: 5000,
    /** GOLDEN VACUUM: moedas do Coin Trail valem ×2. [TESTE] */
    goldenVacuumCoinMultiplier: 2,
    /** MIDAS ROCKET: espaçamento (u) e teto de moedas especiais no rastro. [TESTE] */
    midasTrailSpacing: 44,
    midasTrailMaxCoins: 32,
    /** BULLET TIME: Perfect soma +150 u/s e +2 moedas extras. [TESTE] */
    bulletTimePerfectBonus: 150,
    bulletTimeBonusCoins: 2,
    /** PINBALL JACKPOT: chafariz de 6–8 moedas douradas do piso. [TESTE] */
    pinballFountainMin: 6,
    pinballFountainMax: 8,
    pinballFountainSpreadX: 170,
    pinballFountainLaunchSpeed: 1250,
    pinballFountainMinSpeedRatio: 0.6,
    /** SNIPER SHOT: +10 moedas no primeiro breakable destruído. [TESTE] */
    sniperBonusCoins: 10,
    /** MOON GRAVITY: gravidade 0.72× e impulso do piso 2300 u/s. [TESTE] */
    moonGravityScale: 0.72,
    moonGravityBounceSpeed: 2300,
    /** GUIDED MISSILE: steering suave em direção ao ponteiro. [TESTE] */
    guidedMissileSpeed: 1500,
    guidedMissileSteerLerp: 7,
    guidedMissileMinSpeed: 600,
    guidedMissileMaxSpeed: 2400,
    /** Fração máxima da velocidade que pode apontar para baixo (0..1). [TESTE] */
    guidedMissileMaxDownRatio: 0.55,
    guidedMissileTrailIntervalMs: 60,
    /** TITAN SMASH: +3 moedas por obstáculo destruído/atravessado. [TESTE] */
    titanBonusCoins: 3,
  },

  consumable: {
    /**
     * Duração do Magnet da BARRA (consumível ativável). Diferente do pickup do
     * mundo (`powerup.magnetDurationMs`, 15 s): o HUD mostra a duração ativa.
     * [TESTE]
     */
    magnetDurationMs: 45000,
    /**
     * Impulso vertical da rede de proteção ao salvar a bola na linha de morte.
     * Modesto de propósito: é uma segunda chance, não um atalho de altitude. [TESTE]
     */
    netLaunchSpeed: 1500,
    /** Quanto acima da linha de morte a bola reaparece depois da rede. [TESTE] */
    netRescueY: 180,
    /**
     * Velocidade do chute quando o Chutão é ativado. Fica acima do chute de
     * fundo (2600) e abaixo da mola (2850); o Perfect soma +60. [TESTE]
     */
    chutaoSpeed: 3025,
    /**
     * Duração do Slow Fall (consumível ativável da barra): aplica
     * `powerup.featherFallScale` (0.7×) ao teto de queda. [TESTE]
     */
    slowFallDurationMs: 15000,
    /**
     * Multiplicador do Coin Doubler (passivo): dobra todas as moedas
     * coletadas até o próximo checkpoint. Stacka com `streak.coinMultiplier`
     * (Fever) de forma multiplicativa. [TESTE]
     */
    coinDoublerMultiplier: 2,
  },

  /**
   * Checkpoints da run (W7 / B7.3): a cada `intervalMeters` em run normal abre
   * o Pit-Stop Shop com preços inflacionados. Desabilitado no DAILY. [TESTE]
   */
  checkpoint: {
    intervalMeters: 1000,
    /**
     * Transição de checkpoint (W9.1 / B9.1.3): câmera desacelera em
     * `transitionMs` até `transitionMinTimeScale`, com fade-in de `fadeInMs`
     * ao retomar. [TESTE]
     */
    transitionMs: 550,
    transitionMinTimeScale: 0.18,
    fadeInMs: 200,
  },

  goal: {
    /** Primeiro gol no C2, depois de o jogador já ter pegado o ritmo. [TESTE] */
    firstAtMeters: 300,
    minGapMeters: 400,
    maxGapMeters: 600,
    /** Vão do gol (entre postes) e espessura dos postes. [TESTE] */
    gapWidth: 180,
    gapHeight: 120,
    postThickness: 14,
    /** Bônus em moedas ao atravessar o vão. [TESTE] */
    coinBonus: 15,
    /** Variante estreita: vão menor, recompensa maior. [TESTE] */
    narrowGapWidth: 120,
    narrowCoinBonus: 25,
    narrowChance: 0.35,
    /** Gol nasce acima do topo da câmera. */
    aboveTop: 170,
  },

  streak: {
    /** Chutes limpos para o primeiro rótulo. [TESTE] */
    niceAt: 3,
    greatAt: 6,
    onFireAt: 10,
    /** Duração da febre. [TESTE] */
    feverMs: 8000,
    coinMultiplier: 2,
    /** Raio visual da aura de febre (acompanha a redução dos elementos). */
    feverAuraRadius: 56,
    /**
     * Bônus sutil de força do streak, aplicado à curva normal do chute (não ao
     * Chutão) e calculado com o streak ANTES do chute atual. Os bônus de moedas
     * e febre não mudam. [TESTE]
     */
    kickBoostPerKick: 0.005,
    /** Teto do bônus de força: 5% em 10 chutes limpos (ON FIRE). [TESTE] */
    kickBoostMax: 0.05,
  },

  stamina: {
    max: 100,
    /** Custo de um chute válido. 100/30 = 3 chutes cheios antes de esgotar. */
    kickCost: 30,
    /** Recarga por segundo fora da exaustão; 24/s torna 1 chute a cada ~1,25 s sustentável. */
    regenPerSecond: 24,
    /** Bloqueio após esgotar; a barra recarrega rápido de 0 a max nesse intervalo. */
    recoverMs: 1200,
    /**
     * Safeguard de emergência (Opção B): a partir desta fração da tela para
     * baixo (screenYRatio >= 0.70), chutes nunca são bloqueados por exaustão.
     * [TESTE]
     */
    emergencySaveRatio: 0.7,
  },

  clutch: {
    /** Zona de risco nos últimos 20% da tela (80%–100%), com bola em queda. [TESTE] */
    zoneRatio: 0.80,
    /** Moedas bônus do chute na zona CLUTCH! (×2 no Fever). [TESTE] */
    bonusCoins: 1,
    /** Hit-stop extra curto somado ao chute na zona CLUTCH! (ms). [TESTE] */
    extraHitStopMs: 25,
    /** Altura (u) da faixa/gradiente quente que sobe da borda inferior. */
    bandHeight: 140,
    /** Alpha máximo do pulso da faixa conforme a bola se aproxima da linha de morte. */
    pulseMaxAlpha: 0.34,
    /** Frequência e piso do pulso suave compartilhado com a linha de morte. */
    pulseDivisorMs: 110,
    pulseMin: 0.82,
  },

  /**
   * Linha de morte (Onda 5 / B5.2): linha + glow quente coral/âmbar sempre
   * presente, que intensifica quando a bola cai abaixo de `warnRatio`.
   */
  deathLine: {
    /** Fração Y da tela em que a bola em queda começa a acender o glow. */
    warnRatio: 0.7,
    /** Espessura da linha na borda inferior (u de tela). */
    lineThickness: 3,
    /** Alpha da linha fina em repouso / no pico da zona CLUTCH!. */
    restLineAlpha: 0.38,
    peakLineAlpha: 0.95,
    /** Alpha do glow quente em repouso / no pico. */
    restGlowAlpha: 0.1,
    peakGlowAlpha: 0.34,
    /** Altura do glow (u de tela) em repouso / no pico. */
    restGlowHeight: 24,
    peakGlowHeight: 64,
  },

  /**
   * Bônus de estilo (VOLLEY!/BANK!): janela após contato com obstáculo ou
   * parede lateral para o chute válido render o bônus. Prioridade: VOLLEY > BANK.
   */
  style: {
    /** Janela (ms) após o rebote para o chute contar como bônus de estilo. [TESTE] */
    windowMs: 900,
    /** Moedas bônus do VOLLEY! (×2 no Fever). [TESTE] */
    volleyCoins: 2,
    /** Moedas bônus do BANK! (×2 no Fever). [TESTE] */
    bankCoins: 1,
  },

  /** Áudio musical procedural (escala pentatônica maior, zero assets). */
  music: {
    /** Janela (ms) entre moedas para subir um degrau da escala; reseta ao parar. [TESTE] */
    coinChainWindowMs: 1200,
    /** Passo de pitch por chute limpo no streak. [TESTE] */
    kickPitchStep: 0.02,
    /** Teto do pitch musical dos chutes no streak. [TESTE] */
    kickPitchMax: 0.12,
  },

  /** Marca visual de "onde bati" na bola ao chutar. */
  touchMark: {
    /** Duração (ms) do anel/flash no ponto de toque. */
    durationMs: 180,
  },

  /** Linha física tracejada do recorde BEST no mundo. */
  bestLine: {
    /** Comprimento do traço (u). */
    dashLength: 16,
    /** Espaço entre traços (u). */
    gapLength: 10,
    /** ScreenY (u) a partir do qual a placa/label BEST esmaece atrás do scrim. [TESTE] */
    tagFadeScreenY: 145,
    /** Faixa (u) acima do limiar em que o alpha cai até 0. [TESTE] */
    tagFadeRange: 45,
  },

  /** Redesign do GAME OVER (Onda 3 / B3.2). [TESTE] */
  gameOver: {
    /** Menor preço da loja para acender o badge `!` no botão SHOP. */
    shopBadgeMinPrice: 60,
    /** Layout vertical em 540×1080 (coordenadas de tela, sem scroll). */
    layout: {
      marginX: 34,
      titleY: 90,
      altitudeY: 170,
      deltaY: 236,
      /** Linha principal do resumo financeiro (`+N COINS` ou `+N EARNED · -M SPENT`). */
      coinsY: 270,
      /** Sublinha discreta (`BANK N` ou `NET ±N · BANK N`), entre moedas e bônus. */
      bankY: 304,
      /** Bônus de missão (`+N mission bonus`) quando houver. */
      bonusY: 330,
      /** Topo dos 3 cards de estatística (altura 64 → fim em 420). */
      statTop: 356,
      statHeight: 64,
      statWidth: 150,
      statGap: 12,
      progressLabelY: 444,
      progressBarY: 462,
      progressBarHeight: 16,
      missionHeaderY: 512,
      missionTop: 532,
      missionHeight: 38,
      missionGap: 6,
      playAgainY: 838,
      playAgainWidth: 340,
      playAgainHeight: 70,
      shopY: 930,
      shopWidth: 180,
      shopHeight: 50,
      badgeRadius: 12,
      /** Botão COPY SCORE do GAME OVER em run diária (abaixo do SHOP). */
      copyScoreY: 1002,
      copyScoreWidth: 248,
      copyScoreHeight: 40,
    },
  },

  /**
   * Desafio Diário (Onda 4 / B4.3): parâmetros visuais e ajustes de spawner
   * que não são multiplicadores puros de core/daily.
   */
  daily: {
    /** Banner discreto do modificador no HUD (u de mundo, canto superior esquerdo). */
    bannerY: 116,
    bannerAlpha: 0.92,
    bannerFadeMs: 260,
    /** Teto de queda inicial do TURBO FALLS (u/s) já em 0 m. [TESTE] */
    turboFallSpeedLimit: 1050,
    /**
     * GLASS WORLD: chance de converter um obstáculo comum em breakable e
     * chance de a variante breakable (inclusive convertida) ser vault; o peso
     * efetivo de breakables/vaults fica bem acima do normal. [TESTE]
     */
    glassWorldConvertChance: 0.65,
    glassWorldVaultChance: 0.4,
    /** Card compacto DAILY no Title (razão da altura e dimensões). */
    titleCard: {
      yRatio: 0.618,
      width: 344,
      height: 68,
      radius: 12,
    },
  },

  /** Loja em abas BOOSTS/GEAR (Onda 4 / B4.1). */
  shop: {
    titleY: 70,
    balanceY: 116,
    tabsY: 156,
    tabWidth: 210,
    tabHeight: 32,
    tabGap: 12,
    boostsSubtitleY: 186,
    boostsRuleY: 202,
    gearSubY: 186,
    gearSubWidth: 150,
    gearSubHeight: 28,
    gearSubGap: 12,
    gearMarginX: 28,
    gearGridTop: 214,
    gearCardWidth: 236,
    gearCardHeight: 152,
    gearCardGapX: 12,
    gearCardGapY: 10,
    gearHintY: 886,
    gearPreviewTile: 80,
    gearPreviewRadius: 27,
    gearButtonWidth: 132,
    gearButtonHeight: 34,
    /** B5.0: tile azul-marinho das prévias de rastros (contraste dos claros). */
    gearTrailTileAlpha: 0.94,
    gearTrailTileGlowAlpha: 0.12,
  },

  /**
   * Rastros cosméticos (Onda 4 / B4.2): parâmetros visuais dos fantasmas.
   * Cores por estilo ficam em ui/trail.ts; escalas/durações/alpha aqui.
   */
  trail: {
    ghostCount: 6,
    ghostRadiusFactor: 0.75,
    spawnMinSpeed: 900,
    spawnIntervalMs: 45,
    fever: {
      radiusFactor: 1,
      alpha: 0.26,
      startScale: 0.95,
      endScale: 0.4,
      durationMs: 260,
    },
    classic: {
      radiusFactor: 1,
      alpha: 0.16,
      startScale: 0.9,
      endScale: 0.45,
      durationMs: 220,
    },
    chalk: {
      radiusFactor: 1.05,
      alpha: 0.34,
      startScale: 0.7,
      endScale: 1.25,
      durationMs: 360,
    },
    sparks: {
      radiusFactor: 0.45,
      alpha: 0.9,
      startScale: 1,
      endScale: 0.15,
      durationMs: 170,
    },
    sunset: {
      radiusFactor: 1.15,
      alpha: 0.26,
      startScale: 0.95,
      endScale: 0.55,
      durationMs: 340,
    },
    stardust: {
      radiusFactor: 0.4,
      alpha: 0.85,
      startScale: 1,
      endScale: 0.2,
      durationMs: 420,
    },
  },

  fx: {
    hitStopMs: 40,
    shakeKick: 0.0035,
    shakeHard: 0.008,
    shakeShatter: 0.006,
  },

  ui: {
    hudMargin: 28,
  },
} as const

export type Tuning = typeof TUNING
