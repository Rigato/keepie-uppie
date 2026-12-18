# AGENTS.md — Keepie-Uppie

Instruções permanentes para agentes de IA trabalhando neste projeto — em especial o **OpenChamber (rodando sobre OpenCode)**. O usuário fala português; a documentação e os prompts são mantidos em português; **todo texto visível dentro do jogo é 100% em inglês**.

## O projeto

**Keepie-Uppie** — game arcade de embaixadinhas de futebol vertical (mobile-first touch e mouse no PC).

- Fonte consolidada de design (vigente / congelada durante as ondas de evolução v2): `docs/gdd-keepie-uppie.md`.
- Plano master de evolução e divisão de trabalho: `docs/plano-evolucao-v2.md`.
- Estado técnico base (`0.12.0-mvp1`): `docs/handoff-v4.0.md`.
- Requisitos técnicos de publicação: `docs/spec-tecnica-publicacao.md` (referência ativa).

## Divisão de trabalho (fluxo duplo)

Este projeto é conduzido por **dois agentes complementares**:

1. **Antigravity (Gemini) — Planejador Master & Diretor/Criador de Arte:**
   - Regras próprias em `GEMINI.md`.
   - Define o plano em ondas, critérios de aceite, direção visual e gera assets PNG híbridos (bolas, ícones, cenários/silhuetas de capítulo, badges) antes de cada onda que precise de arte.
   - Entrega prompts autocontidos para sessões novas do OpenCode.
2. **OpenChamber (sobre OpenCode) — Orquestrador, Implementador de Código & Testador:**
   - Recebe um pacote (**1 onda por vez**) com escopo fechado.
   - Integra specs e assets no código, mantém lógica pura em `src/core/` com testes e tuning em `src/game/tuning.ts`.
   - Executa gates (`typecheck`, `test`, `build`, `test:e2e`), registra nota em `docs/release/`, faz commit e push em `main` para publicação automática no GitHub Pages.

## Política de modelos (OpenChamber / OpenCode)

- **Sessão principal (Orquestrador):** **`opencode-go/glm-5.3#high`**.
  - O orquestrador **não deve implementar código nem rodar baterias de testes diretamente** — deve economizar tokens coordenando, revisando diffs/resumos e delegando execução a subagentes.
  - **Atenção:** `glm-5.3` **não** aceita imagem (`img=False`); delegue sempre verificação visual/screenshots a `hy4-flash#high`.
  - **Plano B barato para Orquestrador** (monitorar cota mensal ~2.640 req): **`opencode-go/glm-5.3-flash#high`** *(ou `opencode-go/step-5#high`)*.
- **Subagentes:**
  - **`opencode-go/hy4-flash#high`** (`explorer` / `verifier`): exploração, leitura, mapeamento, gates, git e **verificação visual (screenshots)**.
  - **`opencode-go/deepseek-v4.1-flash#high`** (`coder`): implementação principal, refatoração e testes unitários *(fallback rápido se congestionado: `opencode-go/glm-5.3-flash#high`)*.
  - **`opencode-go/deepseek-v4.1-flash#max`** (`debugger`): reserva exclusiva para bugs difíceis e problemas complexos.
- **Restrição explícita:** **não usar modelos da Meta** (ex.: `muse-ember-1.1`).

## Regras

1. **Nome do jogo é Keepie-Uppie.**
2. **Idioma:**
   - Documentação e prompts: **português**.
   - Textos in-game (HUD, capítulos, loja, popups, banners, labels): **100% inglês**.
3. **Toda documentação vive em `docs/`.** Documento substituído move-se para `docs/old/` — nunca apagar sem decisão explícita do usuário. `docs/release/` é registro cronológico de builds.
4. **Não acesse a estrutura de pastas de outros projetos** (ex.: Bricklike). Use nomes de pasta equivalentes (`old/`, `release/`, `research/`) quando surgirem.
5. **Design é decisão do usuário.** Agentes não fecham decisões de design sozinhos: registram `[CONFIRMAR]` (recomendação pendente de aprovação) ou `[A DEFINIR]` (fronteira aberta).
6. **GDD congelado durante evolução:** não altere `docs/gdd-keepie-uppie.md` no meio das ondas. Só atualize o GDD após a implementação, testes no navegador/celular e confirmação explícita do usuário (evita retrabalho se alguma mudança for revertida).
7. **Controle vigente é toque direto na bola.** O experimento F9 (controle por linha) foi rejeitado e arquivado no branch remoto `experiment/controle-linha` (`4cbe7bc`). **Não** reabra, faça merge ou delete esse branch sem decisão explícita do usuário.
8. **Git e GitHub.** O remote é [`https://github.com/Rigato/keepie-uppie`](https://github.com/Rigato/keepie-uppie). Ao completar um pacote de trabalho/onda (com gates verdes), **faça commit e push em `main`**. O GitHub Pages (`https://rigato.github.io/keepie-uppie/`) serve sempre a última versão jogável para testes no navegador/celular. Não crie tag nem GitHub Release antes de aprovação humana.

## Convenção de etapas e contrato de entrega

Vocabulário padrão:

- **Onda (O / W)** — pacote funcional de evolução descrito em `docs/plano-evolucao-v2.md`, entregue **uma por vez**, com commit e push.
- **Fase (F)** — etapa histórica ou sub-entrega funcional/jogável com commit e push.
- **Lote (L)** — unidade de trabalho paralelizável dentro de uma onda/fase, com escopo e ownership de arquivos próprios, normalmente executada por um subagente.
- **Bloco (B)** — critério de aceite definido no plano/especificação.

Contrato de entrega:

1. **Executar uma onda por vez**, concluindo seus lotes internos em sequência/paralelo sem pausar para validação intermediária, salvo dúvida ou problema importante que exija decisão do usuário.
2. **Cada onda/pacote termina com gates verdes, nota em `docs/release/`, commit e push em `main`.**
3. **Trabalho incompleto não entra em `main`** — o build publicado no GitHub Pages nunca pode quebrar.
4. **Rótulo de build visível** (onda/fase, versão e sha curto) para o usuário saber exatamente o que está testando; recarga forçada quando houver suspeita de cache.
5. **Padrões de código obrigatórios:**
   - Números de gameplay centralizados em `src/game/tuning.ts`.
   - Lógica pura (sem Phaser/DOM) em `src/core/` com testes unitários em `tests/`.
   - Entidades em `src/objects/` não conhecem áudio/score/HUD (retornam contatos).
   - Zoom de conteúdo ancorado no centro da tela (`contentAnchor(cameraY, scale)`); câmera em 1.
   - Zero requests externos em runtime; caminhos relativos para assets.
6. Decisão de design continua sendo do usuário (`[CONFIRMAR]` / `[A DEFINIR]`). Decisão técnica é do agente.
