
## 2026-12-06 — Notificações de atualização
- numflow.js: cada atualização gera no máximo 1 aviso, só se houver evento (+vendas, +conversas, +cliques). Ex.: "+1 conversa · +2 cliques".
- Gasto/lucro/impressões/CPM não geram aviso; aparecem só como contexto (gasto/lucro só se mudarem ≥ R$1).
- criativos.js autoUn(): após cada atualização, venda dos últimos 2 dias sem anúncio é vinculada pelo anúncio do contato na Leona (aviso "vinculada"); sem isso, aviso único "venda sem anúncio".
- Cakto (LATAM): api/cakto.js (token OAuth, pedidos pagos BRL+USD, anúncio = número de 15–20 dígitos em utm_content/utm_term/sck). Credenciais em Configurações (client_id/secret, salvas só no navegador). USD convertido pela cotação do dia.
- Pendente: push (VM bloqueia git push) e chave Cakto (pede código no WhatsApp). Validar UTMs reais de um pedido LATAM.
- Plano: Utmify em paralelo 7 dias; corta quando Dashboard = planilha 7 dias seguidos.

## 2026-12-07 — Dashboard zerado de manhã (corrigido)
- Causa: ao abrir, o Dashboard só lia o cache; depois da meia-noite o cache de "Hoje" fica vazio → tudo zerado até clicar em Atualizar.
- Correção (criativos.js, início): ao abrir, busca Meta/Leona automaticamente (refresh normal, respeita o cache de 1 min). Aba aberta de um dia pro outro: ao voltar pra ela num dia novo, busca de novo. Nada de atualização periódica.
- Pendente antigo: qa/features.sh acusa "--nmpre" faltando (removido antes desta mudança, provavelmente pelo Antigravity).

## 2026-12-07 — Venda sem anúncio: atribuição pelo horário
- Caso real: venda R$20 (Valter, lead +55 19 98342-4363, 05:21). 1ª mensagem chegou "não foi possível descriptografar" → Leona sem source_id/ctwa_clid no contato → venda sem anúncio.
- Achado no Gerenciador (C3, detalhamento por hora, fuso da conta = Brasília): único anúncio com clique entre 4h e 6h = ctv 73 (120250858679300620; nome conferido no Dashboard). Venda 14313640 corrigida na Leona (source_id).
- criativos.js: autoUn() agora tem 2º passo `adByHour()`: se o contato não tem anúncio, busca na Meta cliques + conversas por anúncio hora a hora (breakdown hourly_stats_aggregated_by_advertiser_time_zone, fuso de cada conta) na hora em que o contato chegou e na anterior. Vincula só se houver UM anúncio (vínculo auto:2, aviso "vinculada pelo horário"); com 2+ mostra os prováveis no aviso e não vincula. Contato com mais de 3 dias: não tenta.
- Pendente antigo: qa/features.sh acusa "--nmpre" faltando (não é desta mudança).

## 2026-12-08 — Seleção filtra as abas (como no Gerenciador)
- criativos.js: PICK guarda a marcação por aba; byParent() filtra Conjuntos e Anúncios (e o CSV) pelas campanhas/conjuntos marcados. Contador com ✕ na aba limpa. A seleção não sobrevive a recarregar a página.
- Testado com dados fictícios em Chromium; falta conferir com os dados reais.
- Pendente antigo: qa/features.sh acusa "--nmpre" faltando (não é desta mudança).

## 2026-12-08 — Orçamento: atalho R$ 20
- criativos.js wBudgetAsk(): atalhos 8, 20, 40, 100, 200, 300, 500 (a pedido).

## 2026-12-09 — Venda Cakto = valor líquido (corrigido)
- Caso real: Bertha (MX, PayPal) aparecia R$ 72,08; Utmify R$ 56,55; Cakto líquido US$ 8,51. Causa: api/cakto.js usava `amount` (o que a cliente pagou, com a taxa do PayPal/Nequi).
- Agora a venda vale a comissão do produtor (`commissions[type=producer].commissionValue`) = "Valor líquido" da Cakto; sem comissão, cai para baseAmount − discount. `paid` guarda o que a cliente pagou.
- Conferido: 4 vendas de 09/12 = US$ 28,66 na dashboard e na Cakto. Migração única `painel-cakto-liq` rebaixa as vendas Cakto salvas no navegador.
