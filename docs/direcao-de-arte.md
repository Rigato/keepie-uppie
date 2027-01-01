# Guia de Direção de Arte — Golden Hour Pelada

| | |
|---|---|
| **Estilo oficial** | **`Golden Hour Pelada`** (Opção 1 — decidido em 18/12/2026) |
| **Referência** | Ilustração flat-shaded estilizada de fim de tarde brasileiro com contornos limpos azul-marinho escuro |
| **Pipeline** | **Híbrido:** PNG estilizado (bolas, ícones, silhuetas/elementos de capítulo, badges, capas) + procedural no Phaser (partículas, rastros, glow, impacto, UI/barras, transições) |
| **Regras de portal** | Caminhos relativos, zero requests externos, build leve (meta ~5 MB inicial / ~8 MB total), consistência visual humana |

## 1. Princípios Visuais

1. **Contorno unificado:** azul-marinho escuro (`#13233A` / `0x13233a`) em vez de preto puro (`#000000`) nos capítulos claros; contorno luminoso ou sutil nos capítulos escuros.
2. **Centro sempre limpo:** silhuetas e detalhes narrativos (lajes, caixas d'água, fios, pipas, antenas) ficam nas **bordas laterais** e no fundo de baixa saturação. A faixa central pertence à bola, moedas e obstáculos.
3. **Leitura quente de impacto:** todo evento de recompensa/adrenalina usa cores quentes da hora dourada (`#FFD166` ouro, `#FF8C42` âmbar/tangerina, `#FF5A4E` coral/clutch, `#FFF4E0` creme).
4. **Progressão emocional de altitude:**
   - **C1 `STREET`** — fim de tarde dourado/pêssego, lajes, postes, fios e pipas.
   - **C2 `ROOFS`** — pôr do sol terracota/coral, caixas d'água, varais, antenas e sol baixo.
   - **C3 `SKY`** — azul-turquesa aberto, nuvens quentes iluminadas por baixo, raios suaves.
   - **C4 `STRATOSPHERE`** — índigo crepuscular, nuvens finas, primeiras estrelas e lua.
   - **C5 `SPACE`** — azul-noite profundo, planeta anelado, estrelas nítidas e brilho violeta/âmbar.
   - **C6 `LEGEND`** — cosmos abissal dourado/laranja com poeira estelar.

## 2. Paleta de Referência (VFX / Onda 2+)

| Token | Hex | Int | Uso principal |
|---|---|---|---|
| `inkNavy` | `#13233A` | `0x13233a` | Contornos, tipografia em fundos claros |
| `cream` | `#FFF4E0` | `0xfff4e0` | Núcleo de faíscas, brilho de impacto, marca de toque |
| `gold` | `#F5C542` | `0xf5c542` | Moedas, linha física `BEST`, `NEW BEST!` |
| `amber` | `#FF9A4D` | `0xff9a4d` | Aura de Fever, rastro quente, `VOLLEY!` |
| `coral` | `#FF5A4E` | `0xff5a4e` | Pulso de `CLUTCH!`, urgência na linha de morte |
| `teal` | `#0B7A70` | `0x0b7a70` | Acento principal de UI nos capítulos claros |
| `terracotta` | `#C4654A` | `0xc4654a` | Caixotes/quebráveis quentes, detalhes de telhado |
| `skyDeep` | `#0A1024` | `0x0a1024` | Fundo/scrim do espaço (`C5–C6`) |

## 3. Especificação de Feedback Procedural (Onda 2)

- **`CLUTCH!` (80%–100% da tela):** gradiente inferior em `coral` (`0xff5a4e`) / `amber` (`0xff9a4d`) subindo ~140 u com alpha pulsante (`0.0 → 0.34` conforme a bola se aproxima da linha de morte). Ao acertar o chute: popup `CLUTCH!` + burst de faíscas `gold`/`cream`.
- **Fever (`ON FIRE!`):** rastro da bola em 3 tons quentes (`cream` → `gold` → `amber`/`coral`), aura dupla pulsante ao redor da bola, vinheta lateral sutil âmbar (`alpha ~0.12–0.18`).
- **Marca de toque na bola:** anel + núcleo em `cream`/`gold` no ponto exato do impacto (clampado na borda visual da bola), fade-out suave em `~180 ms`.
- **Linha `BEST`:** traço horizontal fino tracejado em `gold` (`0xf5c542`) com bandeirinha lateral compacta `BEST <N> m`.
- **Contraste em `C4–C6`:** todo popup (`BRONZE!`, `SILVER!`, `GOLD!`, `CLUTCH!`, `VOLLEY!`, `BANK!`, `BANGER!`, `SAVE!`, `NEW BEST!`) deve respeitar o regime claro/escuro do `themeAt(meters)` com sombra/stroke sutil quando necessário para nunca sumir contra o céu.

## 4. Inventário de Assets PNG (`public/assets/` e `store/`)

Todos os PNGs in-game usam transparência real RGBA, caminhos relativos e fallback procedural automático:

- **`public/assets/balls/` (6 PNGs `128×128` POT, `W4` → otimizados `W9.1`):** `street_beat.png`, `golden_sunset.png`, `fireball.png`, `retro_70s.png`, `cosmic_orb.png`, `legend_gold.png` (`classic` é procedural).
- **`public/assets/props/` (5 PNGs ativos, `W5`/`W5.1`):** `sparrow.png`, `kite.png`, `satellite.png`, `skyline_left.png`, `skyline_right.png` *(`water_tank.png` e `crate.png` removidos na `W8.2`)*.
- **`public/assets/icons/` (7 PNGs `128×128`, `W7`):** `net.png`, `magnet.png`, `chutao.png`, `streak.png`, `fever.png`, `slow_fall.png`, `coin_doubler.png`.
- **`public/assets/sprites/` (18 PNGs, `W8.1`/`W8.1.1`/`W8.2`/`W9.1`/`W9.2`):**
  - Leva 1: `coin.png` (`64×64` POT), `coin_special.png` (`64×64` POT), `barrier_player_a.png` (`52×108`), `barrier_player_b.png` (`52×108`), `bumper.png` (`128×128`), `spring.png` (`144×72`).
  - Leva 2: `breakable_wood.png` (`256×52`), `breakable_metal.png` (`256×43`), `breakable_vault.png` (`256×49`), `pickup_magnet.png` (`128×128`), `pickup_aimed.png` (`128×128`), `pickup_sweet.png` (`128×128`), `pickup_feather.png` (`128×128`), `pickup_bounce_floor.png` (`128×128`).
  - Leva 3 (`W9.2`): `pickup_coin_trail.png` (`128×128`), `pickup_wrecking_ball.png` (`128×128`), `pickup_adrenaline.png` (`128×128`), `pickup_giant_ball.png` (`128×128`).
- **`store/` (3 capas de portal, fora do `dist/` e do ZIP, `W5`):** `cover-1920x1080.jpg`, `cover-800x1200.jpg`, `cover-800x800.jpg`.
