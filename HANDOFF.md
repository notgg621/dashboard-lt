# Plano B — continuar a auditoria do Painel LT (handoff do Claude)

Cole tudo isto no agente que vai continuar (Antigravity).

## Estado em 01/12/2026 ~02h (UTC)
- Repo: notgg621/dashboard-lt (main). Produção: https://dashboard-seven-lt.vercel.app
- **Vercel Hobby estourou o limite diário de deploy** em 30/11 ~21h45 (BRT). Commits depois disso não publicaram ("Deployment rate limited — retry in 24 hours").
- **Commits do Claude ainda NÃO enviados ao GitHub** (estão na cópia local `C:\Users\rhuan\Documents\projetos\dashboard\dashboard-lt`, que tem `.git` completo):
  1. `714a31e` Vendas Manuais na Conferência (renderMan, data-manadd/data-mandel; venda com o:'manual', sem source_id → só faturamento).
  2. `d0041c1` Odômetro ao Atualizar corrigido (numflow.js: cobre widgets do Resumo, preserva HTML formatado, play após 450ms).
  3. (se existir) commit da auditoria: api/leona.js rate limit 60→150/min (o backfill de leads faz ~66 req/min e tomava 429).
- Já no GitHub mas não publicado: `e74029b` correção do erro (#100) em api/meta.js (moeda via act_<id>?fields=currency) + AGENTS.md + qa/features.sh.

## Primeiro passo
1. Na pasta local acima: `git pull --rebase` (traz os commits do Antigravity), `bash qa/features.sh` (tem que dar OK), `git push` **uma vez** quando a Vercel liberar.
2. Conferir: `gh api repos/notgg621/dashboard-lt/commits/<sha>/statuses --jq '.[0].description'` → "Deployment has completed".
3. Testar na produção: aba Campanhas → clicar no orçamento → Revisar (modo simulação/dry-run). Não pode aparecer "#100". Cancelar sem confirmar.

## Regras (AGENTS.md — obrigatório)
- pull --rebase antes de editar; nunca force push; qa/features.sh antes de todo push; push em lote (≤1 a cada ~30 min); commits pequenos em português.
- Dados do usuário (localStorage painel-*) nunca são apagados/alterados. Meta/Leona só leitura (api/meta só com dry:true em testes). Nenhum segredo digitado/commitado.
- Sem auto-refresh visível; troca de período instantânea; nada empurra o layout; visual P&B premium, R$ em todo valor, Title Case, ponteiro círculo 14px.

## Auditoria — onde parou e o que falta
Plano completo: ver o prompt "PAPEL / AMBIENTE / FASES 0–7" (enviado ao usuário em 30/11). Progresso:
- [x] Fase 0 parcial: produção atrás do repo (limite Vercel); qa/features.sh OK com 28 marcadores.
- [x] Fase 1 parcial: api/leona.js revisado (ok; rate limit ajustado). api/meta.js revisado (chave constant-time, limites, idempotência, rate limit 30/min, dry-run; erro #100 corrigido).
- [ ] Fase 1: validar api/meta em produção com dry-run (campanha CBO, conjunto ABO, anúncio, chave errada, teto, >3×).
- [ ] Fase 2: reconciliação Leona × painel × Utmify (7 dias), gasto Meta × Gerenciador, propriedades Σ (script no console). Achados já confirmados: Utmify < Leona por vendas sem source_id (ex.: Maryvone R$25 30/11); Pix do Helio R$29,90 30/11 22h20 nunca entrou na Leona → registrar como Venda Manual.
- [ ] Fase 3: varredura do front (todas as telas, widgets × tamanhos via RZ.fit/overflow, Criativos níveis/presets/tags/seleção, Conferência/Vendas Manuais, notificações, odômetro, modais, 390/820/1440px). Script de overflow de widgets: renderizar cada CAT × tamanho num container fora da tela e medir bounding boxes (já usado; achados antigos: group 6x2/3x3, pulso, funil 3x4/6x4, estados 3x4/6x4, hoje 6x3, vendas 3x4/6x4 — RZ.fit resolve parte; revalidar).
- [ ] Fase 4: performance (troca de período <100ms, carga com cache <1s, sem long tasks).
- [ ] Fase 5: consolidar mtm.css (muitos overrides !important no fim; cuidado: @layer já causou regressão), padronizar tipografia/espaçamento.
- [ ] Fase 6: checklist de pedidos do usuário (lista no prompt principal).
- [ ] Fase 7: lucro líquido real (taxas) + CPA break-even, pacing, alertas, modo demonstração (?demo), repo privado (pendente aprovação do usuário).

## Decisões pendentes do usuário
- Deixar o repo GitHub privado (recomendado).
- Modo demonstração para networking.
- O que mostrar quando a oferta selecionada não tem conta Meta vinculada.

## Observação Live Server
A cópia local roda no Live Server, mas: (1) origem diferente → localStorage vazio (use Configurações → Exportar backup na produção e Importar no Live Server); (2) /api/* não existe no Live Server (Leona via proxy e edição na Meta só funcionam na Vercel ou com `vercel dev`).

## Atualização 01/12 ~02h UTC (Claude)
- Deploy voltou: ad3e3a3 publicado ("Deployment has completed"). Tudo acima está no ar.
- Teste de prévia de orçamento: C3 lê e valida OK (#100 resolvido). C2 dá "(#10) Application does not have permission" → conta de outra BM; precisa adicionar o app/usuário do sistema na BM dona da C2. Não é bug de código.
- Widgets: varredura headless de todos os tipos × tamanhos em 1440 e 1280: 0 estouros (grupos agora reorganizam colunas em resumo.js fit()).
- Bug do usuário: lançamento de hoje salvo em OF4 (sem conta Meta) somava com OF1 rastreado → dobrava. Dado corrigido (movido para OF1, backup em painel-lt-v1-backup-2026-11-30) e o formulário agora bloqueia esse caso.
