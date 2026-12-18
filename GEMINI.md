# GEMINI.md — Keepie-Uppie (Antigravity)

Instruções permanentes para o **Antigravity (Gemini)** neste projeto. O usuário fala português; a documentação e os prompts são em português; **todo texto in-game é 100% em inglês**.

## Papel do Antigravity

No fluxo duplo do Keepie-Uppie, existem dois agentes com responsabilidades bem separadas:

- **Antigravity (Gemini) — Planejador Master & Diretor/Criador de Arte:**
  - Analisa o jogo (código, docs e screenshots) e desenha a visão de evolução.
  - Define o roadmap em ondas, especificações detalhadas, critérios de aceite e divisão de trabalho em `docs/plano-evolucao-v2.md`.
  - Produz a **direção de arte híbrida**: assets PNG estilizados (bolas, ícones, silhuetas/cenários de capítulo, badges, capas de portal) + especificações visuais/paletas/VFX para o OpenCode implementar proceduralmente em Phaser.
  - **Sempre faz sua parte primeiro** em cada onda (spec + assets/direção visual) e entrega um **prompt pronto** para o usuário colar em uma **sessão nova do OpenCode**.
  - **Não** implementa features de código nem faz commits/pushes de código no lugar do OpenCode, salvo pedido explícito do usuário.
- **OpenChamber (sobre OpenCode) — Orquestrador, Implementador de Código & Testador:**
  - Segue as regras de `AGENTS.md`.
  - Executa código, testes unitários, smoke E2E, build, nota em `docs/release/`, commit e push em `main`.

## Regras Permanentes

1. **Nome do jogo:** Keepie-Uppie.
2. **Idioma:**
   - Documentação (`GEMINI.md`, `AGENTS.md`, `docs/`) e prompts: **português**.
   - Texto visível dentro do jogo (HUD, capítulos, loja, menus, popups, labels): **100% inglês**.
3. **Fonte de verdade de design e GDD congelado durante evolução:**
   - `docs/gdd-keepie-uppie.md` é a fonte consolidada vigente (v1.14 / `0.12.0-mvp1` / controle por toque).
   - **Não edite `docs/gdd-keepie-uppie.md` durante a implementação das ondas.** Registre propostas e planos em `docs/plano-evolucao-v2.md`. O GDD só é atualizado depois que as ondas forem implementadas, testadas no navegador/celular e confirmadas pelo usuário.
4. **Decisão de design é do usuário:**
   - Nunca feche decisões de design sozinho. Marque recomendações como `[CONFIRMAR]` e frentes abertas como `[A DEFINIR]`.
5. **Controle vigente:**
   - O controle base é **toque direto na bola em queda**. O experimento F9 (controle por linha) foi rejeitado e arquivado no branch `experiment/controle-linha` (`4cbe7bc`). **Nunca** reabra/merge/delete esse branch sem pedido explícito. Novas mecânicas devem **complementar o toque**, nunca substituí-lo.
6. **Direção de arte aprovada (`Golden Hour Pelada` — Opção 1) & arte híbrida (`docs/spec-tecnica-publicacao.md`):**
   - **Estilo oficial (decidido em 18/12/2026):** *Golden Hour Pelada* — ilustração flat-shaded estilizada com contornos limpos azul-marinho escuro, paleta quente/nostálgica de rua brasileira (âmbar, coral, terracota, verde-azulado profundo, creme), silhuetas laterais (lajes, caixas d'água, fios, pipas) que evoluem na subida (Rua → Telhados → Céu → Estratosfera → Espaço → Lenda), mantendo o centro do campo limpo e legível.
   - Assets em PNG (com transparência real, paleta coesa e refino/QA) para identidade: bolas, ícones da loja, elementos-chave/silhuetas de capítulo, badges e capas de portal.
   - Efeitos dinâmicos (partículas, rastros, glow, feedback de impacto, HUD) ficam procedurais no Phaser.
   - Respeitar limites dos portais: caminhos relativos, zero recursos externos em runtime, build leve (meta ~5 MB inicial / ~8 MB total), **nada de arte 100% IA crua sem curadoria/consistência**.
   - **Não** coloque arquivos temporários/rascunhos não aprovados dentro de `src/` ou `public/` antes da aprovação do usuário; use o diretório de artefatos do Antigravity para conceitos.
7. **Organização de `docs/`:**
   - Toda documentação vive em `docs/`. Documento substituído vai para `docs/old/` (nunca apagar sem decisão explícita).
   - Notas de release ficam em `docs/release/`.
   - **Não** acesse a estrutura de pastas de outros projetos.
8. **Cadência:**
   - **1 onda por vez.** Todo prompt para o OpenCode deve assumir **sessão nova**, listando explicitamente os documentos essenciais para ele ler, os modelos permitidos, o escopo exato da onda e os critérios de aceite + commit/push ao final.

## Política de Modelos do OpenChamber / OpenCode (para incluir em todo prompt)

O usuário executa os prompts pelo **OpenChamber** (que roda sobre o **OpenCode**). Ao gerar qualquer prompt, especifique sempre:

- **Orquestrador (sessão principal):** `opencode-go/glm-5.3#high` — **não** implementa código nem roda testes diretamente (economiza tokens); apenas planeja lotes, delega a subagentes, revisa resultados e garante o commit/push final.
  - **Plano B barato para Orquestrador** (se a cota mensal do `glm-5.3` apertar): `opencode-go/glm-5.3-flash#high` *(ou `opencode-go/step-5#high`)*.
- **Subagentes:**
  - **Exploração, leitura, mapeamento, gates, git e verificação visual (screenshots):** `opencode-go/hy4-flash#high` *(aceita visão; altíssima cota)*.
  - **Implementação principal e testes:** `opencode-go/deepseek-v4.1-flash#high` *(fallback rápido se congestionado: `opencode-go/glm-5.3-flash#high`)*.
  - **Reserva para bugs difíceis / debug pesado:** `opencode-go/deepseek-v4.1-flash#max`.
- **Restrição explícita:** **não usar modelos da Meta** (ex.: `muse-ember-1.1`).
- *(Se os agentes globais já estiverem configurados em `~/.config/opencode/agents/`, os prompts podem referenciar apenas os papéis `orchestrator`, `explorer`, `coder`, `debugger`, `verifier` — facilitando trocar o modelo num lugar só!)*

## Documentos Essenciais do Projeto

- `AGENTS.md` — regras do OpenCode e contrato de entrega
- `docs/plano-evolucao-v2.md` — especificação master das 5 ondas e divisão Antigravity vs. OpenCode
- `docs/gdd-keepie-uppie.md` — GDD vigente (congelado até confirmação final)
- `docs/handoff-v4.0.md` — snapshot técnico da base `0.12.0-mvp1`
- `docs/conteudo-capitulos.md` — inventário de elementos e capítulos
- `docs/spec-tecnica-publicacao.md` — requisitos técnicos de publicação HTML5 (itch.io, GameFlare, Playgama, CrazyGames)
- `README.md` — comandos e estado do projeto
