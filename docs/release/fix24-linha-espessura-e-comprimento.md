# fix24 — Linha mais fina e mais curta (F9 · 0.13.1-exp)

| | |
|---|---|
| **Build** | `0.13.1-exp` · F9 |
| **Data** | 09/12/2026 |
| **Base** | `0.13.0-exp` (código `1195779`; docs `c669c59`) |
| **Código** | `8685b72` — `fix(0.13.1-exp): linha mais fina e curta (fix24)` |
| **Status** | Implementado e publicado; **aguardando teste no celular** |
| **Modo toque** | Intacto; fallback por `?control=tap` ou toggle |
| **Docs** | `docs/plano-controle-linha.md` · GDD §3.13/§7.5 · `docs/handoff-v3.1.md` |

> O rodapé do Pages mostra o SHA do **último commit** (inclusive docs). O código desta nota é `8685b72`; um commit de docs posterior muda o SHA do rótulo sem mudar o jogo.

## O que mudou

Ajuste de tuning pedido no teste da linha, sem mexer no comportamento de chute:

| Parâmetro | Antes | Depois | Variação |
|---|---:|---:|---:|
| `TUNING.line.thickness` | 10 u | **3,5 u** | −65% |
| `TUNING.line.maxLength` | 220 u | **121 u** | −45% (220 × 0,55) |

- **Espessura:** o valor é o núcleo visual **e** a espessura de colisão (cápsula `raio da bola + thickness/2`). O contorno escuro do `LineInput` (`OUTLINE_PAD = 3` por lado) permanece para legibilidade; o traço total fica em ~9,5 u, com núcleo de 3,5 u.
- **Comprimento:** o arrasto satura em 121 u. O mínimo continua 20 u.
- **Centro:** `centerWindow` continua **0,22** (`[TESTE]`). Como a janela é fração da metade do comprimento, o alvo do centro cai de ~24,2 u (metade de 220 × 0,22) para **~13,3 u** (metade de 121 × 0,22). Nenhum teste mostrou quebra de leitura; fica em observação no celular.
- **Chute:** a curva de força, o espelho, o cone, o bônus de entrada, o Chutão, a estamina, o streak e o centro/medalha **não mudaram**.
- **Smoke:** o fluxo linha desenhava ~200 u (`half = 100`); com o novo máximo a linha seria cortada e o centro sairia de baixo da bola. Passou a desenhar **~100 u** (`half = 50`), centrado na bola.
- **Testes:** as expectativas que usavam o tuning dinâmico continuaram válidas; apenas o teste de dono do `LineInputState` usava um movimento de 150 u a partir da âncora, que agora satura em 121 u. O ponto virou 110 u (bx 210) para continuar testando o dono, não o clamp. O comentário de `line-kick.test.ts` sobre o raio efetivo foi atualizado (não havia 220/10 hardcoded).

## Números e gates

- **293 testes em 20 arquivos** (`npm test`), typecheck limpo.
- **Build de produção ok** (aviso de chunk > 500 kB pré-existente).
- **Smoke E2E 18/18** em 390×844: 14 passos do fluxo toque + 4 do fluxo linha, zero erro de console. O passo da linha agora reporta `linha desenhada ~100 u`.
- **Verificação visual** em 390×844: a linha de 3,5 u com o contorno escuro continua legível no claro, atrás da bola; endpoint e diamante central seguem visíveis. O diamante (5 u) fica maior que o núcleo, mas lê como marcador — aceitável.
- **Pacote local:** `release/keepie-uppie-v0.13.1-exp.zip` — 3 arquivos, 1.357,5 KiB descompactado (1.390.064 B), 377,4 KiB zipado (386.413 B), maior path 25, SHA-256 `e7392810cdbf44a6676e422d5560d63cafa983fa1446ec2de413588277597eed`. `release/` é gitignored; o SHA muda se o pacote for regerado (timestamps do build).
- **CI/Pages:** workflow `deploy.yml` no push; **verde no commit de código `8685b72`**. O pacote e o label do Pages usam o SHA do commit.

## Como testar no celular

1. Abra https://rigato.github.io/keepie-uppie/ e confira o rodapé: `F9 · 0.13.1-exp · <sha> · LINHA` (recarregue forçado se o cache mostrar a 0.13.0).
2. Desenhe a linha **embaixo da bola** e observe:
   - a linha de 3,5 u está legível no claro e no escuro? O contorno escuro ainda pesa demais ou é o que salva a leitura?
   - 121 u de comprimento é suficiente para o gesto? O limite chega antes do que você esperava?
   - o centro de ~13,3 u é alcançável de forma consistente? A medalha por centro ainda parece justa?
   - a colisão acompanha o núcleo fino (sem “fantasma” de 10 u)?
   - desenhar ~100 u a cada chute é confortável? O dedo cobre a bola?
3. Repita com Aimed Shot (toque na bola abre a mira e limpa a linha) e com Chutão/estamina.
4. Confira o fallback: `?control=tap` e o toggle no título/pausa continuam levando ao modo toque intacto.

## Rollback

- **Rápido, por sessão:** `?control=tap`; o toggle no título/pausa também volta e persiste.
- **Reverter só este ajuste:** voltar `TUNING.line.thickness` para 10 e `maxLength` para 220; o smoke precisa voltar `half` para 100. Nenhum save/progresso é afetado.
- **Rollback completo da linha:** trocar `DEFAULT_CONTROL_SCHEME` para `'tap'` (ou reverter o commit da F9); o modo toque e o save continuam válidos.
- Sem tag e sem GitHub Release.

## Limites e aberto

- `[CONFIRMAR]` A linha de **3,5 u** ficou boa visualmente? Se o contorno de 3 u por lado dominar ou a linha sumir no fundo, decidir na F10 se o `OUTLINE_PAD` reduz junto ou se a espessura sobe um pouco.
- `[TESTE]` Comprimento 121 u e centro ~13,3 u: o gesto e a precisão continuam confortáveis no celular?
- `[TESTE]` `centerWindow` 0,22 foi mantido por decisão do ajuste; se o centro ficar difícil demais com 121 u, recalibrar na F10.
- A nota histórica `docs/release/f9-controle-linha.md` continua descrevendo a 0.13.0 (10/220); esta nota é a 0.13.1.
