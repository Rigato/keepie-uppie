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

## 4. Próximos Assets PNG (Ondas 4 e 5)

Quando chegarmos nas Ondas 4 e 5, o Antigravity vai gerar/curar os PNGs com transparência real em `public/assets/`:
- **Onda 4:** 6–8 bolas cosméticas (Classic, Street, Gold, Fire, Cosmic, Retro, Neon...) + ícones da aba `GEAR` / `BOOSTS`.
- **Onda 5:** silhuetas laterais modulares por capítulo (lajes, caixas d'água, fios/pipas, antenas, satélites, asteroides), pássaros expressivos e as 3 capas obrigatórias do CrazyGames (`1920×1080`, `800×1200`, `800×800`).
